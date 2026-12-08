import { forwardRef, useId, useState, type InputHTMLAttributes } from 'react';
import './TextField.css';

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  type?: 'text' | 'email' | 'password' | 'number' | 'url';
  hint?: string;
  error?: string | null;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, type = 'text', hint, error, id, className = '', ...rest },
  ref
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;

  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const effectiveType = isPassword ? (showPassword ? 'text' : 'password') : type;

  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`ui-field ${className}`.trim()}>
      <label htmlFor={inputId} className="ui-field__label">
        {label}
      </label>

      {hint && (
        <span id={hintId} className="ui-field__hint">
          {hint}
        </span>
      )}

      <div className="ui-field__control-wrap">
        <input
          ref={ref}
          id={inputId}
          type={effectiveType}
          className={[
            'ui-field__input',
            isPassword ? 'ui-field__input--with-toggle' : '',
            error ? 'ui-field__input--error' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          {...rest}
        />

        {isPassword && (
          <button
            type="button"
            className="ui-field__toggle"
            aria-pressed={showPassword}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            onClick={() => setShowPassword((prev) => !prev)}
            disabled={rest.disabled}
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        )}
      </div>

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
});
