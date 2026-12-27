import type { JourneyEdge, JourneyHealth, JourneyNode, JourneyView } from '@dripmetric/db';
import { formatMoney } from '@dripmetric/engine';

/**
 * The journey map, drawn as a circuit (M23), in the landing page's own hand (M28).
 *
 * The site draws the sample map as a board: one warm-grey trace left to right that
 * narrows as people drop, a coloured pad at each step, the step's name above it and
 * its number above that, and a short exit under each ending in a hollow via
 * (`apps/site/src/components/home/journey-sample.tsx`). A founder who clicked through
 * from that page used to meet a different drawing here — boxes with coloured borders
 * on a white card — so the two no longer looked like one product. This is the same
 * board, with everything the real map has to carry: the sources on the left, the
 * founder's own steps, Paid, what happens after paying, and the two exits under every
 * step.
 *
 * Only the pads carry colour, as on the site: sage for a place that is fine, clay for
 * one that is worse than usual. Traces are warm grey and decorative — the numbers
 * carry the meaning — and their width is how many people pass. Colour is never the
 * only signal (decisions, 2026-12-10): every pad also has its mark, ✓, ▲1 to ▲3 for
 * how much worse, or ? for too few to tell, and every number has its sentence in a
 * <title> for hover and for screen readers.
 */

/* The vertical rhythm, in the order the eye meets it: name, number, then the pad the
   trace runs through. Same idea as the site's board (label 16 · count 30 · pad). */
const NAME_UP = 42;
const NUM_UP = 20;
const PAD_R = 7;
/** The exit under a step: stub down to a hollow via, then its words. */
const EXIT_DROP = 26;
const EXIT_ROW = 52;
const COL_W = 168;
const SIDE_ROW = 54;
/** How much room a source or after-paid place's words take, right of its pad. */
const WORDS_W = 124;
const MARGIN_X = 26;
const MARGIN_TOP = 58;
const MARGIN_BOTTOM = 26;
/** Half the width a spine column's words may use, for centring and for the canvas. */
const HALF = COL_W / 2 - 8;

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

function short(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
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

interface Placed extends Point {
  /** 'spine' is drawn with its words above the pad; the rest beside or below it. */
  shape: 'spine' | 'exit' | 'side';
}

interface Layout {
  width: number;
  height: number;
  at: Map<string, Placed>;
  spineY: number;
  most: number;
}

/**
 * Where every place sits.
 *
 * The engine gives each node a column and a row, so this only turns those into
 * pixels: the spine down the middle of the canvas, sources stacked to its left, what
 * happens after paying stacked to its right, and each step's exits hanging under it.
 */
function layout(view: JourneyView): Layout {
  const nodes = view.nodes;
  const spine = nodes.filter((n) => n.kind === 'step' || n.kind === 'paid');
  const paidCol = Math.max(0, ...spine.map((n) => n.col));
  const sources = nodes.filter((n) => n.kind === 'source').sort((a, b) => a.row - b.row);
  const after = nodes
    .filter((n) => n.kind === 'outcome' && n.col > paidCol)
    .sort((a, b) => a.row - b.row);
  const exits = nodes.filter((n) => n.kind === 'outcome' && n.col <= paidCol);

  const sideRows = Math.max(sources.length, after.length, 1);
  const spineY = MARGIN_TOP + ((sideRows - 1) / 2) * SIDE_ROW;
  const x = (col: number) => MARGIN_X + col * COL_W;

  const at = new Map<string, Placed>();
  sources.forEach((n, i) => {
    at.set(n.key, {
      x: x(0),
      y: spineY + (i - (sources.length - 1) / 2) * SIDE_ROW,
      shape: 'side',
    });
  });
  for (const n of spine) at.set(n.key, { x: x(n.col), y: spineY, shape: 'spine' });
  for (const n of exits) {
    at.set(n.key, { x: x(n.col), y: spineY + EXIT_DROP + (n.row - 1) * EXIT_ROW, shape: 'exit' });
  }
  after.forEach((n, i) => {
    at.set(n.key, {
      x: x(paidCol + 1),
      y: spineY + (i - (after.length - 1) / 2) * SIDE_ROW,
      shape: 'side',
    });
  });

  let bottom = spineY;
  let right = 0;
  for (const p of at.values()) {
    bottom = Math.max(bottom, p.y + (p.shape === 'exit' ? 30 : 16));
    right = Math.max(right, p.x + (p.shape === 'side' ? WORDS_W + 34 : HALF));
  }
  const most = Math.max(1, ...view.edges.filter((e) => e.kind === 'next').map((e) => e.people));
  return { width: right + MARGIN_X, height: bottom + MARGIN_BOTTOM, at, spineY, most };
}

/**
 * How thick a trace is: wide where many people pass, thin where few do — the same
 * curve the site's board uses, so the two maps narrow at the same rate.
 */
function traceWidth(people: number, most: number): number {
  return Number((1.6 + 5.4 * (people / most) ** 0.4).toFixed(1));
}

/** The path of one branch, and where its label sits. */
function trace(edge: JourneyEdge, l: Layout): { d: string; label: Point; vias: Point[] } | null {
  const from = l.at.get(edge.from);
  const to = l.at.get(edge.to);
  if (!from || !to) return null;
  switch (edge.kind) {
    case 'next': {
      const d = `M${from.x},${from.y} H${to.x}`;
      return { d, label: { x: (from.x + to.x) / 2, y: from.y - 9 }, vias: [] };
    }
    case 'stuck':
    case 'left': {
      // Straight down the column to the via, as the site's exits hang under a step.
      const d = `M${from.x},${from.y} V${to.y}`;
      return { d, label: { x: to.x, y: to.y }, vias: [] };
    }
    case 'source': {
      // The stub starts clear of the source's own words, not under them.
      const bus = from.x + COL_W - 30;
      const d = `M${from.x + WORDS_W},${from.y} H${bus} V${to.y} H${to.x}`;
      return { d, label: { x: from.x + WORDS_W, y: from.y - 7 }, vias: [{ x: bus, y: from.y }] };
    }
    case 'outcome': {
      const bus = from.x + 36;
      const d = `M${from.x},${from.y} H${bus} V${to.y} H${to.x}`;
      return { d, label: { x: bus + 6, y: to.y - 7 }, vias: [{ x: bus, y: to.y }] };
    }
  }
}

function edgeText(edge: JourneyEdge): string | null {
  switch (edge.kind) {
    case 'next':
      return pct(edge.rate);
    default:
      // A source's number is on the source itself, and an exit's on the exit: a
      // second copy on the trace is the kind of noise the board does without.
      return null;
  }
}

/** The one line of numbers under a place's name. */
function nodeLine(node: JourneyNode): string {
  const money = moneyPhrase(node);
  switch (node.kind) {
    case 'source':
      return node.counts.visitors > 0
        ? `${node.counts.reached} of ${node.people}`
        : `${node.counts.reached}`;
    case 'step':
    case 'paid':
      return `${node.counts.reached}`;
    default:
      return money === null ? `${node.people}` : `${node.people} · ${money}`;
  }
}

/** What the place is, said once, for the link, the tooltip and a screen reader. */
function nodeWords(node: JourneyNode): string {
  const money = moneyPhrase(node);
  const reached =
    node.kind === 'step' || node.kind === 'paid'
      ? `${node.counts.reached} reached`
      : `${node.people} people${money === null ? '' : `, ${money}`}`;
  return `${node.label}: ${reached}. ${healthWords(node.health, node.severity)}. ${node.reason}`;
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

      <g className="traces">
        {view.edges.map((edge) => {
          const t = trace(edge, l);
          if (!t) return null;
          const text = edgeText(edge);
          const empty = edge.kind !== 'next' && edge.kind !== 'source' && edge.people === 0;
          const width = edge.kind === 'next' ? traceWidth(edge.people, l.most) : undefined;
          return (
            <g
              key={`${edge.from}>${edge.to}`}
              className={`trace trace-${edge.kind}${empty ? ' trace-empty' : ''}`}
            >
              <title>{`${byKey.get(edge.from)?.label ?? edge.from} → ${byKey.get(edge.to)?.label ?? edge.to}: ${edge.reason}`}</title>
              <path d={t.d} strokeWidth={width} />
              {t.vias.map((v, i) => (
                <circle key={i} className="via" cx={v.x} cy={v.y} r={3.2} />
              ))}
              {text !== null && (
                <text
                  x={t.label.x}
                  y={t.label.y}
                  className="trace-label"
                  textAnchor={edge.kind === 'next' ? 'middle' : 'start'}
                >
                  {text}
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
          const words = nodeWords(node);
          const classes = [
            'pad',
            cls,
            `pad-${node.kind}`,
            `pad-at-${p.shape}`,
            node.optional ? 'pad-optional' : '',
            node.key === selected ? 'pad-selected' : '',
            node.kind === 'outcome' && node.people === 0 ? 'pad-empty' : '',
          ]
            .filter(Boolean)
            .join(' ');

          // A spine place wears its words above the pad, as the site's board does.
          // An exit hangs under its step, and a source or an after-paid place stands
          // beside its own pad, where there is room for a longer name.
          const name = short(node.label, p.shape === 'spine' ? 17 : p.shape === 'side' ? 16 : 13);
          const numbers = short(nodeLine(node), 20);
          const mark = healthMark(node.health, node.severity);

          return (
            <a key={node.key} href={hrefFor(node.key)} aria-label={words}>
              <g className={classes}>
                <title>{words}</title>
                {p.shape === 'spine' && (
                  <>
                    <rect
                      className="pad-hit"
                      x={p.x - HALF}
                      y={p.y - NAME_UP - 12}
                      width={HALF * 2}
                      height={NAME_UP + 12 + PAD_R + 6}
                      rx={8}
                    />
                    <text x={p.x} y={p.y - NAME_UP} className="pad-name" textAnchor="middle">
                      {name} <tspan className="pad-mark">{mark}</tspan>
                    </text>
                    <text x={p.x} y={p.y - NUM_UP} className="pad-number" textAnchor="middle">
                      {numbers}
                    </text>
                    <circle className="pad-ring" cx={p.x} cy={p.y} r={PAD_R + 4} />
                    <circle className="pad-dot" cx={p.x} cy={p.y} r={PAD_R} />
                    <circle className="pad-eye" cx={p.x} cy={p.y} r={2.1} />
                  </>
                )}
                {p.shape === 'exit' && (
                  <>
                    <rect
                      className="pad-hit"
                      x={p.x - HALF}
                      y={p.y - 9}
                      width={HALF * 2}
                      height={38}
                      rx={8}
                    />
                    <circle className="pad-via" cx={p.x} cy={p.y} r={4} />
                    <text x={p.x} y={p.y + 18} className="pad-exit-name" textAnchor="middle">
                      {name} <tspan className="pad-mark">{mark}</tspan>
                    </text>
                    <text x={p.x} y={p.y + 30} className="pad-exit-number" textAnchor="middle">
                      {numbers}
                    </text>
                  </>
                )}
                {p.shape === 'side' && (
                  <>
                    <rect
                      className="pad-hit"
                      x={p.x - 10}
                      y={p.y - 19}
                      width={WORDS_W + 22}
                      height={38}
                      rx={8}
                    />
                    <circle className="pad-dot" cx={p.x} cy={p.y} r={5} />
                    <circle className="pad-eye" cx={p.x} cy={p.y} r={1.7} />
                    <text x={p.x + 12} y={p.y - 2} className="pad-side-name">
                      {name} <tspan className="pad-mark">{mark}</tspan>
                    </text>
                    <text x={p.x + 12} y={p.y + 12} className="pad-side-number">
                      {numbers}
                    </text>
                  </>
                )}
              </g>
            </a>
          );
        })}
      </g>
    </svg>
  );
}
