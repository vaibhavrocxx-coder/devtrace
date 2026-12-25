import React, { useId, useState } from 'react';
import { AlertCircle, Eye, EyeOff, Lock } from 'lucide-react';
import { cn } from '../../lib/cn';
import './Input.css';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leadingIcon?: React.ReactNode;
  trailingElement?: React.ReactNode;
  rightLabelElement?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      helperText,
      error,
      leadingIcon,
      trailingElement,
      rightLabelElement,
      required,
      readOnly,
      disabled,
      type = 'text',
      id,
      className,
      ...rest
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const errorId = `${inputId}-error`;
    const [showPassword, setShowPassword] = useState(false);

    const isPassword = type === 'password';
    const effectiveType = isPassword ? (showPassword ? 'text' : 'password') : type;

    return (
      <div className={cn('dt-ui-field', className)}>
        {(label || rightLabelElement) && (
          <div className="dt-ui-field__label-row">
            {label && (
              <label htmlFor={inputId}>
                {label}
                {required && (
                  <span className="dt-ui-field__required" aria-hidden="true">
                    *
                  </span>
                )}
              </label>
            )}
            {rightLabelElement}
          </div>
        )}

        <div
          className={cn(
            'dt-ui-input-wrap',
            Boolean(error) && 'dt-ui-input-wrap--error',
            readOnly && 'dt-ui-input-wrap--readonly',
            disabled && 'dt-ui-input-wrap--disabled'
          )}
        >
          {leadingIcon && (
            <span className="dt-ui-input__slot dt-ui-input__slot--leading" aria-hidden="true">
              {leadingIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            type={effectiveType}
            required={required}
            readOnly={readOnly}
            disabled={disabled}
            aria-invalid={error ? 'true' : undefined}
            aria-errormessage={error ? errorId : undefined}
            className="dt-ui-input"
            {...rest}
          />
          {(isPassword || trailingElement || readOnly) && (
            <span className="dt-ui-input__slot dt-ui-input__slot--trailing">
              {readOnly && !trailingElement && <Lock size={13} aria-hidden="true" />}
              {trailingElement}
              {isPassword && (
                <button
                  type="button"
                  className="dt-ui-input__eye"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              )}
            </span>
          )}
        </div>

        {error ? (
          <div id={errorId} className="dt-ui-field__error" role="alert">
            <AlertCircle size={13} aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : (
          helperText && <p className="dt-ui-field__helper">{helperText}</p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
