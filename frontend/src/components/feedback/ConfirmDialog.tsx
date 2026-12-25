import React, { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { DTModal } from '../ui/DTModal';
import { DTButton } from '../ui/DTButton';
import { DTInput } from '../ui/DTInput';

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  requireConfirmText?: string;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm Delete',
  cancelLabel = 'Cancel',
  loading = false,
  requireConfirmText,
}) => {
  const [delayReady, setDelayReady] = useState(false);
  const [typedText, setTypedText] = useState('');

  useEffect(() => {
    if (!open) {
      setDelayReady(false);
      setTypedText('');
      return;
    }
    const timer = setTimeout(() => {
      setDelayReady(true);
    }, 600);
    return () => clearTimeout(timer);
  }, [open]);

  const textMatches = requireConfirmText
    ? typedText.trim().toLowerCase() === requireConfirmText.trim().toLowerCase()
    : true;

  const canConfirm = delayReady && textMatches && !loading;

  return (
    <DTModal
      open={open}
      onClose={onClose}
      title={title}
      subtitle="Destructive action confirmation"
      icon={<AlertTriangle size={19} style={{ color: 'var(--dt-red-text)' }} />}
      maxWidth="440px"
      footer={
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 8,
            width: '100%',
          }}
        >
          <DTButton variant="outline" size="sm" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </DTButton>
          <DTButton
            variant="danger"
            size="sm"
            onClick={onConfirm}
            loading={loading}
            disabled={!canConfirm}
          >
            {confirmLabel}
          </DTButton>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <p style={{ margin: 0, color: 'var(--dt-light)', fontSize: 13.5, lineHeight: 1.55 }}>
          {description}
        </p>

        {requireConfirmText && (
          <DTInput
            label={`Type "${requireConfirmText}" to confirm`}
            placeholder={requireConfirmText}
            value={typedText}
            onChange={(e) => setTypedText(e.target.value)}
            autoComplete="off"
          />
        )}
      </div>
    </DTModal>
  );
};
