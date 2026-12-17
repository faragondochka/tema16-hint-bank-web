import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, checkAnswer, checkHealth, describeError, getHint, getMeta, getTask, getTasks, isDifficulty, } from '../src/lib/api';
import { HEALTH, META } from './fixtures';
function jsonResponse(payload, status = 200) {
    return new Response(JSON.stringify(payload), {
        status,
        headers: { 'Content-Type': 'application/json' },
    });
}
afterEach(() => {
    vi.unstubAllGlobals();
});
describe('checkHealth', () => {
    it('возвращает health и отправляет корректный запрос', async () => {
        const fetchMock = vi.fn().mockResolvedValue(jsonResponse(HEALTH));
        vi.stubGlobal('fetch', fetchMock);
        await expect(checkHealth('http://localhost:3000')).resolves.toEqual(HEALTH);
        expect(fetchMock).toHaveBeenCalledTimes(1);
        const [url, init] = fetchMock.mock.calls[0];
        expect(url).toBe('http://localhost:3000/api/v1/health');
        expect(init.headers).toMatchObject({ Accept: 'application/json' });
        expect(init.signal).toBeInstanceOf(AbortSignal);
    });
    it.each([
        [{ ok: true }, 'INVALID_RESPONSE'],
        [{ status: 'ok', service: 'x', version: '1' }, 'INVALID_RESPONSE'],
        [[], 'INVALID_RESPONSE'],
    ])('отклоняет чужой ответ %j', async (payload, code) => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(payload)));
        await expect(checkHealth('http://localhost:3000')).rejects.toMatchObject({
            name: 'ApiClientError',
            code,
        });
    });
    it('преобразует сетевую ошибку в понятное сообщение', async () => {
        vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
        await expect(checkHealth('http://localhost:3000')).rejects.toMatchObject({
            code: 'NETWORK_ERROR',
            message: expect.stringContaining('Не удалось связаться с сервером'),
        });
    });
    it('различает тайм-аут', async () => {
        const timeout = new Error('The operation timed out');
        timeout.name = 'TimeoutError';
        vi.stubGlobal('fetch', vi.fn().mockRejectedValue(timeout));
        await expect(checkHealth('http://localhost:3000')).rejects.toMatchObject({
            code: 'TIMEOUT',
            message: expect.stringContaining('не ответил вовремя'),
        });
    });
});
describe('HTTP-ошибки и не-JSON ответы', () => {
    it('использует сообщение и код из тела ошибки API', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ error: { code: 'TASK_NOT_FOUND', message: 'Задача не найдена.' } }, 404)));
        const error = await getTask('http://localhost:3000', 'missing').catch((reason) => reason);
        expect(error).toBeInstanceOf(ApiClientError);
        expect(error).toMatchObject({
            code: 'TASK_NOT_FOUND',
            status: 404,
            message: 'Задача не найдена.',
        });
    });
    it('использует общее сообщение для ошибки без JSON и без описания', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('oops', { status: 503 })));
        await expect(getMeta('http://localhost:3000')).rejects.toMatchObject({
            code: 'HTTP_ERROR',
            status: 503,
            message: 'Сервер ответил ошибкой 503. Попробуйте ещё раз.',
        });
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ error: { details: [] } }, 500)));
        await expect(getMeta('http://localhost:3000')).rejects.toMatchObject({
            code: 'HTTP_ERROR',
            message: 'Сервер ответил ошибкой 500. Попробуйте ещё раз.',
        });
    });
    it('сообщает, если успешный ответ не является JSON', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html></html>', { status: 200 })));
        await expect(getMeta('http://localhost:3000')).rejects.toMatchObject({
            code: 'INVALID_RESPONSE',
            status: 200,
        });
    });
});
describe('клиентские методы API', () => {
    it('getMeta возвращает справочник', async () => {
        const fetchMock = vi.fn().mockResolvedValue(jsonResponse(META));
        vi.stubGlobal('fetch', fetchMock);
        await expect(getMeta('http://localhost:3000')).resolves.toEqual(META);
        expect(fetchMock.mock.calls[0]?.[0]).toBe('http://localhost:3000/api/v1/meta');
    });
    it('getTasks собирает все фильтры, кодирует поиск и задаёт limit=50', async () => {
        const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ items: [], page: 1, limit: 50, total: 0, totalPages: 0 }));
        vi.stubGlobal('fetch', fetchMock);
        await getTasks('http://localhost:3000', {
            grade: 8,
            topic: 'geometry',
            difficulty: 'hard',
            search: ' треугольник ',
        });
        const url = new URL(fetchMock.mock.calls[0]?.[0]);
        expect(url.pathname).toBe('/api/v1/tasks');
        expect(url.searchParams.get('grade')).toBe('8');
        expect(url.searchParams.get('topic')).toBe('geometry');
        expect(url.searchParams.get('difficulty')).toBe('hard');
        expect(url.searchParams.get('search')).toBe('треугольник');
        expect(url.searchParams.get('limit')).toBe('50');
    });
    it('getTasks не отправляет пустые фильтры', async () => {
        const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ items: [], page: 1, limit: 50, total: 0, totalPages: 0 }));
        vi.stubGlobal('fetch', fetchMock);
        await getTasks('http://localhost:3000', { topic: '', search: '   ' });
        expect(fetchMock.mock.calls[0]?.[0]).toBe('http://localhost:3000/api/v1/tasks?limit=50');
    });
    it('getTask и getHint кодируют идентификатор и номер шага', async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce(jsonResponse({ id: 'g5 01' }))
            .mockResolvedValueOnce(jsonResponse({ taskId: 'g5 01', step: 2, totalSteps: 3, hint: 'шаг' }));
        vi.stubGlobal('fetch', fetchMock);
        await getTask('http://localhost:3000', 'g5 01');
        await getHint('http://localhost:3000', 'g5 01', 2);
        expect(fetchMock.mock.calls[0]?.[0]).toBe('http://localhost:3000/api/v1/tasks/g5%2001');
        expect(fetchMock.mock.calls[1]?.[0]).toBe('http://localhost:3000/api/v1/tasks/g5%2001/hints/2');
    });
    it('checkAnswer отправляет POST с JSON и возвращает результат', async () => {
        const result = {
            correct: true,
            formatValid: true,
            feedback: 'Верно!',
            answer: '208',
            explanation: 'Решение',
        };
        const fetchMock = vi.fn().mockResolvedValue(jsonResponse(result));
        vi.stubGlobal('fetch', fetchMock);
        await expect(checkAnswer('http://localhost:3000', 'g5-01', '208')).resolves.toEqual(result);
        const [url, init] = fetchMock.mock.calls[0];
        expect(url).toBe('http://localhost:3000/api/v1/tasks/g5-01/attempts');
        expect(init).toMatchObject({
            method: 'POST',
            body: JSON.stringify({ answer: '208' }),
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
            },
        });
    });
});
describe('describeError и isDifficulty', () => {
    it('показывает сообщение ApiClientError и запасной текст для остальных ошибок', () => {
        expect(describeError(new ApiClientError('Нет связи', 'NETWORK_ERROR'))).toBe('Нет связи');
        expect(describeError(new Error('внутренняя деталь'))).toBe('Произошла непредвиденная ошибка. Попробуйте ещё раз.');
        expect(describeError('строка')).toContain('непредвиденная');
    });
    it('распознаёт только допустимые уровни сложности', () => {
        expect(isDifficulty('easy')).toBe(true);
        expect(isDifficulty('hard')).toBe(true);
        expect(isDifficulty('expert')).toBe(false);
    });
});
