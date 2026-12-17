import { DIFFICULTY_SHORT_LABELS, hintsLabel } from '../lib/labels';
import { ArrowRightIcon, CheckIcon, LightbulbIcon } from './Icons';
export function TaskCard({ task, solved, onOpen }) {
    return (<article className={`task-card ${solved ? 'is-solved' : ''}`} data-grade={task.grade}>
      <button className="task-card-hit" type="button" onClick={() => onOpen(task.id)} aria-label={`Открыть задачу «${task.title}»`}>
        <span className="task-card-top">
          <span className="task-code">{task.id}</span>
          <span className={`difficulty-pill difficulty-${task.difficulty}`}>
            <span className="difficulty-dot" aria-hidden="true"/>
            {DIFFICULTY_SHORT_LABELS[task.difficulty]}
          </span>
        </span>
        <span className="task-card-body">
          <span className="task-title">{task.title}</span>
          <span className="task-topic">{task.topicTitle}</span>
        </span>
        <span className="task-card-bottom">
          <span className="task-meta">
            <span className="task-grade">{task.grade} класс</span>
            <span className="task-hints">
              <LightbulbIcon width={15} height={15}/>
              {hintsLabel(task.hintCount)}
            </span>
          </span>
          {solved ? (<span className="solved-badge">
              <CheckIcon width={15} height={15}/>
              Решено
            </span>) : (<span className="task-open-hint">
              Открыть
              <ArrowRightIcon width={17} height={17}/>
            </span>)}
        </span>
      </button>
    </article>);
}
