import './PathDiagram.css';

export interface PathStep {
  label: string;
  detail: string;
  status: 'upcoming' | 'next' | 'done';
}

interface PathDiagramProps {
  steps: PathStep[];
  heading?: string;
}

export function PathDiagram({ steps, heading = 'Your path in this course' }: PathDiagramProps) {
  return (
    <div className="path-box" aria-label={heading}>
      <ol className="path-list">
        {steps.map((step, index) => (
          <li key={step.label} className={`path-step path-step--${step.status}`}>
            <div className="path-step__marker" aria-hidden="true">
              {index + 1}
            </div>
            <div className="path-step__body">
              <div className="path-step__header">
                <span className="path-step__label">{step.label}</span>
                {step.status === 'next' && (
                  <span className="path-step__tag">First step</span>
                )}
              </div>
              <p className="path-step__detail">{step.detail}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
