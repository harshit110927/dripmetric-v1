import type { JourneyEdge, JourneyHealth, JourneyNode, JourneyView } from '@dripmetric/db';
import { formatMoney } from '@dripmetric/engine';

/**
 * The journey map, drawn as a circuit (M23, redrawn M27).
 *
 * Left to right: sources, the founder's own steps, Paid, and what happened after
 * paying. Stuck and gone hang under each step. Traces are orthogonal, joins are pads,
 * and the layout (column and row) comes from the engine, so every screen and every
 * message draws the same map.
 *
 * Colour is never the only signal (decisions, 2026-12-10): good is one colour with a
 * tick, bad is a range of three with a triangle and its severity number, and "too
 * few to tell" is grey, dashed, with a question mark. Every place is a link, and every
 * number has its sentence in a <title> for hover and for screen readers.
 *
 * What M27 changed, after looking at it as a stranger would: the pads were 136 wide
 * and labels were cut at 15 characters, so "Add your details" read "Add your detai…"
 * and a source read "news.ycombinat…". A map you have to decode is not a map. The
 * pads are wider, the label wraps onto a second line rather than being cut, money sits
 * on its own line in its own weight, and each column carries a quiet heading so the
 * left-to-right story (where they came from → the steps → paid → after) is readable
 * without the legend.
 */

const PAD_W = 176;
const PAD_H = 62;
const LEAF_W = PAD_W - 26;
const COL_W = PAD_W + 64;
const ROW_H = 86;
const MARGIN = 22;
const HEAD_H = 20;

interface Point {
  x: number;
  y: number;
}

export function healthClass(health: JourneyHealth, severity: number): string {
  if (health === 'bad') return `h-bad-${Math.min(3, Math.max(1, severity))}`;
  return health === 'good' ? 'h-good' : 'h-unknown';
}

export function healthMark(health: JourneyHealth, severity: number): string {
  if (health === 'bad') return `▲${severity}`;
  return health === 'good' ? '✓' : '?';
}

export function healthWords(health: JourneyHealth, severity: number): string {
  if (health === 'bad') return `needs attention, severity ${severity} of 3`;
  return health === 'good' ? 'fine' : 'too few to tell';
}

/**
 * The label over two lines rather than cut short.
 *
 * Break on the last space that fits; if one word is longer than the line (a domain,
 * usually) cut that word instead, because a 30-character word cannot be helped.
 */
function wrap(text: string, max: number): [string, string | null] {
  if (text.length <= max) return [text, null];
  const cut = text.lastIndexOf(' ', max);
  if (cut <= 0) {
    const rest = text.slice(max);
    return [text.slice(0, max), rest.length > max ? `${rest.slice(0, max - 1)}…` : rest];
  }
  const rest = text.slice(cut + 1);
  return [text.slice(0, cut), rest.length > max ? `${rest.slice(0, max - 1)}…` : rest];
}

/** The money on a place, in one short phrase: "$87.00" or "~$165.94". */
export function moneyPhrase(node: Pick<JourneyNode, 'money'>): string | null {
  if (node.money.length === 0) return null;
  return node.money
    .map((m) => `${m.basis === 'estimate' ? '~' : ''}${formatMoney(Number(m.minor), m.currency)}`)
    .join(' + ');
}

function pct(rate: number | null): string | null {
  return rate === null ? null : `${Math.round(rate * 100)}%`;
}

interface Layout {
  width: number;
  height: number;
  at: Map<string, Point & { w: number }>;
  spineY: number;
  heads: { x: number; text: string }[];
}

function layout(view: JourneyView): Layout {
  const nodes = view.nodes;
  const spine = nodes.filter((n) => n.kind === 'step' || n.kind === 'paid');
  const paidCol = Math.max(0, ...spine.map((n) => n.col));
  const sources = nodes.filter((n) => n.kind === 'source').sort((a, b) => a.row - b.row);
  const after = nodes
    .filter((n) => n.kind === 'outcome' && n.col > paidCol)
    .sort((a, b) => a.row - b.row);
  const tallest = Math.max(sources.length, after.length, 1);
  const spineY = MARGIN + HEAD_H + ((tallest - 1) / 2) * ROW_H + PAD_H / 2;
  const x = (col: number) => MARGIN + col * COL_W;

  const at = new Map<string, Point & { w: number }>();
  sources.forEach((n, i) => {
    at.set(n.key, { x: x(0), y: spineY + (i - (sources.length - 1) / 2) * ROW_H, w: PAD_W });
  });
  for (const n of spine) at.set(n.key, { x: x(n.col), y: spineY, w: PAD_W });
  for (const n of nodes.filter((n) => n.kind === 'outcome' && n.col <= paidCol)) {
    at.set(n.key, { x: x(n.col), y: spineY + n.row * ROW_H, w: LEAF_W });
  }
  after.forEach((n, i) => {
    at.set(n.key, {
      x: x(paidCol + 1),
      y: spineY + (i - (after.length - 1) / 2) * ROW_H,
      w: PAD_W,
    });
  });

  let bottom = 0;
  let right = 0;
  for (const p of at.values()) {
    bottom = Math.max(bottom, p.y + PAD_H / 2);
    right = Math.max(right, p.x + p.w);
  }

  // Quiet column headings, so the left-to-right story needs no caption.
  const heads: { x: number; text: string }[] = [];
  if (sources.length > 0) heads.push({ x: x(0), text: 'Where they came from' });
  const firstStep = spine.find((n) => n.kind === 'step');
  if (firstStep) heads.push({ x: x(firstStep.col), text: 'Your steps' });
  if (after.length > 0) heads.push({ x: x(paidCol + 1), text: 'After paying' });

  return { width: right + MARGIN, height: bottom + MARGIN, at, spineY, heads };
}

/** The orthogonal path of one branch, and where its label sits. */
function trace(edge: JourneyEdge, l: Layout): { d: string; label: Point; vias: Point[] } | null {
  const from = l.at.get(edge.from);
  const to = l.at.get(edge.to);
  if (!from || !to) return null;
  const right = from.x + from.w;
  const top = to.y - PAD_H / 2;
  switch (edge.kind) {
    case 'next': {
      const d = `M${right},${from.y} H${to.x}`;
      return { d, label: { x: (right + to.x) / 2, y: from.y - 9 }, vias: [] };
    }
    case 'stuck': {
      const cx = from.x + 40;
      const d = `M${cx},${from.y + PAD_H / 2} V${top}`;
      return { d, label: { x: cx + 6, y: (from.y + PAD_H / 2 + top) / 2 + 4 }, vias: [] };
    }
    case 'left': {
      // Down the right of the stuck pad, then in to this one's right edge.
      const cx = from.x + from.w - 16;
      const d = `M${cx},${from.y + PAD_H / 2} V${to.y} H${to.x + to.w}`;
      return { d, label: { x: cx + 6, y: to.y - 10 }, vias: [{ x: cx, y: to.y }] };
    }
    case 'source':
    case 'outcome': {
      const bus = right + (COL_W - PAD_W) / 2;
      const d = `M${right},${from.y} H${bus} V${to.y} H${to.x}`;
      const label =
        edge.kind === 'source' ? { x: right + 5, y: from.y - 7 } : { x: bus + 6, y: to.y - 7 };
      return {
        d,
        label,
        vias: [
          { x: bus, y: from.y },
          { x: bus, y: to.y },
        ],
      };
    }
  }
}

function edgeText(edge: JourneyEdge): string | null {
  switch (edge.kind) {
    case 'next':
      return pct(edge.rate);
    case 'source':
      return edge.people > 0 ? String(edge.people) : null;
    default:
      return null;
  }
}

/** The count line under a pad's label: people first, in their own words. */
function nodeLine(node: JourneyNode): string {
  switch (node.kind) {
    case 'source':
      return node.counts.visitors > 0
        ? `${node.counts.reached} of ${node.people} signed up`
        : `${node.counts.reached} people`;
    case 'step':
    case 'paid':
      return `${node.counts.reached} reached`;
    default:
      return `${node.people} ${node.people === 1 ? 'person' : 'people'}`;
  }
}

export function JourneyMap({
  view,
  selected,
  hrefFor,
}: {
  view: JourneyView;
  selected: string | null;
  hrefFor: (key: string) => string;
}) {
  const l = layout(view);
  const byKey = new Map(view.nodes.map((n) => [n.key, n]));
  const steps = view.nodes.filter((n) => n.kind === 'step').length;
  const bad = view.nodes.filter((n) => n.health === 'bad').length;

  return (
    <svg
      className="journey-map"
      viewBox={`0 0 ${l.width} ${l.height}`}
      width={l.width}
      height={l.height}
      role="img"
      aria-labelledby="journey-map-title"
    >
      <title id="journey-map-title">
        {`Journey map: ${steps} steps, then Paid. ${bad} ${bad === 1 ? 'place needs' : 'places need'} attention.`}
      </title>

      <g className="heads" aria-hidden="true">
        {l.heads.map((head) => (
          <text key={head.text} x={head.x} y={MARGIN} className="col-head">
            {head.text}
          </text>
        ))}
      </g>

      <g className="traces">
        {view.edges.map((edge) => {
          const t = trace(edge, l);
          if (!t) return null;
          const text = edgeText(edge);
          const cls = healthClass(edge.health, edge.severity);
          const empty = edge.kind !== 'next' && edge.kind !== 'source' && edge.people === 0;
          return (
            <g
              key={`${edge.from}>${edge.to}`}
              className={`trace ${cls}${empty ? ' trace-empty' : ''}`}
            >
              <title>{`${byKey.get(edge.from)?.label ?? edge.from} → ${byKey.get(edge.to)?.label ?? edge.to}: ${edge.reason}`}</title>
              <path d={t.d} />
              {t.vias.map((v, i) => (
                <circle key={i} className="via" cx={v.x} cy={v.y} r={3.5} />
              ))}
              {text !== null && (
                <text x={t.label.x} y={t.label.y} className="trace-label">
                  {edge.health === 'bad'
                    ? `${text} ${healthMark(edge.health, edge.severity)}`
                    : text}
                </text>
              )}
            </g>
          );
        })}
      </g>

      <g className="pads">
        {view.nodes.map((node) => {
          const p = l.at.get(node.key);
          if (!p) return null;
          const cls = healthClass(node.health, node.severity);
          const isSelected = node.key === selected;
          const chars = Math.floor((p.w - 34) / 6.6);
          const [line1, line2] = wrap(node.label, chars);
          const money = node.kind === 'source' || node.kind === 'step' ? null : moneyPhrase(node);
          const label = `${node.label}: ${nodeLine(node)}. ${healthWords(node.health, node.severity)}. ${node.reason}`;
          // With a second label line the counts drop; without it they sit higher.
          const countY = line2 === null ? p.y + 10 : p.y + 20;
          return (
            <a key={node.key} href={hrefFor(node.key)} aria-label={label}>
              <g
                className={`pad ${cls} pad-${node.kind}${node.optional ? ' pad-optional' : ''}${isSelected ? ' pad-selected' : ''}${node.kind === 'outcome' && node.people === 0 ? ' pad-empty' : ''}`}
              >
                <title>{label}</title>
                <rect
                  className="tint"
                  x={p.x}
                  y={p.y - PAD_H / 2}
                  width={p.w}
                  height={PAD_H}
                  rx={8}
                />
                <rect
                  className="shell"
                  x={p.x}
                  y={p.y - PAD_H / 2}
                  width={p.w}
                  height={PAD_H}
                  rx={8}
                />
                <text x={p.x + 11} y={p.y - (line2 === null ? 5 : 13)} className="pad-label">
                  {line1}
                </text>
                {line2 !== null && (
                  <text x={p.x + 11} y={p.y - 1} className="pad-label">
                    {line2}
                  </text>
                )}
                <text x={p.x + 11} y={countY} className="pad-number">
                  {nodeLine(node)}
                </text>
                {money !== null && (
                  <text x={p.x + p.w - 10} y={countY} className="pad-money" textAnchor="end">
                    {money}
                  </text>
                )}
                <text
                  x={p.x + p.w - 9}
                  y={p.y - PAD_H / 2 + 15}
                  className="pad-mark"
                  textAnchor="end"
                >
                  {healthMark(node.health, node.severity)}
                </text>
              </g>
            </a>
          );
        })}
      </g>
    </svg>
  );
}
