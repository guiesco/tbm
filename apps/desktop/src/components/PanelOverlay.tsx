import type { ReactNode } from 'react';

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export function PanelOverlay({ title, onClose, children }: Props) {
  return (
    <div className="panel-overlay">
      <div className="panel-header">
        <span>{title}</span>
        <button type="button" className="panel-close" onClick={onClose}>
          ✕
        </button>
      </div>
      <div className="panel-body">{children}</div>
    </div>
  );
}
