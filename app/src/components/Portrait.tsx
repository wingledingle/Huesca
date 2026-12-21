import { character } from '../data/characters';

export function Portrait({ id, size = 48, active, dim }: { id: string; size?: number; active?: boolean; dim?: boolean }) {
  const c = character(id);
  const light = isLight(c.color);
  if (c.img) {
    return (
      <div
        class={`portrait has-img${active ? ' is-active' : ''}${dim ? ' is-dim' : ''}`}
        style={{ width: `${size}px`, height: `${size}px`, borderColor: c.ring }}
        title={c.name}
      >
        <img src={`art/chars/${c.img}.webp`} alt={c.name} draggable={false} />
      </div>
    );
  }
  return (
    <div
      class={`portrait${active ? ' is-active' : ''}${dim ? ' is-dim' : ''}`}
      style={{
        width: `${size}px`, height: `${size}px`, fontSize: `${size * 0.52}px`,
        background: `radial-gradient(circle at 35% 30%, ${shade(c.color, 30)}, ${c.color} 60%, ${shade(c.color, -35)})`,
        borderColor: c.ring, color: light ? '#2b1a10' : '#fff8e7',
      }}
      title={c.name}
    >
      <span>{c.zh}</span>
    </div>
  );
}

function isLight(hex: string) {
  const [r, g, b] = rgb(hex);
  return r * 0.299 + g * 0.587 + b * 0.114 > 170;
}
function rgb(hex: string) {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
export function shade(hex: string, pct: number) {
  const [r, g, b] = rgb(hex);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + (pct / 100) * (pct > 0 ? 255 - v : v))));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
