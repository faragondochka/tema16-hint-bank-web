export const DIFFICULTY_LABELS = {
    easy: 'Базовый',
    medium: 'Тренировочный',
    hard: 'Повышенный',
};
export const DIFFICULTY_SHORT_LABELS = {
    easy: 'Базовый',
    medium: 'Средний',
    hard: 'Сложный',
};
export function pluralizeRu(count, one, few, many) {
    const mod100 = Math.abs(count) % 100;
    const mod10 = mod100 % 10;
    if (mod100 >= 11 && mod100 <= 14)
        return many;
    if (mod10 === 1)
        return one;
    if (mod10 >= 2 && mod10 <= 4)
        return few;
    return many;
}
export function hintsLabel(count) {
    return `${count} ${pluralizeRu(count, 'подсказка', 'подсказки', 'подсказок')}`;
}
export function tasksLabel(count) {
    return `${count} ${pluralizeRu(count, 'задача', 'задачи', 'задач')}`;
}
export function prettyServerUrl(serverUrl) {
    try {
        const parsed = new URL(serverUrl);
        return parsed.host;
    }
    catch {
        return serverUrl;
    }
}
export function pluralizeSolutions(count) {
    return `${count} ${pluralizeRu(count, 'решённая задача', 'решённые задачи', 'решённых задач')}`;
}
