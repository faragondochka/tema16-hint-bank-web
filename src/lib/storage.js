export const SERVER_URL_STORAGE_KEY = 'math-hint-bank.server-url.v1';
export const PROGRESS_STORAGE_KEY = 'math-hint-bank.progress.v1';
function browserStorage() {
    try {
        return typeof window === 'undefined' ? null : window.localStorage;
    }
    catch {
        return null;
    }
}
/**
 * Приводит адрес к виду http(s)://host[:port]. Если схема не указана,
 * предполагается http. Пути, параметры и фрагменты отбрасываются.
 */
export function normalizeServerUrl(raw) {
    const trimmed = raw.trim();
    if (!trimmed) {
        return null;
    }
    const hasScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed);
    let parsed;
    try {
        parsed = new URL(hasScheme ? trimmed : `http://${trimmed}`);
    }
    catch {
        return null;
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return null;
    }
    if (!parsed.hostname || parsed.username || parsed.password) {
        return null;
    }
    return parsed.origin;
}
export function readServerUrl(storage = browserStorage()) {
    if (!storage)
        return null;
    try {
        const saved = storage.getItem(SERVER_URL_STORAGE_KEY);
        return saved ? normalizeServerUrl(saved) : null;
    }
    catch {
        return null;
    }
}
export function saveServerUrl(serverUrl, storage = browserStorage()) {
    if (!storage)
        return;
    try {
        storage.setItem(SERVER_URL_STORAGE_KEY, serverUrl);
    }
    catch {
        // Хранилище может быть недоступно в приватном режиме — приложение продолжает работать.
    }
}
function readProgress(storage) {
    if (!storage)
        return {};
    try {
        const raw = storage.getItem(PROGRESS_STORAGE_KEY);
        if (!raw)
            return {};
        const parsed = JSON.parse(raw);
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
            return {};
        }
        const result = {};
        for (const [server, ids] of Object.entries(parsed)) {
            if (Array.isArray(ids) && ids.every((id) => typeof id === 'string')) {
                result[server] = ids;
            }
        }
        return result;
    }
    catch {
        return {};
    }
}
export function readSolvedTaskIds(serverUrl, storage = browserStorage()) {
    return new Set(readProgress(storage)[serverUrl] ?? []);
}
export function markTaskSolved(serverUrl, taskId, storage = browserStorage()) {
    const progress = readProgress(storage);
    const solved = new Set(progress[serverUrl] ?? []);
    solved.add(taskId);
    progress[serverUrl] = [...solved];
    if (storage) {
        try {
            storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
        }
        catch {
            // Прогресс остаётся в памяти до перезагрузки, даже если запись не удалась.
        }
    }
    return solved;
}
