import React, { useId, useState } from 'react';
import { AlertCircle, Eye, EyeOff, Lock } from 'lucide-react';

export interface DTInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leadingIcon?: React.ReactNode;
  trailingElement?: React.ReactNode;
  rightLabelElement?: React.ReactNode;
}

export const DTInput = React.forwardRef<HTMLInputElement, DTInputProps>(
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
      type = 'text',
      id,
      className = '',
      onBlur,
      onInput,
      ...rest
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const errorId = `${inputId}-error`;
    const [showPassword, setShowPassword] = useState(false);
    const [ariaInvalid, setAriaInvalid] = useState<boolean | undefined>(
      error ? true : undefined
    );

    const isPassword = type === 'password';
    const effectiveType = isPassword ? (showPassword ? 'text' : 'password') : type;

    const syncAria = (el: HTMLInputElement) => {
      if (error) {
        setAriaInvalid(true);
        return;
      }
      try {
        const isUserInvalid = el.matches(':user-invalid') || !el.checkValidity();
        setAriaInvalid(isUserInvalid ? true : undefined);
      } catch {
        setAriaInvalid(!el.checkValidity() ? true : undefined);
      }
    };

    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      if (required && !readOnly) {
        syncAria(e.currentTarget);
      }
      onBlur?.(e);
    };

    const handleInput = (e: React.InputEvent<HTMLInputElement>) => {
      if (ariaInvalid || error) {
        if (e.currentTarget.checkValidity()) {
          setAriaInvalid(undefined);
        }
      }
      onInput?.(e);
    };

    return (
      <div className={`dt-field-group ${className}`}>
        {(label || rightLabelElement) && (
          <div className="dt-field-label">
            {label && (
              <label htmlFor={inputId}>
                {label}
                {required && (
                  <span className="dt-required-mark" aria-hidden="true">
                    *
                  </span>
                )}
              </label>
            )}
            {rightLabelElement}
          </div>
        )}

        <div
          className={`dt-input-wrapper ${error ? 'has-error' : ''} ${
            readOnly ? 'is-readonly' : ''
          }`.trim()}
        >
          {leadingIcon && (
            <span className="dt-input-leading" aria-hidden="true">
              {leadingIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            type={effectiveType}
            required={required}
            readOnly={readOnly}
            aria-invalid={error ? 'true' : ariaInvalid ? 'true' : undefined}
            aria-errormessage={error || ariaInvalid ? errorId : undefined}
            className="dt-native-input"
            onBlur={handleBlur}
            onInput={handleInput}
            {...rest}
          />
          {(isPassword || trailingElement || readOnly) && (
            <div
              className="dt-input-trailing"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              {readOnly && !trailingElement && (
                <Lock size={13} style={{ color: 'var(--dt-muted)' }} aria-hidden="true" />
              )}
              {trailingElement}
              {isPassword && (
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: 4,
                    color: 'var(--dt-secondary)',
                    display: 'inline-flex',
                    alignItems: 'center',
                  }}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              )}
            </div>
          )}
        </div>

        {error ? (
          <div id={errorId} className="dt-field-error" role="alert">
            <AlertCircle size={13} aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : (
          required &&
          !readOnly && (
            <div id={errorId} className="dt-field-error dt-auto-error">
              <AlertCircle size={13} aria-hidden="true" />
              <span>{label ? `${label} is required.` : 'This field is required.'}</span>
            </div>
          )
        )}

        {helperText && !error && <p className="dt-field-helper">{helperText}</p>}
      </div>
    );
  }
);

DTInput.displayName = 'DTInput';
