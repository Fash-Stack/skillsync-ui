import { forwardRef, useId, type TextareaHTMLAttributes } from 'react';
import './TextField.css';
import './TextArea.css';

interface TextAreaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'children'> {
  label: string;
  hint?: string;
  error?: string | null;
}

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(
  function TextArea(
    { label, hint, error, id, className = '', rows = 4, ...rest },
    ref
  ) {
    const generatedId = useId();
    const textAreaId = id ?? generatedId;
    const hintId = hint ? `${textAreaId}-hint` : undefined;
    const errorId = error ? `${textAreaId}-error` : undefined;
    const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

    return (
      <div className={`ui-field ${className}`.trim()}>
        <label htmlFor={textAreaId} className="ui-field__label">
          {label}
        </label>

        {hint && (
          <span id={hintId} className="ui-field__hint">
            {hint}
          </span>
        )}

        <textarea
          ref={ref}
          id={textAreaId}
          rows={rows}
          className={[
            'ui-field__input',
            'ui-field__textarea',
            error ? 'ui-field__input--error' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          {...rest}
        />

        {error && (
          <p id={errorId} className="ui-field__error">
            <svg
              className="ui-field__error-icon"
              width="16"
              height="16"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M10 2L1 18h18L10 2zm-1 6h2v4H9V8zm0 6h2v2H9v-2z" />
            </svg>
            <span>{error}</span>
          </p>
        )}
      </div>
    );
  }
);
