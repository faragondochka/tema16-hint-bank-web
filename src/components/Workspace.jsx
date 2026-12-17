import { useEffect, useState } from 'react';
import { describeError, getMeta, getTasks } from '../lib/api';
import { DIFFICULTY_LABELS, hintsLabel, pluralizeRu, prettyServerUrl, tasksLabel, } from '../lib/labels';
import { markTaskSolved, readSolvedTaskIds } from '../lib/storage';
import { AlertIcon, ArrowRightIcon, BookIcon, CheckIcon, CloseIcon, LightbulbIcon, RefreshIcon, SearchIcon, SettingsIcon, } from './Icons';
import { TaskCard } from './TaskCard';
import { TaskDialog } from './TaskDialog';
const FALLBACK_GRADES = [5, 6, 7, 8, 9];
const DIFFICULTY_VALUES = ['easy', 'medium', 'hard'];
export function Workspace({ baseUrl, health, onChangeServer }) {
    const [meta, setMeta] = useState(null);
    const [metaError, setMetaError] = useState(null);
    const [metaReload, setMetaReload] = useState(0);
    const [filters, setFilters] = useState({});
    const [searchText, setSearchText] = useState('');
    const [tasksReload, setTasksReload] = useState(0);
    const requestKey = `${baseUrl}|${filters.grade ?? ''}|${filters.topic ?? ''}|${filters.difficulty ?? ''}|${filters.search ?? ''}|${tasksReload}`;
    const [tasksResult, setTasksResult] = useState(null);
    const currentResult = tasksResult?.key === requestKey ? tasksResult : null;
    const tasksLoading = currentResult === null;
    const tasks = currentResult?.items ?? [];
    const total = currentResult?.total ?? 0;
    const tasksError = currentResult?.error ?? null;
    const [solved, setSolved] = useState(() => readSolvedTaskIds(baseUrl));
    const [selectedTaskId, setSelectedTaskId] = useState(null);
    useEffect(() => {
        let active = true;
        getMeta(baseUrl)
            .then((data) => {
            if (active)
                setMeta(data);
        })
            .catch((error) => {
            if (active)
                setMetaError(describeError(error));
        });
        return () => {
            active = false;
        };
    }, [baseUrl, metaReload]);
    useEffect(() => {
        const timeout = window.setTimeout(() => {
            setFilters((current) => {
                const nextSearch = searchText.trim();
                if ((current.search ?? '') === nextSearch)
                    return current;
                const next = { ...current };
                if (nextSearch) {
                    next.search = nextSearch;
                }
                else {
                    delete next.search;
                }
                return next;
            });
        }, 300);
        return () => window.clearTimeout(timeout);
    }, [searchText]);
    useEffect(() => {
        let active = true;
        getTasks(baseUrl, filters)
            .then((response) => {
            if (active) {
                setTasksResult({
                    key: requestKey,
                    items: response.items,
                    total: response.total,
                    error: null,
                });
            }
        })
            .catch((error) => {
            if (active) {
                setTasksResult({
                    key: requestKey,
                    items: [],
                    total: 0,
                    error: describeError(error),
                });
            }
        });
        return () => {
            active = false;
        };
    }, [baseUrl, filters, requestKey]);
    function setGrade(grade) {
        setFilters((current) => {
            const next = { ...current };
            if (grade === undefined)
                delete next.grade;
            else
                next.grade = grade;
            return next;
        });
    }
    function setTopic(topic) {
        setFilters((current) => {
            const next = { ...current };
            if (!topic)
                delete next.topic;
            else
                next.topic = topic;
            return next;
        });
    }
    function setDifficulty(difficulty) {
        setFilters((current) => {
            const next = { ...current };
            if (!difficulty)
                delete next.difficulty;
            else
                next.difficulty = difficulty;
            return next;
        });
    }
    function resetFilters() {
        setSearchText('');
        setFilters({});
    }
    function handleSolved(taskId) {
        setSolved(markTaskSolved(baseUrl, taskId));
    }
    const activeFilterCount = [
        filters.grade !== undefined,
        Boolean(filters.topic),
        Boolean(filters.difficulty),
        Boolean(searchText.trim()),
    ].filter(Boolean).length;
    const bankSize = meta?.taskCount ?? health.taskCount;
    const solvedCount = Math.min(solved.size, bankSize);
    const progressPercent = bankSize > 0 ? Math.round((solvedCount / bankSize) * 100) : 0;
    const gradeOptions = meta?.grades ?? FALLBACK_GRADES.map((grade) => ({ grade, count: null }));
    const difficultyOptions = DIFFICULTY_VALUES.map((value) => ({
        value,
        count: meta?.difficulties.find((item) => item.value === value)?.count ?? null,
    }));
    return (<div className="app-shell">
      <header className="site-header">
        <div className="header-inner">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              ∑
            </span>
            <div className="brand-text">
              <span className="brand-kicker">Математика · 5–9 классы</span>
              <span className="brand-name">Банк задач с подсказками</span>
            </div>
          </div>
          <div className="header-actions">
            <div className="server-chip" title={`Адрес API: ${baseUrl}`}>
              <span className="server-dot" aria-hidden="true"/>
              <span className="server-chip-label">Сервер</span>
              <strong>{prettyServerUrl(baseUrl)}</strong>
            </div>
            <button className="server-change" type="button" onClick={onChangeServer}>
              <SettingsIcon width={18} height={18}/>
              <span>Изменить адрес</span>
            </button>
          </div>
        </div>
      </header>

      <main className="site-main">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="eyebrow-line" aria-hidden="true"/>
              Учимся думать, а не списывать
            </p>
            <h1 id="hero-title">
              Одна задача. <em>Три ступени</em> к ответу.
            </h1>
            <p className="hero-lead">
              Выберите тему по силам и открывайте подсказки по одной. Они подскажут следующий шаг,
              но не отнимут радость собственного решения.
            </p>
            <div className="hero-features" aria-label="Что внутри">
              <span>
                <LightbulbIcon width={17} height={17}/>
                {hintsLabel(3)} к каждой задаче
              </span>
              <span>
                <CheckIcon width={17} height={17}/>
                Мгновенная проверка ответа
              </span>
            </div>
          </div>

          <aside className="progress-card" aria-label="Ваш прогресс">
            <div className="progress-card-top">
              <span className="progress-label">Ваш прогресс</span>
              <span className="progress-icon" aria-hidden="true">
                <BookIcon width={23} height={23}/>
              </span>
            </div>
            <p className="progress-number">
              <strong>{solvedCount}</strong>
              <span>из {bankSize} задач</span>
            </p>
            <div className="progress-track" role="progressbar" aria-label="Решено задач" aria-valuemin={0} aria-valuemax={bankSize} aria-valuenow={solvedCount} aria-valuetext={`${solvedCount} из ${bankSize}`}>
              <span style={{ width: `${progressPercent}%` }}/>
            </div>
            <div className="progress-meta">
              <span>{progressPercent}% банка</span>
              <span>{tasksLabel(bankSize)}</span>
            </div>
            <p className="progress-message">
              {solvedCount === 0 &&
            'Всё начинается с первой задачи. Если будет трудно — загляните в первую подсказку.'}
              {solvedCount > 0 &&
            solvedCount < bankSize &&
            `Вы уже решили ${solvedCount} ${pluralizeRu(solvedCount, 'задачу', 'задачи', 'задач')}. Продолжайте в своём темпе.`}
              {solvedCount === bankSize &&
            'Весь банк пройден. Отличная работа — теперь можно вернуться и повторить.'}
            </p>
          </aside>
        </section>

        <section className="catalog" aria-labelledby="catalog-title">
          <div className="catalog-heading">
            <div>
              <p className="section-kicker">Каталог задач</p>
              <h2 id="catalog-title">Выберите, с чего начать</h2>
            </div>
            <p className="results-count" role="status" aria-live="polite">
              {tasksLoading
            ? 'Подбираем задачи…'
            : tasksError
                ? 'Список временно недоступен'
                : `Найдено: ${tasksLabel(total)}`}
            </p>
          </div>

          <div className="filters">
            <div className="search-field">
              <span className="search-icon" aria-hidden="true">
                <SearchIcon width={20} height={20}/>
              </span>
              <label className="sr-only" htmlFor="task-search">
                Поиск по задачам
              </label>
              <input id="task-search" type="search" placeholder="Найти задачу: например, «проценты» или «треугольник»" value={searchText} onChange={(event) => setSearchText(event.target.value)} autoComplete="off"/>
              {searchText && (<button className="search-clear" type="button" aria-label="Очистить поиск" onClick={() => setSearchText('')}>
                  <CloseIcon width={17} height={17}/>
                </button>)}
            </div>

            <div className="filters-row">
              <div className="grade-tabs" role="group" aria-label="Класс">
                <button className={`grade-tab ${filters.grade === undefined ? 'is-active' : ''}`} type="button" aria-pressed={filters.grade === undefined} onClick={() => setGrade(undefined)}>
                  Все классы
                </button>
                {gradeOptions.map((item) => (<button key={item.grade} className={`grade-tab ${filters.grade === item.grade ? 'is-active' : ''}`} type="button" aria-pressed={filters.grade === item.grade} aria-label={`${item.grade} класс${item.count !== null ? `, ${tasksLabel(item.count)}` : ''}`} onClick={() => setGrade(filters.grade === item.grade ? undefined : item.grade)}>
                    {item.grade}
                    {item.count !== null && <span className="grade-count">{item.count}</span>}
                  </button>))}
              </div>

              <div className="filter-selects">
                <label className="select-field">
                  <span>Тема</span>
                  <select value={filters.topic ?? ''} onChange={(event) => setTopic(event.target.value)}>
                    <option value="">Все темы</option>
                    {meta?.topics.map((topic) => (<option key={topic.slug} value={topic.slug}>
                        {topic.title} · {topic.count}
                      </option>))}
                  </select>
                </label>
                <label className="select-field">
                  <span>Сложность</span>
                  <select value={filters.difficulty ?? ''} onChange={(event) => setDifficulty(event.target.value)}>
                    <option value="">Любая</option>
                    {difficultyOptions.map((item) => (<option key={item.value} value={item.value}>
                        {DIFFICULTY_LABELS[item.value]}
                        {item.count !== null ? ` · ${item.count}` : ''}
                      </option>))}
                  </select>
                </label>
                {activeFilterCount > 0 && (<button className="reset-filters" type="button" onClick={resetFilters}>
                    <RefreshIcon width={17} height={17}/>
                    Сбросить
                    <span className="reset-count" aria-label={`Активных фильтров: ${activeFilterCount}`}>
                      {activeFilterCount}
                    </span>
                  </button>)}
              </div>
            </div>
          </div>

          {metaError && (<div className="meta-warning" role="status">
              <AlertIcon width={19} height={19}/>
              <p>
                Не удалось загрузить названия тем и счётчики. Задачи остаются доступны, а фильтры
                можно обновить.
              </p>
              <button type="button" onClick={() => {
                setMetaError(null);
                setMetaReload((value) => value + 1);
            }}>
                Повторить
              </button>
            </div>)}

          {tasksLoading && (<div aria-busy="true">
              <p className="sr-only" role="status">
                Загружаем задачи…
              </p>
              <ul className="task-grid" aria-hidden="true">
                {Array.from({ length: 6 }, (_, index) => (<li key={index}>
                    <div className="task-skeleton">
                      <span className="skeleton-line skeleton-short"/>
                      <span className="skeleton-line skeleton-title"/>
                      <span className="skeleton-line skeleton-medium"/>
                      <span className="skeleton-line skeleton-footer"/>
                    </div>
                  </li>))}
              </ul>
            </div>)}

          {!tasksLoading && tasksError && (<div className="catalog-state" role="alert">
              <span className="state-icon state-icon-error">
                <AlertIcon width={28} height={28}/>
              </span>
              <h3>Не получилось загрузить задачи</h3>
              <p>{tasksError}</p>
              <button className="button button-secondary" type="button" onClick={() => setTasksReload((value) => value + 1)}>
                <RefreshIcon width={18} height={18}/>
                Попробовать снова
              </button>
            </div>)}

          {!tasksLoading && !tasksError && tasks.length === 0 && (<div className="catalog-state">
              <span className="state-icon state-icon-empty" aria-hidden="true">
                ∅
              </span>
              <h3>Под такие условия задач нет</h3>
              <p>Попробуйте выбрать другой класс, тему или сложность — или сбросьте фильтры.</p>
              <button className="button button-secondary" type="button" onClick={resetFilters}>
                <RefreshIcon width={18} height={18}/>
                Сбросить фильтры
              </button>
            </div>)}

          {!tasksLoading && !tasksError && tasks.length > 0 && (<ul className="task-grid" aria-label="Найденные задачи">
              {tasks.map((task) => (<li key={task.id}>
                  <TaskCard task={task} solved={solved.has(task.id)} onOpen={(taskId) => setSelectedTaskId(taskId)}/>
                </li>))}
            </ul>)}
        </section>
      </main>

      <footer className="site-footer">
        <span>Тема 16 · Банк задач с подсказками</span>
        <span>А-12-24 · Иванова З. К.</span>
        <a href="https://github.com/faragondochka/tema16-hint-bank-web" target="_blank" rel="noreferrer">
          Исходный код
          <ArrowRightIcon width={15} height={15}/>
        </a>
      </footer>

      {selectedTaskId && (<TaskDialog key={selectedTaskId} baseUrl={baseUrl} taskId={selectedTaskId} onClose={() => setSelectedTaskId(null)} onSolved={handleSolved}/>)}
    </div>);
}
