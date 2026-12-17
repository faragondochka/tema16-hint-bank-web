import { vi } from 'vitest';
import { HEALTH, META, TASKS, summaryOf } from './fixtures';
function json(payload, status = 200) {
    return new Response(JSON.stringify(payload), {
        status,
        headers: { 'Content-Type': 'application/json' },
    });
}
function normalize(value) {
    return value.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
}
export function createMockServer() {
    const state = {
        requests: [],
        fail: new Set(),
        networkDownForHealth: false,
        invalidHealthPayload: false,
    };
    const fetchMock = vi.fn(async (input, init) => {
        const requestUrl = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
        const url = new URL(requestUrl);
        const method = init?.method ?? 'GET';
        state.requests.push(`${method} ${url.pathname}${url.search}`);
        if (url.pathname === '/api/v1/health') {
            if (state.networkDownForHealth) {
                throw new TypeError('Failed to fetch');
            }
            if (state.fail.has('health')) {
                return json({ error: { code: 'UNAVAILABLE', message: 'Сервер временно недоступен.' } }, 503);
            }
            if (state.invalidHealthPayload) {
                return json({ hello: 'world' });
            }
            return json(HEALTH);
        }
        if (url.pathname === '/api/v1/meta') {
            if (state.fail.has('meta')) {
                return json({ error: { code: 'META_ERROR', message: 'Справочник временно недоступен.' } }, 500);
            }
            return json(META);
        }
        if (url.pathname === '/api/v1/tasks') {
            if (state.fail.has('tasks')) {
                return json({ error: { code: 'LIST_ERROR', message: 'Не удалось получить список задач.' } }, 500);
            }
            const grade = url.searchParams.get('grade');
            const topic = url.searchParams.get('topic');
            const difficulty = url.searchParams.get('difficulty');
            const search = url.searchParams.get('search');
            const items = TASKS.filter((task) => {
                if (grade && task.grade !== Number(grade))
                    return false;
                if (topic && task.topic !== topic)
                    return false;
                if (difficulty && task.difficulty !== difficulty)
                    return false;
                if (search) {
                    const haystack = normalize([task.id, task.title, task.prompt, task.topicTitle].join(' '));
                    if (!haystack.includes(normalize(search)))
                        return false;
                }
                return true;
            });
            return json({
                items: items.map(summaryOf),
                page: 1,
                limit: 50,
                total: items.length,
                totalPages: items.length > 0 ? 1 : 0,
            });
        }
        const attemptMatch = /^\/api\/v1\/tasks\/([^/]+)\/attempts$/.exec(url.pathname);
        if (attemptMatch && method === 'POST') {
            if (state.fail.has('attempt')) {
                return json({ error: { code: 'CHECK_ERROR', message: 'Проверка временно недоступна.' } }, 503);
            }
            const task = TASKS.find((item) => item.id === decodeURIComponent(attemptMatch[1]));
            if (!task) {
                return json({ error: { code: 'TASK_NOT_FOUND', message: 'Задача не найдена.' } }, 404);
            }
            const payload = JSON.parse(String(init?.body ?? '{}'));
            const answer = (payload.answer ?? '').trim();
            const numeric = /^[+\-−]?[\d\s.,/]+$/.test(answer) && !/\/\s*0+\s*$/.test(answer);
            if (!numeric || !/\d/.test(answer)) {
                return json({
                    correct: false,
                    formatValid: false,
                    feedback: 'Не удалось распознать число. Введите целое число, десятичную дробь (например, 4,75) или обыкновенную дробь (например, 3/4).',
                });
            }
            if (task.acceptedAnswers.includes(answer)) {
                return json({
                    correct: true,
                    formatValid: true,
                    feedback: 'Верно! Ответ совпадает с эталонным значением.',
                    answer: task.answer,
                    explanation: task.explanation,
                });
            }
            return json({
                correct: false,
                formatValid: true,
                feedback: 'Пока неверно. Проверьте вычисления или откройте следующую подсказку.',
            });
        }
        const hintMatch = /^\/api\/v1\/tasks\/([^/]+)\/hints\/(\d+)$/.exec(url.pathname);
        if (hintMatch) {
            if (state.fail.has('hint')) {
                return json({ error: { code: 'HINT_ERROR', message: 'Подсказка временно недоступна.' } }, 503);
            }
            const task = TASKS.find((item) => item.id === decodeURIComponent(hintMatch[1]));
            const step = Number(hintMatch[2]);
            if (!task) {
                return json({ error: { code: 'TASK_NOT_FOUND', message: 'Задача не найдена.' } }, 404);
            }
            if (step < 1 || step > task.hints.length) {
                return json({ error: { code: 'HINT_NOT_FOUND', message: 'Подсказка не найдена.' } }, 404);
            }
            return json({
                taskId: task.id,
                step,
                totalSteps: task.hints.length,
                hint: task.hints[step - 1],
            });
        }
        const taskMatch = /^\/api\/v1\/tasks\/([^/]+)$/.exec(url.pathname);
        if (taskMatch) {
            if (state.fail.has('task')) {
                return json({ error: { code: 'TASK_ERROR', message: 'Не удалось загрузить задачу.' } }, 500);
            }
            const task = TASKS.find((item) => item.id === decodeURIComponent(taskMatch[1]));
            if (!task) {
                return json({ error: { code: 'TASK_NOT_FOUND', message: 'Задача не найдена.' } }, 404);
            }
            return json({
                ...summaryOf(task),
                prompt: task.prompt,
                answerHint: task.answerHint,
            });
        }
        return json({ error: { code: 'ROUTE_NOT_FOUND', message: 'Маршрут не найден.' } }, 404);
    });
    return { fetchMock, state };
}
