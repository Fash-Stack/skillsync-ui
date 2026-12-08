import { forwardRef, useId, type InputHTMLAttributes } from 'react';
import './Checkbox.css';

interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  hint?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  function Checkbox({ label, hint, id, className = '', ...rest }, ref) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const hintId = hint ? `${inputId}-hint` : undefined;

    return (
      <div className={`ui-check ${className}`.trim()}>
        <input
          ref={ref}
          id={inputId}
          type="checkbox"
          className="ui-check__input"
          aria-describedby={hintId}
          {...rest}
        />
        <div className="ui-check__body">
          <label htmlFor={inputId} className="ui-check__label">
            {label}
          </label>
          {hint && (
            <span id={hintId} className="ui-check__hint">
              {hint}
            </span>
          )}
        </div>
      </div>
    );
  }
);
