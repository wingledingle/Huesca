import type { TipOut } from '../data/tips';
import { term } from '../data/glossary';

/** A small coaching note. It never blocks play: tap × or just keep playing. */
export function TipPopup({ tip, onDone, onTerm, onDisable }: { tip: TipOut; onDone: () => void; onTerm: (id: string) => void; onDisable: () => void }) {
  const terms = tip.terms.map((id) => [id, term(id)] as const).filter(([, t]) => t);
  return (
    <div class="tip-pop" role="status">
      <button class="tip-x" onClick={onDone} aria-label="Close">×</button>
      <div class="tip-title">{tip.title}</div>
      <p>{tip.body}</p>
      <div class="tip-foot">
        {terms.map(([id, t]) => <button class="tip-term" onClick={() => onTerm(id)}>{t!.term}?</button>)}
        <button class="tip-off" onClick={onDisable}>Turn tips off</button>
      </div>
    </div>
  );
}
