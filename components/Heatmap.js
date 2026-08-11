import { theme } from '../lib/theme';

// GitHub-style activity heatmap. `counts` is a Map/object of 'YYYY-MM-DD' -> number.
// Pure SVG, no chart library.
export default function Heatmap({ counts = {}, weeks = 12 }) {
  const days = weeks * 7;
  const today = new Date();
  const cells = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    cells.push({ date: iso, count: counts[iso] || 0 });
  }
  // pad to full weeks starting Sunday
  const firstDow = new Date(cells[0].date).getDay();
  const padded = Array(firstDow).fill(null).concat(cells);
  const cols = Math.ceil(padded.length / 7);

  const max = Math.max(1, ...cells.map(c => c.count));
  const colorFor = (count) => {
    if (!count) return theme.color.borderSoft;
    const t = Math.min(1, count / max);
    const alpha = 0.25 + t * 0.75;
    return `rgba(61, 131, 97, ${alpha})`;
  };

  const size = 11, gap = 3;
  const width = cols * (size + gap);
  const height = 7 * (size + gap);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', maxWidth: width, height: 'auto' }}>
      {padded.map((cell, i) => {
        const col = Math.floor(i / 7);
        const row = i % 7;
        if (!cell) return null;
        return (
          <rect key={cell.date} x={col * (size + gap)} y={row * (size + gap)}
            width={size} height={size} rx={2.5} fill={colorFor(cell.count)}>
            <title>{`${cell.date}: ${cell.count}`}</title>
          </rect>
        );
      })}
    </svg>
  );
}
