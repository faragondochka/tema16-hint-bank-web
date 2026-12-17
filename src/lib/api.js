const REQUEST_TIMEOUT_MS = 8_000;
export class ApiClientError extends Error {
    code;
    status;
    constructor(message, code, status) {
        super(message);
        this.name = 'ApiClientError';
        this.code = code;
        this.status = status;
    }
}
function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function extractApiError(payload) {
    if (!isRecord(payload) || !isRecord(payload.error)) {
        return {};
    }
    const { code, message } = payload.error;
    return {
        ...(typeof code === 'string' ? { code } : {}),
        ...(typeof message === 'string' ? { message } : {}),
    };
}
async function apiRequest(baseUrl, path, options = {}) {
    let response;
    try {
        response = await fetch(`${baseUrl}${path}`, {
            ...options,
            headers: {
                Accept: 'application/json',
                ...(options.body ? { 'Content-Type': 'application/json' } : {}),
                ...options.headers,
            },
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
    }
    catch (error) {
        if (error instanceof Error &&
            (error.name === 'TimeoutError' || error.name === 'AbortError')) {
            throw new ApiClientError('Сервер не ответил вовремя. Проверьте адрес и доступность сервера.', 'TIMEOUT');
        }
        throw new ApiClientError('Не удалось связаться с сервером. Проверьте адрес, порт и то, что контейнер запущен.', 'NETWORK_ERROR');
    }
    let payload = null;
    try {
        payload = await response.json();
    }
    catch {
        if (response.ok) {
            throw new ApiClientError('Сервер вернул не JSON. Проверьте, что по этому адресу запущен API банка задач.', 'INVALID_RESPONSE', response.status);
        }
    }
    if (!response.ok) {
        const apiError = extractApiError(payload);
        throw new ApiClientError(apiError.message ?? `Сервер ответил ошибкой ${response.status}. Попробуйте ещё раз.`, apiError.code ?? 'HTTP_ERROR', response.status);
    }
    return payload;
}
export async function checkHealth(baseUrl) {
    const payload = await apiRequest(baseUrl, '/api/v1/health');
    if (!isRecord(payload) ||
        payload.status !== 'ok' ||
        typeof payload.service !== 'string' ||
        typeof payload.version !== 'string' ||
        typeof payload.taskCount !== 'number') {
        throw new ApiClientError('По этому адресу отвечает не сервер банка задач. Проверьте адрес и порт.', 'INVALID_RESPONSE');
    }
    return payload;
}
export function getMeta(baseUrl) {
    return apiRequest(baseUrl, '/api/v1/meta');
}
function buildQuery(filters) {
    const params = new URLSearchParams();
    if (filters.grade !== undefined)
        params.set('grade', String(filters.grade));
    if (filters.topic)
        params.set('topic', filters.topic);
    if (filters.difficulty)
        params.set('difficulty', filters.difficulty);
    if (filters.search?.trim())
        params.set('search', filters.search.trim());
    params.set('limit', '50');
    return params.toString();
}
export function getTasks(baseUrl, filters) {
    return apiRequest(baseUrl, `/api/v1/tasks?${buildQuery(filters)}`);
}
export function getTask(baseUrl, taskId) {
    return apiRequest(baseUrl, `/api/v1/tasks/${encodeURIComponent(taskId)}`);
}
export function getHint(baseUrl, taskId, step) {
    return apiRequest(baseUrl, `/api/v1/tasks/${encodeURIComponent(taskId)}/hints/${step}`);
}
export function checkAnswer(baseUrl, taskId, answer) {
    return apiRequest(baseUrl, `/api/v1/tasks/${encodeURIComponent(taskId)}/attempts`, {
        method: 'POST',
        body: JSON.stringify({ answer }),
    });
}
export function describeError(error) {
    if (error instanceof ApiClientError) {
        return error.message;
    }
    return 'Произошла непредвиденная ошибка. Попробуйте ещё раз.';
}
export function isDifficulty(value) {
    return value === 'easy' || value === 'medium' || value === 'hard';
}
