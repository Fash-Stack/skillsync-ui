import { useState } from 'react';
import { Badge } from './Badge';
import './PathMonolith.css';

export interface MonolithStep {
  id: string;
  number: string;
  title: string;
  summary: string;
  badgeText?: string;
}

const PATH_STEPS: MonolithStep[] = [
  {
    id: 'learn',
    number: '01',
    title: 'Learn',
    summary: 'Short, focused lessons built to load smoothly on mobile data.',
  },
  {
    id: 'practise',
    number: '02',
    title: 'Practise',
    summary: 'Step-by-step workshop tasks so you apply what you watch.',
  },
  {
    id: 'prove',
    number: '03',
    title: 'Prove',
    summary: 'Submit your own project for human review and clear feedback.',
    badgeText: 'Coming soon',
  },
  {
    id: 'earn',
    number: '04',
    title: 'Earn',
    summary: 'Unlock a verifiable SkillSync certificate when you finish the Path.',
    badgeText: 'Coming soon',
  },
];

export function PathMonolith() {
  const [activeId, setActiveId] = useState<string>('learn');

  return (
    <div className="path-monolith" aria-label="The SkillSync Path: Learn, Practise, Prove, Earn">
      <div className="path-monolith__header">
        <span className="path-monolith__eyebrow">The SkillSync Path</span>
        <Badge tone="amber">4 steps to proof</Badge>
      </div>

      <ol className="path-monolith__track">
        {PATH_STEPS.map((step, idx) => {
          const isActive = step.id === activeId;
          return (
            <li
              key={step.id}
              className={`path-monolith__item path-monolith__item--step-${idx + 1} ${
                isActive ? 'path-monolith__item--active' : ''
              }`}
            >
              <span className="path-monolith__node" aria-hidden="true">
                {step.number}
              </span>

              <button
                type="button"
                className="path-monolith__card"
                aria-pressed={isActive}
                onClick={() => setActiveId(step.id)}
              >
                <div className="path-monolith__card-top">
                  <span className="path-monolith__title">{step.title}</span>
                  {step.badgeText && <Badge tone="amber">{step.badgeText}</Badge>}
                </div>
                <p className="path-monolith__summary">{step.summary}</p>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
