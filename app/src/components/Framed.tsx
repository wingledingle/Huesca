import { Portrait } from './Portrait';

/** Portrait set inside the painted round frame (art/ui/portrait.webp). `h` is the frame height in px. */
export function Framed({ id, h = 64, active, dim }: { id: string; h?: number; active?: boolean; dim?: boolean }) {
  const d = h * 0.82;
  return (
    <div class={`framed${active ? ' active' : ''}${dim ? ' dim' : ''}`} style={{ width: `${(h * 491) / 300}px`, height: `${h}px` }}>
      <img class="framed-img" src="art/ui/portrait.webp" alt="" draggable={false} />
      <div class="framed-in" style={{ left: `${h * 1.637 * 0.275}px`, top: `${h * 0.135}px` }}>
        <Portrait id={id} size={d * 0.98} />
      </div>
    </div>
  );
}
