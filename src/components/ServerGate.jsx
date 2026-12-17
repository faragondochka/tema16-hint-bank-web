import { useId, useState } from 'react';
import { normalizeServerUrl } from '../lib/storage';
import { AlertIcon, ArrowRightIcon, LightbulbIcon, LockIcon, ServerIcon } from './Icons';
const steps = [
    {
        number: '01',
        title: 'Найдите подходящую задачу',
        text: 'Фильтруйте банк по классу, теме, сложности или ключевому слову.',
    },
    {
        number: '02',
        title: 'Открывайте подсказки постепенно',
        text: 'Каждая следующая ступень чуть ближе подводит к идее решения.',
    },
    {
        number: '03',
        title: 'Проверьте ответ и разберитесь',
        text: 'После верного ответа откроется краткое объяснение — для самопроверки.',
    },
];
export function ServerGate({ initialValue = '', checking, error, canCancel = false, onConnect, onCancel, }) {
    const [value, setValue] = useState(initialValue);
    const [localError, setLocalError] = useState(null);
    const [dirty, setDirty] = useState(false);
    const helpId = useId();
    const errorId = useId();
    const inputId = useId();
    const shownError = dirty ? localError : (localError ?? error);
    function handleSubmit(event) {
        event.preventDefault();
        const normalized = normalizeServerUrl(value);
        if (!normalized) {
            setLocalError('Введите корректный HTTP- или HTTPS-адрес, например http://localhost:3000.');
            return;
        }
        setLocalError(null);
        setDirty(false);
        onConnect(normalized);
    }
    return (<div className="gate">
      <div className="gate-orbit gate-orbit-one" aria-hidden="true"/>
      <div className="gate-orbit gate-orbit-two" aria-hidden="true"/>

      <div className="gate-shell">
        <header className="gate-header">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              ∑
            </span>
            <div className="brand-text">
              <span className="brand-kicker">Математика · 5–9 классы</span>
              <span className="brand-name">Банк задач с подсказками</span>
            </div>
          </div>
          <span className="gate-header-note">Учебный проект · Тема 16</span>
        </header>

        <main className="gate-layout">
          <section className="gate-intro" aria-labelledby="gate-heading">
            <p className="eyebrow eyebrow-light">
              <span className="eyebrow-line" aria-hidden="true"/>
              Учимся думать, а не списывать
            </p>
            <h1 id="gate-heading">
              Одна задача.
              <br />
              <em>Три ступени</em> к ответу.
            </h1>
            <p className="gate-lead">
              Банк математических задач, в котором подсказка не выдаёт готовое решение, а помогает
              сделать следующий шаг самому.
            </p>

            <ol className="gate-steps">
              {steps.map((step) => (<li key={step.number}>
                  <span className="gate-step-number">{step.number}</span>
                  <div>
                    <h2>{step.title}</h2>
                    <p>{step.text}</p>
                  </div>
                </li>))}
            </ol>

            <div className="gate-formula gate-formula-one" aria-hidden="true">
              ax² + bx + c = 0
            </div>
          </section>

          <section className="connect-card" aria-labelledby="connect-heading">
            <div className="connect-card-top">
              <span className="connect-icon">
                <ServerIcon width={26} height={26}/>
              </span>
              <span className="connect-step">Шаг 1 · Подключение</span>
            </div>
            <h2 id="connect-heading">Укажите адрес сервера</h2>
            <p className="connect-description">
              Интерфейс работает с любым запущенным экземпляром API. Адрес сохранится в этом
              браузере, и при следующем визите подключаться заново не придётся.
            </p>

            <form className="connect-form" onSubmit={handleSubmit} noValidate>
              <label htmlFor={inputId}>Адрес сервера</label>
              <div className={`connect-input ${shownError ? 'has-error' : ''}`}>
                <span className="connect-input-icon" aria-hidden="true">
                  <ServerIcon width={19} height={19}/>
                </span>
                <input id={inputId} name="serverUrl" type="text" inputMode="url" autoComplete="url" spellCheck={false} placeholder="http://localhost:3000" value={value} onChange={(event) => {
            setValue(event.target.value);
            setLocalError(null);
            setDirty(true);
        }} disabled={checking} aria-invalid={shownError ? 'true' : 'false'} aria-describedby={`${helpId}${shownError ? ` ${errorId}` : ''}`}/>
              </div>
              <p className="connect-help" id={helpId}>
                Например, <code>http://localhost:3000</code> или <code>localhost:3000</code>.
                Схему <code>http://</code> можно не писать.
              </p>
              {shownError && (<p className="form-error" id={errorId} role="alert">
                  <AlertIcon width={18} height={18}/>
                  <span>{shownError}</span>
                </p>)}
              <button className="button button-primary connect-submit" type="submit" disabled={checking || value.trim().length === 0}>
                {checking ? (<>
                    <span className="spinner" aria-hidden="true"/>
                    Проверяем соединение…
                  </>) : (<>
                    Подключиться к банку
                    <ArrowRightIcon width={19} height={19}/>
                  </>)}
              </button>
              {canCancel && onCancel && !checking && (<button className="button button-quiet connect-cancel" type="button" onClick={onCancel}>
                  Остаться на прежнем сервере
                </button>)}
            </form>

            {checking && (<p className="connect-checking" role="status">
                <LightbulbIcon width={17} height={17}/>
                Проверяем, что сервер доступен и отвечает как банк задач…
              </p>)}

            <div className="connect-privacy">
              <LockIcon width={16} height={16}/>
              <span>Адрес и ваш прогресс хранятся только в локальном хранилище браузера.</span>
            </div>
          </section>
        </main>

        <footer className="gate-footer">
          <span>А-12-24 · Иванова З. К.</span>
          <span>45 задач · 5–9 классы · 3 подсказки к каждой</span>
        </footer>
      </div>
    </div>);
}
