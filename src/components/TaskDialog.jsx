import { useEffect, useRef, useState } from 'react';
import { checkAnswer, describeError, getHint, getTask } from '../lib/api';
import { DIFFICULTY_LABELS } from '../lib/labels';
import { AlertIcon, CheckIcon, CloseIcon, LightbulbIcon, RefreshIcon, } from './Icons';
export function TaskDialog({ baseUrl, taskId, onClose, onSolved }) {
    const dialogRef = useRef(null);
    const [reloadKey, setReloadKey] = useState(0);
    const loadKey = `${baseUrl}|${taskId}|${reloadKey}`;
    const [loadState, setLoadState] = useState(null);
    const currentLoad = loadState?.key === loadKey ? loadState : null;
    const loading = currentLoad === null;
    const task = currentLoad?.task ?? null;
    const loadError = currentLoad?.error ?? null;
    const [hints, setHints] = useState([]);
    const [hintLoading, setHintLoading] = useState(false);
    const [hintError, setHintError] = useState(null);
    const [answer, setAnswer] = useState('');
    const [attempt, setAttempt] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState(null);
    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog)
            return;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        if (!dialog.open) {
            if (typeof dialog.showModal === 'function') {
                dialog.showModal();
            }
            else {
                dialog.setAttribute('open', '');
            }
        }
        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, []);
    useEffect(() => {
        let active = true;
        getTask(baseUrl, taskId)
            .then((data) => {
            if (active) {
                setLoadState({ key: loadKey, task: data, error: null });
            }
        })
            .catch((error) => {
            if (active) {
                setLoadState({ key: loadKey, task: null, error: describeError(error) });
            }
        });
        return () => {
            active = false;
        };
    }, [baseUrl, taskId, loadKey]);
    function closeDialog() {
        const dialog = dialogRef.current;
        if (dialog?.open && typeof dialog.close === 'function') {
            dialog.close();
        }
        else {
            onClose();
        }
    }
    function handleBackdropClick(event) {
        if (event.target === dialogRef.current) {
            closeDialog();
        }
    }
    async function revealNextHint() {
        if (!task || hintLoading || hints.length >= task.hintCount)
            return;
        const nextStep = hints.length + 1;
        setHintLoading(true);
        setHintError(null);
        try {
            const response = await getHint(baseUrl, taskId, nextStep);
            setHints((current) => [...current, { step: response.step, text: response.hint }]);
        }
        catch (error) {
            setHintError(describeError(error));
        }
        finally {
            setHintLoading(false);
        }
    }
    async function submitAnswer(event) {
        event.preventDefault();
        const trimmed = answer.trim();
        if (!task || !trimmed || submitting || attempt?.correct)
            return;
        setSubmitting(true);
        setSubmitError(null);
        setAttempt(null);
        try {
            const result = await checkAnswer(baseUrl, taskId, trimmed);
            setAttempt(result);
            if (result.correct) {
                onSolved(task.id);
            }
        }
        catch (error) {
            setSubmitError(describeError(error));
        }
        finally {
            setSubmitting(false);
        }
    }
    return (<dialog ref={dialogRef} className="task-dialog" aria-labelledby="task-dialog-title" onClose={onClose} onClick={handleBackdropClick}>
      <div className="dialog-panel">
        <button className="dialog-close" type="button" onClick={closeDialog} aria-label="Закрыть задачу">
          <CloseIcon width={22} height={22}/>
        </button>

        {loading && (<div className="dialog-state" role="status">
            <span className="spinner spinner-dark" aria-hidden="true"/>
            <h2 id="task-dialog-title">Загружаем условие…</h2>
            <p>Это займёт мгновение.</p>
          </div>)}

        {!loading && loadError && (<div className="dialog-state" role="alert">
            <span className="state-icon state-icon-error">
              <AlertIcon width={28} height={28}/>
            </span>
            <h2 id="task-dialog-title">Не удалось открыть задачу</h2>
            <p>{loadError}</p>
            <button className="button button-primary" type="button" onClick={() => setReloadKey((value) => value + 1)}>
              <RefreshIcon width={18} height={18}/>
              Попробовать снова
            </button>
          </div>)}

        {!loading && task && (<div className="dialog-content">
            <header className="dialog-heading">
              <div className="dialog-tags">
                <span className="task-grade">{task.grade} класс</span>
                <span className="dialog-topic">{task.topicTitle}</span>
                <span className={`difficulty-pill difficulty-${task.difficulty}`}>
                  <span className="difficulty-dot" aria-hidden="true"/>
                  {DIFFICULTY_LABELS[task.difficulty]}
                </span>
              </div>
              <h2 id="task-dialog-title">{task.title}</h2>
            </header>

            <div className="task-prompt-wrap">
              <span className="section-label">Условие</span>
              <p className="task-prompt">{task.prompt}</p>
            </div>

            <div className="task-workspace">
              <section className="hints-panel" aria-labelledby="hints-title">
                <div className="panel-heading">
                  <h3 id="hints-title">
                    <span className="panel-icon">
                      <LightbulbIcon width={19} height={19}/>
                    </span>
                    Подсказки
                  </h3>
                  <span className="hints-counter" aria-live="polite">
                    {hints.length} из {task.hintCount} открыто
                  </span>
                </div>
                <p className="panel-subtitle">
                  Открывайте по одной. Сначала попробуйте сделать следующий шаг сами.
                </p>

                {hints.length > 0 && (<ol className="hints-list">
                    {hints.map((hint, index) => (<li key={hint.step} className="hint-item">
                        <span className="hint-number" aria-hidden="true">
                          {hint.step}
                        </span>
                        <p>{hint.text}</p>
                        {index === hints.length - 1 && (<span className="hint-new" aria-label="Новая подсказка">
                            новая
                          </span>)}
                      </li>))}
                  </ol>)}

                {hints.length === 0 && (<div className="hint-placeholder">
                    <span className="hint-placeholder-icon" aria-hidden="true">
                      <LightbulbIcon width={24} height={24}/>
                    </span>
                    <p>
                      Здесь появятся подсказки. Первая обычно напоминает нужное правило или
                      подсказывает, с чего начать.
                    </p>
                  </div>)}

                {hintError && (<p className="inline-error" role="alert">
                    <AlertIcon width={17} height={17}/>
                    {hintError}
                  </p>)}

                {hints.length < task.hintCount ? (<button className="hint-button" type="button" onClick={revealNextHint} disabled={hintLoading}>
                    {hintLoading ? (<>
                        <span className="spinner spinner-dark" aria-hidden="true"/>
                        Открываем подсказку…
                      </>) : (<>
                        <LightbulbIcon width={19} height={19}/>
                        {hints.length === 0
                        ? 'Показать первую подсказку'
                        : 'Показать следующую подсказку'}
                        <span className="hint-steps-left">
                          {hints.length === 0 ? 'Шаг 1' : `Шаг ${hints.length + 1}`} из{' '}
                          {task.hintCount}
                        </span>
                      </>)}
                  </button>) : (<p className="hints-complete">
                    <CheckIcon width={17} height={17}/>
                    Все подсказки открыты. Теперь попробуйте записать ответ.
                  </p>)}
              </section>

              <section className="answer-panel" aria-labelledby="answer-title">
                <div className="panel-heading">
                  <h3 id="answer-title">Ваш ответ</h3>
                </div>
                <p className="answer-format" id="answer-format">
                  <span>Формат:</span> {task.answerHint}.
                </p>
                <form className="answer-form" onSubmit={submitAnswer} noValidate>
                  <label htmlFor="answer-input">Введите число или дробь</label>
                  <div className="answer-row">
                    <input id="answer-input" name="answer" type="text" inputMode="text" autoComplete="off" spellCheck={false} placeholder="Например, 3/4 или 0,75" value={answer} onChange={(event) => {
                setAnswer(event.target.value);
                setSubmitError(null);
                if (attempt && !attempt.correct)
                    setAttempt(null);
            }} aria-describedby="answer-format" disabled={submitting || attempt?.correct === true} aria-invalid={attempt && !attempt.correct ? 'true' : 'false'}/>
                    <button className="button button-primary answer-submit" type="submit" disabled={submitting || answer.trim().length === 0 || attempt?.correct === true}>
                      {submitting ? (<>
                          <span className="spinner" aria-hidden="true"/>
                          Проверяем…
                        </>) : ('Проверить ответ')}
                    </button>
                  </div>
                </form>

                {submitError && (<p className="inline-error answer-network-error" role="alert">
                    <AlertIcon width={17} height={17}/>
                    {submitError}
                  </p>)}

                {attempt && (<div className={`attempt-result ${attempt.correct ? 'is-correct' : 'is-wrong'}`} role={attempt.correct ? 'status' : 'alert'}>
                    <span className="attempt-icon" aria-hidden="true">
                      {attempt.correct ? (<CheckIcon width={22} height={22}/>) : (<AlertIcon width={22} height={22}/>)}
                    </span>
                    <div className="attempt-body">
                      <strong>
                        {attempt.correct
                    ? 'Получилось!'
                    : attempt.formatValid
                        ? 'Есть над чем поработать'
                        : 'Проверьте запись'}
                      </strong>
                      <p>{attempt.feedback}</p>
                      {attempt.correct && (<>
                          <div className="correct-answer">
                            <span>Правильный ответ</span>
                            <strong>{attempt.answer}</strong>
                          </div>
                          {attempt.explanation && (<div className="explanation">
                              <h4>Как решается задача</h4>
                              <p>{attempt.explanation}</p>
                            </div>)}
                        </>)}
                    </div>
                  </div>)}
              </section>
            </div>
          </div>)}
      </div>
    </dialog>);
}
