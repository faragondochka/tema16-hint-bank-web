import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { PROGRESS_STORAGE_KEY, SERVER_URL_STORAGE_KEY, } from '../src/lib/storage';
import { createMockServer } from './mockServer';
const BASE = 'http://localhost:3000';
async function renderConnected(server = createMockServer()) {
    vi.stubGlobal('fetch', server.fetchMock);
    window.localStorage.setItem(SERVER_URL_STORAGE_KEY, BASE);
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'Выберите, с чего начать' });
    await screen.findByRole('list', { name: 'Найденные задачи' });
    return { server, user };
}
function taskButtons() {
    return screen.queryAllByRole('button', { name: /^Открыть задачу/ });
}
describe('подключение к серверу', () => {
    it('спрашивает адрес при первом запуске, сохраняет его в localStorage и открывает банк', async () => {
        const server = createMockServer();
        vi.stubGlobal('fetch', server.fetchMock);
        const user = userEvent.setup();
        render(<App />);
        expect(screen.getByRole('heading', { name: 'Укажите адрес сервера' })).toBeInTheDocument();
        expect(server.fetchMock).not.toHaveBeenCalled();
        expect(window.localStorage.getItem(SERVER_URL_STORAGE_KEY)).toBeNull();
        const input = screen.getByLabelText('Адрес сервера');
        await user.type(input, 'localhost:3000');
        await user.click(screen.getByRole('button', { name: 'Подключиться к банку' }));
        await screen.findByRole('heading', { name: 'Выберите, с чего начать' });
        await screen.findByRole('list', { name: 'Найденные задачи' });
        expect(window.localStorage.getItem(SERVER_URL_STORAGE_KEY)).toBe(BASE);
        expect(taskButtons()).toHaveLength(6);
        expect(screen.getByTitle(`Адрес API: ${BASE}`)).toHaveTextContent('localhost:3000');
        expect(server.state.requests).toEqual(expect.arrayContaining([
            'GET /api/v1/health',
            'GET /api/v1/meta',
            'GET /api/v1/tasks?limit=50',
        ]));
    });
    it('не отправляет запрос для некорректного адреса и позволяет исправить ввод', async () => {
        const server = createMockServer();
        vi.stubGlobal('fetch', server.fetchMock);
        const user = userEvent.setup();
        render(<App />);
        const input = screen.getByLabelText('Адрес сервера');
        await user.type(input, 'ftp://example.com');
        await user.click(screen.getByRole('button', { name: 'Подключиться к банку' }));
        expect(await screen.findByRole('alert')).toHaveTextContent('Введите корректный HTTP- или HTTPS-адрес');
        expect(input).toHaveAttribute('aria-invalid', 'true');
        expect(server.fetchMock).not.toHaveBeenCalled();
        await user.clear(input);
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
        await user.type(input, 'http://localhost:3000');
        await user.click(screen.getByRole('button', { name: 'Подключиться к банку' }));
        await screen.findByRole('heading', { name: 'Выберите, с чего начать' });
        expect(window.localStorage.getItem(SERVER_URL_STORAGE_KEY)).toBe(BASE);
    });
    it('показывает ошибку связи, не сохраняя недоступный адрес, и повторяет подключение', async () => {
        const server = createMockServer();
        server.state.networkDownForHealth = true;
        vi.stubGlobal('fetch', server.fetchMock);
        const user = userEvent.setup();
        render(<App />);
        const input = screen.getByLabelText('Адрес сервера');
        await user.type(input, 'localhost:3000');
        await user.click(screen.getByRole('button', { name: 'Подключиться к банку' }));
        expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось связаться с сервером');
        expect(window.localStorage.getItem(SERVER_URL_STORAGE_KEY)).toBeNull();
        expect(input).toHaveAttribute('aria-invalid', 'true');
        server.state.networkDownForHealth = false;
        await user.click(screen.getByRole('button', { name: 'Подключиться к банку' }));
        await screen.findByRole('heading', { name: 'Выберите, с чего начать' });
        expect(window.localStorage.getItem(SERVER_URL_STORAGE_KEY)).toBe(BASE);
    });
    it('автоматически подключается по сохранённому адресу и нормализует его', async () => {
        const server = createMockServer();
        vi.stubGlobal('fetch', server.fetchMock);
        window.localStorage.setItem(SERVER_URL_STORAGE_KEY, 'localhost:3000/');
        render(<App />);
        expect(screen.getByRole('button', { name: /Проверяем соединение/ })).toBeDisabled();
        expect(screen.getByLabelText('Адрес сервера')).toHaveValue('http://localhost:3000');
        await screen.findByRole('heading', { name: 'Выберите, с чего начать' });
        expect(window.localStorage.getItem(SERVER_URL_STORAGE_KEY)).toBe(BASE);
    });
    it('не принимает чужой сервер по сохранённому адресу', async () => {
        const server = createMockServer();
        server.state.invalidHealthPayload = true;
        vi.stubGlobal('fetch', server.fetchMock);
        window.localStorage.setItem(SERVER_URL_STORAGE_KEY, 'http://localhost:9999');
        render(<App />);
        expect(await screen.findByRole('alert')).toHaveTextContent('По этому адресу отвечает не сервер банка задач');
        expect(screen.getByLabelText('Адрес сервера')).toHaveValue('http://localhost:9999');
        expect(screen.queryByRole('button', { name: 'Остаться на прежнем сервере' })).not.toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: 'Выберите, с чего начать' })).not.toBeInTheDocument();
    });
});
describe('каталог и фильтры', () => {
    it('показывает банк, прогресс и карточки задач', async () => {
        await renderConnected();
        expect(screen.getByRole('heading', { name: 'Одна задача. Три ступени к ответу.' })).toBeInTheDocument();
        expect(screen.getByRole('progressbar', { name: 'Решено задач' })).toHaveAttribute('aria-valuenow', '0');
        expect(screen.getByRole('status')).toHaveTextContent('Найдено: 6 задач');
        expect(taskButtons().map((button) => button.getAttribute('aria-label'))).toEqual(expect.arrayContaining([
            'Открыть задачу «Значение выражения»',
            'Открыть задачу «Радиус описанной окружности прямоугольника»',
        ]));
        expect(screen.queryByRole('button', { name: /^3 класс/ })).not.toBeInTheDocument();
    });
    it('фильтрует по классу, переключает и снимает фильтр', async () => {
        const { server, user } = await renderConnected();
        const gradeEight = screen.getByRole('button', { name: '8 класс, 2 задачи' });
        await user.click(gradeEight);
        await waitFor(() => expect(taskButtons()).toHaveLength(2));
        expect(gradeEight).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('button', { name: 'Открыть задачу «Гипотенуза по двум катетам»' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /«Значение выражения»/ })).not.toBeInTheDocument();
        expect(server.state.requests).toContain('GET /api/v1/tasks?grade=8&limit=50');
        await user.click(screen.getByRole('button', { name: 'Все классы' }));
        await waitFor(() => expect(taskButtons()).toHaveLength(6));
        await user.click(screen.getByRole('button', { name: '5 класс, 2 задачи' }));
        await waitFor(() => expect(taskButtons()).toHaveLength(2));
        await user.click(screen.getByRole('button', { name: '5 класс, 2 задачи' }));
        await waitFor(() => expect(taskButtons()).toHaveLength(6));
    });
    it('комбинирует тему и сложность, показывает пустую выдачу и сбрасывает фильтры', async () => {
        const { server, user } = await renderConnected();
        await user.selectOptions(screen.getByLabelText('Тема'), 'geometry');
        await waitFor(() => expect(taskButtons()).toHaveLength(3));
        expect(server.state.requests).toContain('GET /api/v1/tasks?topic=geometry&limit=50');
        await user.selectOptions(screen.getByLabelText('Сложность'), 'hard');
        await waitFor(() => expect(taskButtons()).toHaveLength(1));
        expect(screen.getByRole('button', { name: /Радиус описанной окружности/ })).toBeInTheDocument();
        expect(server.state.requests).toContain('GET /api/v1/tasks?topic=geometry&difficulty=hard&limit=50');
        expect(screen.getByRole('button', { name: /Сбросить/ })).toHaveTextContent('2');
        await user.selectOptions(screen.getByLabelText('Сложность'), 'easy');
        await waitFor(() => expect(taskButtons()).toHaveLength(1));
        expect(screen.getByRole('button', { name: /Гипотенуза по двум катетам/ })).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /Сбросить/ }));
        await waitFor(() => expect(taskButtons()).toHaveLength(6));
        expect(screen.getByLabelText('Тема')).toHaveValue('');
        expect(screen.getByLabelText('Сложность')).toHaveValue('');
        await user.type(screen.getByLabelText('Поиск по задачам'), 'несуществующая тема');
        expect(await screen.findByRole('heading', { name: 'Под такие условия задач нет' }, { timeout: 2000 })).toBeInTheDocument();
        expect(taskButtons()).toHaveLength(0);
        await user.click(screen.getByRole('button', { name: 'Сбросить фильтры' }));
        await waitFor(() => expect(taskButtons()).toHaveLength(6));
        expect(screen.getByLabelText('Поиск по задачам')).toHaveValue('');
    });
    it('ищет с задержкой, отправляет поиск на сервер и очищает строку', async () => {
        const { server, user } = await renderConnected();
        const search = screen.getByLabelText('Поиск по задачам');
        await user.type(search, 'треугольник');
        await waitFor(() => expect(taskButtons()).toHaveLength(2), { timeout: 2000 });
        expect(server.state.requests).toEqual(expect.arrayContaining([
            expect.stringContaining('/api/v1/tasks?search='),
            expect.stringContaining(`search=${encodeURIComponent('треугольник')}`),
        ]));
        expect(screen.getByRole('button', { name: /Внешний угол треугольника/ })).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Очистить поиск' }));
        await waitFor(() => expect(taskButtons()).toHaveLength(6), { timeout: 2000 });
        expect(search).toHaveValue('');
    });
    it('показывает ошибку списка и восстанавливается по кнопке повтора', async () => {
        const server = createMockServer();
        server.state.fail.add('tasks');
        vi.stubGlobal('fetch', server.fetchMock);
        window.localStorage.setItem(SERVER_URL_STORAGE_KEY, BASE);
        const user = userEvent.setup();
        render(<App />);
        expect(await screen.findByRole('heading', { name: 'Не получилось загрузить задачи' })).toBeInTheDocument();
        expect(screen.getByRole('alert')).toHaveTextContent('Не удалось получить список задач.');
        server.state.fail.delete('tasks');
        await user.click(screen.getByRole('button', { name: 'Попробовать снова' }));
        await screen.findByRole('list', { name: 'Найденные задачи' });
        expect(taskButtons()).toHaveLength(6);
    });
    it('предупреждает о недоступности справочника, но оставляет задачи и повторяет загрузку', async () => {
        const server = createMockServer();
        server.state.fail.add('meta');
        const { user } = await renderConnected(server);
        expect(screen.getByText(/Не удалось загрузить названия тем и счётчики/)).toBeInTheDocument();
        expect(taskButtons()).toHaveLength(6);
        server.state.fail.delete('meta');
        await user.click(screen.getByRole('button', { name: 'Повторить' }));
        await waitFor(() => expect(screen.queryByText(/Не удалось загрузить названия тем и счётчики/)).not.toBeInTheDocument());
        expect(screen.getByRole('button', { name: '9 класс, 0 задач' })).toBeInTheDocument();
    });
    it('восстанавливает прогресс из localStorage для нужного сервера', async () => {
        window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({ [BASE]: ['g5-01', 'g7-05'], 'http://localhost:3001': ['g6-02'] }));
        await renderConnected();
        expect(screen.getByRole('progressbar', { name: 'Решено задач' })).toHaveAttribute('aria-valuenow', '2');
        const solvedButton = screen.getByRole('button', { name: /«Значение выражения»/ });
        expect(within(solvedButton).getByText('Решено')).toBeInTheDocument();
        expect(within(solvedButton).getByText('3 подсказки')).toBeInTheDocument();
    });
});
describe('карточка задачи: подсказки и самопроверка', () => {
    it('открывает подсказки по одной, проверяет три вида ответа, сохраняет прогресс и закрывается', async () => {
        const { server, user } = await renderConnected();
        await user.click(screen.getByRole('button', { name: 'Открыть задачу «Значение выражения»' }));
        const dialog = await screen.findByRole('dialog', { name: 'Значение выражения' });
        expect(within(dialog).getByText('Вычислите: (38 + 17) · 4 − 96 : 8.')).toBeInTheDocument();
        expect(within(dialog).getByText('0 из 3 открыто')).toBeInTheDocument();
        expect(within(dialog).getByText(/Здесь появятся подсказки/)).toBeInTheDocument();
        expect(within(dialog).getByText('Целое число', { exact: false })).toBeInTheDocument();
        await user.click(within(dialog).getByRole('button', { name: /Показать первую подсказку/ }));
        expect(await within(dialog).findByText('Сначала выполните действие в скобках: 38 + 17.')).toBeInTheDocument();
        expect(within(dialog).getByText('1 из 3 открыто')).toBeInTheDocument();
        expect(within(dialog).getByText('новая')).toBeInTheDocument();
        await user.click(within(dialog).getByRole('button', { name: /Показать следующую подсказку/ }));
        expect(await within(dialog).findByText('Затем умножьте результат на 4, а 96 разделите на 8.')).toBeInTheDocument();
        expect(within(dialog).getByText('2 из 3 открыто')).toBeInTheDocument();
        await user.click(within(dialog).getByRole('button', { name: /Показать следующую подсказку/ }));
        expect(await within(dialog).findByText('Осталось вычесть из произведения частное: 55 · 4 − 12.')).toBeInTheDocument();
        expect(within(dialog).getByText('3 из 3 открыто')).toBeInTheDocument();
        expect(within(dialog).getByText(/Все подсказки открыты/)).toBeInTheDocument();
        expect(within(dialog).queryByRole('button', { name: /Показать.*подсказку/ })).not.toBeInTheDocument();
        expect(server.state.requests).toEqual(expect.arrayContaining([
            'GET /api/v1/tasks/g5-01/hints/1',
            'GET /api/v1/tasks/g5-01/hints/2',
            'GET /api/v1/tasks/g5-01/hints/3',
        ]));
        const input = within(dialog).getByLabelText('Введите число или дробь');
        const check = within(dialog).getByRole('button', { name: 'Проверить ответ' });
        expect(check).toBeDisabled();
        await user.type(input, 'abc');
        await user.click(check);
        expect(await within(dialog).findByText('Проверьте запись')).toBeInTheDocument();
        expect(within(dialog).getByRole('alert')).toHaveTextContent('Не удалось распознать число');
        expect(input).toHaveAttribute('aria-invalid', 'true');
        expect(check).toBeEnabled();
        await user.clear(input);
        expect(within(dialog).queryByText('Проверьте запись')).not.toBeInTheDocument();
        await user.type(input, '207');
        await user.click(check);
        expect(await within(dialog).findByText('Есть над чем поработать')).toBeInTheDocument();
        expect(within(dialog).getByRole('alert')).toHaveTextContent('Пока неверно');
        expect(within(dialog).queryByText('Правильный ответ')).not.toBeInTheDocument();
        expect(input).toHaveAttribute('aria-invalid', 'true');
        await user.clear(input);
        await user.type(input, '208');
        await user.click(check);
        expect(await within(dialog).findByText('Получилось!')).toBeInTheDocument();
        expect(within(dialog).getByText('Правильный ответ')).toBeInTheDocument();
        expect(within(dialog).getByText('Как решается задача')).toBeInTheDocument();
        expect(within(dialog).getByText(/220 − 12 = 208/, { selector: 'p' })).toBeInTheDocument();
        expect(within(dialog).queryByRole('button', { name: 'Проверить ответ' })).toBeDisabled();
        expect(input).toBeDisabled();
        expect(screen.getByRole('progressbar', { name: 'Решено задач' })).toHaveAttribute('aria-valuenow', '1');
        expect(JSON.parse(window.localStorage.getItem(PROGRESS_STORAGE_KEY) ?? '{}')).toEqual({
            [BASE]: ['g5-01'],
        });
        expect(within(dialog).getByText('Значение выражения')).toBeInTheDocument();
        await user.click(within(dialog).getByRole('button', { name: 'Закрыть задачу' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        const cardButton = screen.getByRole('button', { name: 'Открыть задачу «Значение выражения»' });
        expect(within(cardButton).getByText('Решено')).toBeInTheDocument();
    });
    it('принимает десятичную запись и восстанавливается после сбоя загрузки задачи, подсказки и проверки', async () => {
        const { server, user } = await renderConnected();
        server.state.fail.add('task');
        await user.click(screen.getByRole('button', { name: /«Действия с десятичными дробями»/ }));
        expect(await screen.findByRole('heading', { name: 'Не удалось открыть задачу' })).toBeInTheDocument();
        expect(screen.getByRole('alert')).toHaveTextContent('Не удалось загрузить задачу.');
        server.state.fail.delete('task');
        await user.click(screen.getByRole('button', { name: 'Попробовать снова' }));
        const dialog = await screen.findByRole('dialog', { name: 'Действия с десятичными дробями' });
        expect(within(dialog).getByText(/\(2,4 \+ 3,6\) · 1,5 − 4,25/)).toBeInTheDocument();
        server.state.fail.add('hint');
        const hintButton = within(dialog).getByRole('button', { name: /Показать первую подсказку/ });
        await user.click(hintButton);
        expect(await within(dialog).findByText('Подсказка временно недоступна.')).toBeInTheDocument();
        expect(within(dialog).getByText('0 из 3 открыто')).toBeInTheDocument();
        server.state.fail.delete('hint');
        await user.click(hintButton);
        expect(await within(dialog).findByText('Сначала выполните сложение в скобках: 2,4 + 3,6 = 6.')).toBeInTheDocument();
        const input = within(dialog).getByLabelText('Введите число или дробь');
        await user.type(input, '19/4');
        server.state.fail.add('attempt');
        await user.click(within(dialog).getByRole('button', { name: 'Проверить ответ' }));
        expect(await within(dialog).findByText('Проверка временно недоступна.')).toBeInTheDocument();
        expect(server.state.requests.at(-1)).toBe('POST /api/v1/tasks/g5-09/attempts');
        server.state.fail.delete('attempt');
        await user.click(within(dialog).getByRole('button', { name: 'Проверить ответ' }));
        expect(await within(dialog).findByText('Получилось!')).toBeInTheDocument();
        expect(within(dialog).getByText('4,75', { selector: '.correct-answer strong' })).toBeInTheDocument();
        expect(within(dialog).getByText(/2,4 \+ 3,6 = 6; 6 · 1,5 = 9; 9 − 4,25 = 4,75/)).toBeInTheDocument();
    });
    it('закрывается по клику на фон и обрабатывает событие close', async () => {
        const { user } = await renderConnected();
        await user.click(screen.getByRole('button', { name: /«Наименьшее общее кратное»/ }));
        const dialog = await screen.findByRole('dialog', { name: 'Наименьшее общее кратное' });
        await user.click(dialog);
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        await user.click(screen.getByRole('button', { name: /«Внешний угол треугольника»/ }));
        const secondDialog = await screen.findByRole('dialog', { name: 'Внешний угол треугольника' });
        secondDialog.dispatchEvent(new Event('close'));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });
});
describe('смена адреса сервера', () => {
    it('позволяет вернуться к прежнему серверу или подключиться к новому', async () => {
        const { server, user } = await renderConnected();
        await user.click(screen.getByRole('button', { name: 'Изменить адрес' }));
        expect(screen.getByRole('heading', { name: 'Укажите адрес сервера' })).toBeInTheDocument();
        expect(screen.getByLabelText('Адрес сервера')).toHaveValue(BASE);
        await user.click(screen.getByRole('button', { name: 'Остаться на прежнем сервере' }));
        expect(await screen.findByRole('heading', { name: 'Выберите, с чего начать' })).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Изменить адрес' }));
        const input = screen.getByLabelText('Адрес сервера');
        await user.clear(input);
        await user.type(input, 'localhost:4000');
        await user.click(screen.getByRole('button', { name: 'Подключиться к банку' }));
        await screen.findByRole('heading', { name: 'Выберите, с чего начать' });
        expect(window.localStorage.getItem(SERVER_URL_STORAGE_KEY)).toBe('http://localhost:4000');
        expect(screen.getByTitle('Адрес API: http://localhost:4000')).toHaveTextContent('localhost:4000');
        expect(server.state.requests).toContain('GET /api/v1/health');
        expect(screen.getByRole('progressbar', { name: 'Решено задач' })).toHaveAttribute('aria-valuenow', '0');
    });
});
