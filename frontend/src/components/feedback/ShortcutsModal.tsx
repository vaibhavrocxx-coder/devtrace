import React from 'react';
import { Keyboard } from 'lucide-react';
import { DTModal } from '../ui/DTModal';
import { DTButton } from '../ui/DTButton';

export interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  { keys: ['⌘ / Ctrl', 'K'], description: 'Focus global search bar' },
  { keys: ['?'], description: 'Open keyboard shortcuts guide' },
  { keys: ['N'], description: 'Create new Issue (on Issues page)' },
  { keys: ['P'], description: 'Create new Project (on Projects page)' },
  { keys: ['Esc'], description: 'Close active modal, dropdown, or blur search' },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ open, onClose }) => {
  return (
    <DTModal
      open={open}
      onClose={onClose}
      title="Keyboard Shortcuts"
      subtitle="Navigate and act faster across DevTrace without leaving the keyboard."
      icon={<Keyboard size={18} />}
      maxWidth="460px"
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
          <DTButton variant="outline" size="sm" onClick={onClose}>
            Done
          </DTButton>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {SHORTCUTS.map((item, idx) => (
          <div
            key={idx}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              padding: '10px 12px',
              borderRadius: 'var(--dt-radius-md)',
              background: 'var(--dt-bg-subtle)',
              border: '1px solid var(--dt-border-subtle)',
            }}
          >
            <span style={{ fontSize: 13, color: 'var(--dt-light)' }}>
              {item.description}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
              {item.keys.map((k) => (
                <kbd key={k} className="dt-kbd">
                  {k}
                </kbd>
              ))}
            </div>
          </div>
        ))}
      </div>
    </DTModal>
  );
};
