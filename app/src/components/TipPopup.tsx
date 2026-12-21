import type { Tip } from '../data/tips';
import { term } from '../data/glossary';

export function TipPopup({ tip, onDone, onTerm, onDisable }: { tip: Tip; onDone: () => void; onTerm: (id: string) => void; onDisable: () => void }) {
  return (
    <div class="tip-pop" role="dialog">
      <div class="tip-title">{tip.title}</div>
      <p>{tip.body}</p>
      <div class="tip-terms">
        {tip.terms.map((id) => {
          const t = term(id);
          return t ? <button class="chip" onClick={() => onTerm(id)}>What's "{t.term}"?</button> : null;
        })}
      </div>
      <div class="tip-actions">
        <button class="btn ghost small" onClick={onDisable}>Turn off tips</button>
        <button class="btn primary small" onClick={onDone}>Got it</button>
      </div>
    </div>
  );
}
