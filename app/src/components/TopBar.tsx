import { Peach } from './Icon';
import type { ComponentChildren } from 'preact';
import { useProfile } from '../store';

export function TopBar({ title, zh, onBack, right }: { title: string; zh?: string; onBack?: () => void; right?: ComponentChildren }) {
  const p = useProfile();
  return (
    <div class="topbar">
      {onBack ? <button class="btn ghost back" onClick={onBack}>‹ Back</button> : <span />}
      <div class="topbar-title">
        {zh && <span class="zh">{zh}</span>} {title}
      </div>
      <div class="topbar-right">
        {right}
        <span class="peaches" title="Peaches"><Peach /> {p.peaches}</span>
      </div>
    </div>
  );
}
