import { LEVEL_DESC, LEVEL_NAME } from '../bohr';
import { updateProfile, useProfile } from '../store';

/** Training progress for Bohr mode: current aid level and the trend over recent matches. */
export function BohrPanel() {
  const p = useProfile();
  const b = p.bohr;
  const ss = b.sessions.slice(-12);
  const recent = b.recent.slice(-30);
  const acc = recent.length ? Math.round((100 * recent.filter((g) => g === 2).length) / recent.length) : null;
  const last = ss[ss.length - 1];
  const fmt = (ms: number) => (ms ? (ms / 1000).toFixed(1) + 's' : '—');
  return (
    <div class="panel bohr-panel">
      <h3>Bohr training</h3>
      <div class="bohr-level">
        {LEVEL_NAME.map((n, i) => (
          <span class={`lv${i === b.level ? ' on' : ''}${i < b.level ? ' done' : ''}`}>{i + 1}. {n}</span>
        ))}
      </div>
      <p class="dim small">{LEVEL_DESC[b.level]} {b.level < 2 ? 'When most of your last 30 moves match the strongest play, the next layer of help fades.' : 'If things get harder, help comes back on its own.'}</p>
      <div class="bohr-stats">
        <div><b>{acc === null ? '—' : acc + '%'}</b><small>moves matching the strongest play (last 30)</small></div>
        <div><b>{last ? fmt(last.rt) : '—'}</b><small>avg discard time (last match)</small></div>
        <div><b>{last ? fmt(last.claimRt) : '—'}</b><small>avg call time (last match)</small></div>
        <div><b>{last ? last.dealIns : '—'}</b><small>deal-ins (last match)</small></div>
      </div>
      {ss.length > 1 && (
        <div class="bohr-trend" title="Best-play rate per match, oldest to newest">
          {ss.map((s) => (
            <div class="bar" style={{ height: `${Math.max(6, s.acc * 100)}%` }} title={`${Math.round(s.acc * 100)}% · ${fmt(s.rt)}`} />
          ))}
        </div>
      )}
      {ss.length === 0 && <p class="dim small">Play a match with Bohr mode on to see your progress.</p>}
      {b.level > 0 && (
        <button class="btn ghost small" onClick={() => updateProfile((x) => ({ bohr: { ...x.bohr, level: 0, recent: [] } }))}>Bring all help back</button>
      )}
    </div>
  );
}
