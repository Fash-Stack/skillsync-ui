import { Link, type LinkProps } from 'react-router-dom';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import './Button.css';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'text'
  | 'on-dark'
  | 'danger';

interface BaseProps {
  variant?: ButtonVariant;
  size?: 'default' | 'small';
  fullWidth?: boolean;
  children: ReactNode;
  className?: string;
}

type ButtonProps = BaseProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    busy?: boolean;
  };

type LinkButtonProps = BaseProps & LinkProps;

function buildClasses({
  variant = 'primary',
  size = 'default',
  fullWidth = false,
  className = '',
}: Omit<BaseProps, 'children'>): string {
  return [
    'ui-btn',
    `ui-btn--${variant}`,
    size === 'small' ? 'ui-btn--small' : '',
    fullWidth ? 'ui-btn--full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');
}

export function Button({
  variant = 'primary',
  size = 'default',
  fullWidth = false,
  busy = false,
  disabled,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buildClasses({ variant, size, fullWidth, className })}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      {...rest}
    >
      {children}
    </button>
  );
}

export function LinkButton({
  variant = 'primary',
  size = 'default',
  fullWidth = false,
  className,
  children,
  ...rest
}: LinkButtonProps) {
  return (
    <Link className={buildClasses({ variant, size, fullWidth, className })} {...rest}>
      {children}
    </Link>
  );
}
