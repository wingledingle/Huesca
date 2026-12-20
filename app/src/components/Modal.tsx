import type { ComponentChildren } from 'preact';

export function Modal({ children, onClose, wide }: { children: ComponentChildren; onClose?: () => void; wide?: boolean }) {
  return (
    <div class="modal-bg" onClick={(e) => e.target === e.currentTarget && onClose?.()}>
      <div class={`modal scroll${wide ? ' wide' : ''}`}>
        {onClose && <button class="modal-x" onClick={onClose} aria-label="Close">✕</button>}
        {children}
      </div>
    </div>
  );
}
