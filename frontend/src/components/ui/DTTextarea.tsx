import React, { useCallback, useEffect, useId, useImperativeHandle, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';

export interface DTTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leadingIcon?: React.ReactNode;
  autoResize?: boolean;
  minHeight?: number;
  maxHeight?: number;
}

export const DTTextarea = React.forwardRef<HTMLTextAreaElement, DTTextareaProps>(
  (
    {
      label,
      helperText,
      error,
      leadingIcon,
      required,
      id,
      rows = 4,
      className = '',
      autoResize = true,
      minHeight = 110,
      maxHeight,
      style,
      onBlur,
      onInput,
      onChange,
      ...rest
    },
    forwardedRef
  ) => {
    const generatedId = useId();
    const textareaId = id || generatedId;
    const errorId = `${textareaId}-error`;
    const [ariaInvalid, setAriaInvalid] = useState<boolean | undefined>(
      error ? true : undefined
    );
    const internalRef = useRef<HTMLTextAreaElement | null>(null);

    useImperativeHandle(forwardedRef, () => internalRef.current as HTMLTextAreaElement);

    const adjustHeight = useCallback(() => {
      if (!autoResize) return;
      const el = internalRef.current;
      if (!el) return;
      el.style.height = 'auto';
      const scrollH = el.scrollHeight;
      const targetH = Math.max(scrollH, minHeight);
      if (maxHeight && targetH > maxHeight) {
        el.style.height = `${maxHeight}px`;
        el.style.overflowY = 'auto';
      } else {
        el.style.height = `${targetH}px`;
        el.style.overflowY = 'hidden';
      }
    }, [autoResize, minHeight, maxHeight]);

    useEffect(() => {
      adjustHeight();
    }, [adjustHeight, rest.value]);

    const handleBlur = (e: React.FocusEvent<HTMLTextAreaElement>) => {
      if (required) {
        setAriaInvalid(!e.currentTarget.checkValidity() ? true : undefined);
      }
      onBlur?.(e);
    };

    const handleInput = (e: React.InputEvent<HTMLTextAreaElement>) => {
      if (autoResize) {
        adjustHeight();
      }
      if (ariaInvalid && e.currentTarget.checkValidity()) {
        setAriaInvalid(undefined);
      }
      onInput?.(e);
    };

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      if (autoResize) {
        adjustHeight();
      }
      onChange?.(e);
    };

    return (
      <div className={`dt-field-group ${className}`}>
        {label && (
          <div className="dt-field-label">
            <label htmlFor={textareaId}>
              {label}
              {required && (
                <span className="dt-required-mark" aria-hidden="true">
                  *
                </span>
              )}
            </label>
          </div>
        )}

        <div
          className={`dt-input-wrapper ${error ? 'has-error' : ''}`}
          style={{ alignItems: 'flex-start', minHeight: minHeight }}
        >
          {leadingIcon && (
            <span
              className="dt-input-leading"
              style={{ paddingTop: 11 }}
              aria-hidden="true"
            >
              {leadingIcon}
            </span>
          )}
          <textarea
            ref={internalRef}
            id={textareaId}
            rows={rows}
            required={required}
            aria-invalid={error ? 'true' : ariaInvalid ? 'true' : undefined}
            aria-errormessage={error || ariaInvalid ? errorId : undefined}
            className="dt-native-textarea"
            style={{
              resize: 'vertical',
              lineHeight: 1.6,
              minHeight: `${minHeight}px`,
              ...style,
            }}
            onBlur={handleBlur}
            onInput={handleInput}
            onChange={handleChange}
            {...rest}
          />
        </div>

        {error ? (
          <div id={errorId} className="dt-field-error" role="alert">
            <AlertCircle size={13} aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : (
          required && (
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

DTTextarea.displayName = 'DTTextarea';
