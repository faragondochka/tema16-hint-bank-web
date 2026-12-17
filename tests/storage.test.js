import { describe, expect, it } from 'vitest';
import { PROGRESS_STORAGE_KEY, SERVER_URL_STORAGE_KEY, markTaskSolved, normalizeServerUrl, readServerUrl, readSolvedTaskIds, saveServerUrl, } from '../src/lib/storage';
class MemoryStorage {
    data = new Map();
    failGet = false;
    failSet = false;
    getItem(key) {
        if (this.failGet)
            throw new Error('getItem запрещён');
        return this.data.get(key) ?? null;
    }
    setItem(key, value) {
        if (this.failSet)
            throw new Error('setItem запрещён');
        this.data.set(key, value);
    }
}
describe('normalizeServerUrl', () => {
    it.each([
        ['localhost:3000', 'http://localhost:3000'],
        ['  http://localhost:3000/  ', 'http://localhost:3000'],
        ['127.0.0.1:8080/api/v1?x=1#hash', 'http://127.0.0.1:8080'],
        ['HTTPS://Example.COM:443/path', 'https://example.com'],
        ['https://bank.example.ru', 'https://bank.example.ru'],
        ['http://[::1]:3000/', 'http://[::1]:3000'],
    ])('приводит %j к %j', (input, expected) => {
        expect(normalizeServerUrl(input)).toBe(expected);
    });
    it.each([
        '',
        '   ',
        'http://',
        'ftp://example.com',
        'http://user:password@example.com',
        'http://example.com:99999',
        'http://exa mple.com',
        'javascript:alert(1)',
        '://bad',
    ])('отклоняет некорректный адрес %j', (input) => {
        expect(normalizeServerUrl(input)).toBeNull();
    });
});
describe('адрес сервера в localStorage', () => {
    it('возвращает null при пустом или повреждённом хранилище', () => {
        const storage = new MemoryStorage();
        expect(readServerUrl(storage)).toBeNull();
        expect(readServerUrl(null)).toBeNull();
        storage.setItem(SERVER_URL_STORAGE_KEY, 'это не адрес');
        expect(readServerUrl(storage)).toBeNull();
    });
    it('сохраняет нормализованный адрес и читает его', () => {
        const storage = new MemoryStorage();
        saveServerUrl('http://localhost:3000', storage);
        expect(storage.data.get(SERVER_URL_STORAGE_KEY)).toBe('http://localhost:3000');
        expect(readServerUrl(storage)).toBe('http://localhost:3000');
        storage.setItem(SERVER_URL_STORAGE_KEY, 'localhost:4173/library');
        expect(readServerUrl(storage)).toBe('http://localhost:4173');
    });
    it('не падает, если хранилище недоступно или запрещает запись', () => {
        const storage = new MemoryStorage();
        storage.failGet = true;
        storage.failSet = true;
        expect(readServerUrl(storage)).toBeNull();
        expect(() => saveServerUrl('http://localhost:3000', storage)).not.toThrow();
        expect(readServerUrl(null)).toBeNull();
        expect(() => saveServerUrl('http://localhost:3000', null)).not.toThrow();
    });
});
describe('локальный прогресс', () => {
    it('хранит решённые задачи отдельно для каждого сервера', () => {
        const storage = new MemoryStorage();
        const first = markTaskSolved('http://localhost:3000', 'g5-01', storage);
        expect([...first]).toEqual(['g5-01']);
        expect(markTaskSolved('http://localhost:3000', 'g5-01', storage).size).toBe(1);
        expect(markTaskSolved('http://localhost:3000', 'g7-05', storage).size).toBe(2);
        expect([...readSolvedTaskIds('http://localhost:3000', storage)].sort()).toEqual([
            'g5-01',
            'g7-05',
        ]);
        expect(readSolvedTaskIds('http://localhost:3001', storage).size).toBe(0);
        const other = markTaskSolved('http://localhost:3001', 'g8-06', storage);
        expect([...other]).toEqual(['g8-06']);
        expect([...readSolvedTaskIds('http://localhost:3000', storage)].sort()).toEqual([
            'g5-01',
            'g7-05',
        ]);
    });
    it.each(['not json', '[]', 'null', '"text"', '{"http://localhost:3000":[1,2]}'])('игнорирует повреждённое значение %j', (raw) => {
        const storage = new MemoryStorage();
        storage.setItem(PROGRESS_STORAGE_KEY, raw);
        expect(readSolvedTaskIds('http://localhost:3000', storage).size).toBe(0);
    });
    it('отфильтровывает нестроковые идентификаторы и переживает отказ хранилища', () => {
        const storage = new MemoryStorage();
        storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({ 'http://localhost:3000': ['g5-01'], broken: [1, null] }));
        expect([...readSolvedTaskIds('http://localhost:3000', storage)]).toEqual(['g5-01']);
        storage.failSet = true;
        expect([...markTaskSolved('http://localhost:3000', 'g6-02', storage)]).toEqual([
            'g5-01',
            'g6-02',
        ]);
        storage.failGet = true;
        expect(readSolvedTaskIds('http://localhost:3000', storage).size).toBe(0);
        expect([...markTaskSolved('http://localhost:3000', 'g7-05', storage)]).toEqual(['g7-05']);
        expect(readSolvedTaskIds('http://localhost:3000', null).size).toBe(0);
        expect([...markTaskSolved('http://localhost:3000', 'g8-06', null)]).toEqual(['g8-06']);
    });
});
