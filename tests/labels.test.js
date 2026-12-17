import { describe, expect, it } from 'vitest';
import { DIFFICULTY_LABELS, DIFFICULTY_SHORT_LABELS, hintsLabel, pluralizeRu, prettyServerUrl, pluralizeSolutions, tasksLabel, } from '../src/lib/labels';
describe('подписи интерфейса', () => {
    it.each([
        [1, 'подсказка', 'подсказки', 'подсказок', 'подсказка'],
        [3, 'подсказка', 'подсказки', 'подсказок', 'подсказки'],
        [11, 'подсказка', 'подсказки', 'подсказок', 'подсказок'],
        [12, 'подсказка', 'подсказки', 'подсказок', 'подсказок'],
        [21, 'подсказка', 'подсказки', 'подсказок', 'подсказка'],
        [22, 'подсказка', 'подсказки', 'подсказок', 'подсказки'],
        [25, 'подсказка', 'подсказки', 'подсказок', 'подсказок'],
        [101, 'подсказка', 'подсказки', 'подсказок', 'подсказка'],
        [111, 'подсказка', 'подсказки', 'подсказок', 'подсказок'],
        [0, 'подсказка', 'подсказки', 'подсказок', 'подсказок'],
    ])('pluralizeRu(%i) выбирает правильную форму', (count, one, few, many, expected) => {
        expect(pluralizeRu(count, one, few, many)).toBe(expected);
    });
    it('формирует подписи количества и адреса', () => {
        expect(hintsLabel(3)).toBe('3 подсказки');
        expect(tasksLabel(45)).toBe('45 задач');
        expect(tasksLabel(21)).toBe('21 задача');
        expect(pluralizeSolutions(2)).toBe('2 решённые задачи');
        expect(pluralizeSolutions(5)).toBe('5 решённых задач');
        expect(prettyServerUrl('http://localhost:3000/api')).toBe('localhost:3000');
        expect(prettyServerUrl('не адрес')).toBe('не адрес');
    });
    it('содержит названия всех уровней сложности', () => {
        expect(Object.keys(DIFFICULTY_LABELS)).toEqual(['easy', 'medium', 'hard']);
        expect(Object.keys(DIFFICULTY_SHORT_LABELS)).toEqual(['easy', 'medium', 'hard']);
        expect(DIFFICULTY_LABELS.hard).toBe('Повышенный');
    });
});
