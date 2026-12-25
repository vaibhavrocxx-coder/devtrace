import React, { useId } from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '../../lib/cn';
import '../Input/Input.css';
import './Textarea.css';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, helperText, error, required, disabled, id, rows = 4, className, ...rest }, ref) => {
    const generatedId = useId();
    const textareaId = id || generatedId;
    const errorId = `${textareaId}-error`;

    return (
      <div className={cn('dt-ui-field', className)}>
        {label && (
          <div className="dt-ui-field__label-row">
            <label htmlFor={textareaId}>
              {label}
              {required && (
                <span className="dt-ui-field__required" aria-hidden="true">
                  *
                </span>
              )}
            </label>
          </div>
        )}

        <div
          className={cn(
            'dt-ui-input-wrap dt-ui-textarea-wrap',
            Boolean(error) && 'dt-ui-input-wrap--error',
            disabled && 'dt-ui-input-wrap--disabled'
          )}
        >
          <textarea
            ref={ref}
            id={textareaId}
            rows={rows}
            required={required}
            disabled={disabled}
            aria-invalid={error ? 'true' : undefined}
            aria-errormessage={error ? errorId : undefined}
            className="dt-ui-input dt-ui-textarea"
            {...rest}
          />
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

Textarea.displayName = 'Textarea';
