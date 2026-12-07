export type ApiDocFlowTone = "success" | "error" | "warning" | "neutral";

/** Optional arrangement chosen by the author; "auto" (the default, omitted when stored) lets the renderer decide. */
export const FLOW_LAYOUTS = ["auto", "rail", "columns", "tree"] as const;
export type ApiDocFlowLayoutChoice = (typeof FLOW_LAYOUTS)[number];
/** Optional node shape: a process step (default, omitted when stored), a question, or where the flow starts or ends. */
export const FLOW_NODE_KINDS = ["step", "decision", "start", "end"] as const;
export type ApiDocFlowNodeKind = (typeof FLOW_NODE_KINDS)[number];

export const MAX_FLOW_NODES = 24;
export const MAX_FLOW_EDGES = 48;

export interface ApiDocFlowOutcome {
  label: string;
  tone: ApiDocFlowTone;
}

export interface ApiDocFlowNode {
  id: string;
  label: string;
  description: string;
  /** Material icon ligature shown in the tile; empty when the source gives none. */
  icon: string;
  /** One-line detail under the label, clipped by the renderer. */
  caption: string;
  /** What the step returns when it fails or succeeds, shown as a dot-marked chip. */
  outcome: ApiDocFlowOutcome | null;
  /** Shape of the tile; absent means "step". */
  kind?: ApiDocFlowNodeKind;
}

export interface ApiDocFlowEdge {
  from: string;
  to: string;
  label: string;
}

export interface ApiDocFlowBlock {
  type: "flow";
  title: string;
  description: string;
  nodes: ApiDocFlowNode[];
  edges: ApiDocFlowEdge[];
  animated: boolean;
  /** Absent means "auto". */
  layout?: ApiDocFlowLayoutChoice;
}

/** Grid placement of one tile. Rows and columns are zero-based; span is the number of grid rows the tile covers. */
export interface ApiDocFlowCell {
  id: string;
  column: number;
  row: number;
  span: number;
}

export interface ApiDocFlowLayout {
  /**
   * rail: steps in reading order wrapped into rows; layered: branches side by side by their depth from the sources;
   * tree: the main path runs down the first column and other branches leave it sideways.
   */
  kind: "rail" | "layered" | "tree";
  columns: number;
  rows: number;
  cells: ApiDocFlowCell[];
  /** Tree only, per edge: -1 a direct link between neighbours, -2 around the row below, 0+ the outer lane it runs in. */
  detours?: number[];
  /** Narrow column only: the bypass lane of every edge (-1 between neighbours), each pill's place in the gap above its target, the lane count and the longest stack. */
  edgeLanes?: number[];
  edgeStacks?: number[];
  lanes?: number;
  stacked?: number;
}

export interface ApiDocFlowBox {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Optional rendered anchor inside the tile, measured in the same stage coordinates. */
  anchor?: { x: number; y: number; w: number; h: number };
}

export interface ApiDocFlowConnector {
  d: string;
  mid: { x: number; y: number };
  /** Straight horizontal link inside one row; its label sits above the line. */
  horizontal: boolean;
  length: number;
  /** end: a bypass link whose pill is aligned to its lane in the gap above the target. */
  align?: "end";
  /** The lower of two opposite links between the same neighbours carries its label under the line. */
  below?: boolean;
}

const TONES: ApiDocFlowTone[] = ["success", "error", "warning", "neutral"];

const boundedText = (value: unknown, max: number): string =>
  typeof value === "string" && value.length <= max ? value.trim() : "";

const iconName = (value: unknown): string =>
  typeof value === "string" && /^[a-z][a-z0-9_]{0,39}$/.test(value)
    ? value
    : "";

function outcome(value: unknown): ApiDocFlowOutcome | null {
  if (!value || typeof value !== "object") return null;
  const label = boundedText((value as { label?: unknown }).label, 80);
  const tone = (value as { tone?: unknown }).tone;
  if (!label) return null;
  return {
    label,
    tone: TONES.includes(tone as ApiDocFlowTone)
      ? (tone as ApiDocFlowTone)
      : "neutral",
  };
}

export function normalizeDocFlow(value: unknown): ApiDocFlowBlock | null {
  if (!value || typeof value !== "object") return null;
  const block = value as Record<string, any>;
  const title = boundedText(block.title, 160);
  const description = boundedText(block.description, 2000);
  if (!title) return null;
  if (
    block.type !== "flow" ||
    !Array.isArray(block.nodes) ||
    block.nodes.length < 2 ||
    block.nodes.length > MAX_FLOW_NODES ||
    !Array.isArray(block.edges) ||
    block.edges.length > MAX_FLOW_EDGES
  )
    return null;
  const nodes: ApiDocFlowNode[] = block.nodes.map((node) => ({
    id: boundedText(node?.id, 60),
    label: boundedText(node?.label, 160),
    description: boundedText(node?.description, 500),
    icon: iconName(node?.icon),
    caption: boundedText(node?.caption, 90),
    outcome: outcome(node?.outcome),
    ...(FLOW_NODE_KINDS.includes(node?.kind) && node.kind !== "step"
      ? { kind: node.kind }
      : {}),
  }));
  const ids = new Set(nodes.map((node) => node.id));
  if (
    ids.size !== nodes.length ||
    nodes.some((node) => !node.id || !node.label)
  )
    return null;
  const edges: ApiDocFlowEdge[] = block.edges.flatMap((edge) =>
    edge && ids.has(edge.from) && ids.has(edge.to) && edge.from !== edge.to
      ? [
          {
            from: edge.from,
            to: edge.to,
            label: boundedText(edge.label, 240),
          },
        ]
      : [],
  );
  return {
    type: "flow",
    title,
    description,
    nodes,
    edges,
    animated: block.animated === true,
    ...(FLOW_LAYOUTS.includes(block.layout) && block.layout !== "auto"
      ? { layout: block.layout }
      : {}),
  };
}

/** Longest-path ranks for a DAG; retry cycles use authored reading order instead of inflating ranks. */
function depths(block: ApiDocFlowBlock): Map<string, number> | null {
  const depth = new Map(block.nodes.map((node) => [node.id, 0]));
  const incoming = new Map(block.nodes.map((node) => [node.id, 0]));
  for (const edge of block.edges)
    incoming.set(edge.to, (incoming.get(edge.to) ?? 0) + 1);
  const ready = block.nodes
    .filter((node) => incoming.get(node.id) === 0)
    .map((node) => node.id);
  for (const id of ready) {
    for (const edge of block.edges.filter((edge) => edge.from === id)) {
      depth.set(
        edge.to,
        Math.max(depth.get(edge.to) ?? 0, (depth.get(id) ?? 0) + 1),
      );
      const remaining = (incoming.get(edge.to) ?? 0) - 1;
      incoming.set(edge.to, remaining);
      if (remaining === 0) ready.push(edge.to);
    }
  }
  return ready.length === block.nodes.length ? depth : null;
}

function rail(block: ApiDocFlowBlock, columns: number): ApiDocFlowLayout {
  return {
    kind: "rail",
    columns,
    rows: Math.ceil(block.nodes.length / columns),
    cells: block.nodes.map((node, index) => ({
      id: node.id,
      column: index % columns,
      row: Math.floor(index / columns),
      span: 1,
    })),
  };
}

/** At most this many bypass lanes beside a narrow column; denser flows share lanes. */
const LANES = 3;

/**
 * One column for narrow containers. DAGs follow depth; cycles keep authored reading order. A link that skips a
 * tile leaves the column and runs down a bypass lane beside it (overlapping spans get their own lane, touching
 * spans share one), with its label stacked in the gap above the target.
 */
function column(block: ApiDocFlowBlock): ApiDocFlowLayout {
  const index = new Map(
    block.nodes.map((node, position) => [node.id, position]),
  );
  const depth = depths(block) ?? index;
  const order = [...block.nodes].sort(
    (a, b) =>
      (depth.get(a.id) ?? 0) - (depth.get(b.id) ?? 0) ||
      (index.get(a.id) ?? 0) - (index.get(b.id) ?? 0),
  );
  const row = new Map(order.map((node, position) => [node.id, position]));
  const spans = block.edges.map((edge, position) => {
    const a = row.get(edge.from) ?? 0;
    const b = row.get(edge.to) ?? 0;
    return { position, start: Math.min(a, b), end: Math.max(a, b), target: b };
  });
  const ends: number[] = [];
  const edgeLanes = block.edges.map(() => -1);
  const edgeStacks = block.edges.map(() => 0);
  const entering = new Map<number, number>();
  for (const span of spans
    .filter((span) => span.end - span.start !== 1)
    .sort((a, b) => a.start - b.start || a.end - b.end)) {
    let lane = ends.findIndex((end) => end <= span.start);
    if (lane < 0) lane = ends.push(span.end) - 1;
    else ends[lane] = span.end;
    edgeLanes[span.position] = lane % LANES;
    edgeStacks[span.position] = entering.get(span.target) ?? 0;
    entering.set(span.target, edgeStacks[span.position] + 1);
  }
  return {
    kind: "rail",
    columns: 1,
    rows: order.length,
    cells: order.map((node, position) => ({
      id: node.id,
      column: 0,
      row: position,
      span: 1,
    })),
    edgeLanes,
    edgeStacks,
    lanes: Math.min(LANES, ends.length),
    stacked: Math.max(0, ...entering.values()),
  };
}

/** Bypass lanes beside a narrow column: distance between lanes, inset from the tiles and the corner radius. */
const LANE_WIDTH = 22;
const LANE_INSET = 12;
const LANE_CORNER = 16;

/** Edges of a depth-first walk from the sources in authored order; false marks an edge that closes a cycle. */
function forwardEdges(block: ApiDocFlowBlock): boolean[] {
  const outgoing = new Map(
    block.nodes.map((node) => [node.id, [] as number[]]),
  );
  block.edges.forEach((edge, index) => outgoing.get(edge.from)?.push(index));
  const targets = new Set(block.edges.map((edge) => edge.to));
  const state = new Map<string, "open" | "done">();
  const forward = block.edges.map(() => true);
  const visit = (id: string) => {
    state.set(id, "open");
    for (const index of outgoing.get(id) ?? []) {
      const to = block.edges[index].to;
      if (state.get(to) === "open") forward[index] = false;
      else if (!state.has(to)) visit(to);
    }
    state.set(id, "done");
  };
  for (const node of block.nodes)
    if (!targets.has(node.id) && !state.has(node.id)) visit(node.id);
  for (const node of block.nodes) if (!state.has(node.id)) visit(node.id);
  return forward;
}

/** Longest-path depth over the forward edges, defined for cyclic flows too. */
function forwardDepths(block: ApiDocFlowBlock): Map<string, number> {
  const forward = forwardEdges(block);
  return (
    depths({
      ...block,
      edges: block.edges.filter((_, index) => forward[index]),
    }) ?? new Map(block.nodes.map((node) => [node.id, 0]))
  );
}

/** Outer lanes beside a tree; denser trees share them. */
const TREE_LANES = 4;

/**
 * Top-down flowchart: the longest path runs down the first column. A branch that rejoins the flow later sits
 * beside the next step (parallel work); a branch that ends on its own leaves sideways from the step that
 * decides it, like the exits of a classic flowchart. Links between neighbours are drawn directly, the rest
 * go around the row below or through a lane at the inline end.
 */
function tree(block: ApiDocFlowBlock): ApiDocFlowLayout {
  const forward = forwardEdges(block);
  const children = new Map(
    block.nodes.map((node) => [node.id, [] as string[]]),
  );
  const targets = new Set<string>();
  block.edges.forEach((edge, index) => {
    if (!forward[index]) return;
    const list = children.get(edge.from)!;
    if (!list.includes(edge.to)) list.push(edge.to);
    targets.add(edge.to);
  });
  const looping = new Set(
    block.edges.filter((_, index) => !forward[index]).map((edge) => edge.from),
  );
  const reach = new Map<string, number>();
  const longest = (id: string): number => {
    if (!reach.has(id))
      reach.set(id, 1 + Math.max(0, ...children.get(id)!.map(longest)));
    return reach.get(id)!;
  };
  const descendants = (id: string, seen = new Set<string>()): Set<string> => {
    for (const child of children.get(id)!)
      if (!seen.has(child)) descendants(child, seen.add(child));
    return seen;
  };

  const cells = new Map<string, ApiDocFlowCell>();
  const taken = new Set<string>();
  const put = (id: string, row: number, column: number) => {
    cells.set(id, { id, column, row, span: 1 });
    taken.add(`${row}:${column}`);
  };
  /** First free cell scanning columns from `column`, trying each listed row offset per column. */
  const near = (row: number, column: number, offsets: number[]) => {
    for (let c = column; ; c++)
      for (const offset of offsets)
        if (!taken.has(`${row + offset}:${c}`)) return [row + offset, c];
  };

  // The main path follows the longest continuation; a step that loops back stays beside it.
  const main = (id: string) =>
    [...children.get(id)!]
      .filter((child) => !cells.has(child))
      .sort(
        (a, b) =>
          longest(b) - longest(a) ||
          Number(looping.has(a)) - Number(looping.has(b)),
      )[0];
  let spine: string | undefined =
    block.nodes.find((node) => !targets.has(node.id))?.id ?? block.nodes[0].id;
  for (let row = 0; spine; row++) {
    put(spine, row, 0);
    spine = main(spine);
  }

  const queue = [...cells.keys()];
  for (
    let next = 0;
    cells.size < block.nodes.length || next < queue.length;
    next++
  ) {
    if (next >= queue.length) {
      // Another source, or nodes reachable only from one: start them in the top row.
      const [row, column] = near(0, 1, [0]);
      const id = block.nodes.find((node) => !cells.has(node.id))!.id;
      put(id, row, column);
      queue.push(id);
    }
    const parent = cells.get(queue[next])!;
    const pending = children
      .get(parent.id)!
      .filter((child) => !cells.has(child))
      // Exits that loop back sit closest to their step so both links stay short.
      .sort((a, b) => Number(looping.has(b)) - Number(looping.has(a)));
    const continues =
      parent.column > 0 && !taken.has(`${parent.row + 1}:${parent.column}`);
    pending.forEach((child, index) => {
      const rejoins = [...descendants(child)].some((id) => cells.has(id));
      const [row, column] =
        index === 0 && continues && !rejoins
          ? [parent.row + 1, parent.column]
          : rejoins
            ? near(parent.row + 1, parent.column + 1, [0])
            : near(parent.row, parent.column + 1, [0, 1]);
      put(child, row, column);
      queue.push(child);
    });
  }

  let lanes = 0;
  const detours = block.edges.map((edge) => {
    const from = cells.get(edge.from)!;
    const to = cells.get(edge.to)!;
    const rows = to.row - from.row;
    const columns = to.column - from.column;
    if (rows === 0 && Math.abs(columns) === 1) return -1;
    if (rows === 1) return -1;
    if (rows === 0) return -2;
    if (
      columns === 0 &&
      rows > 1 &&
      Array.from({ length: rows - 1 }, (_, step) => from.row + step + 1).every(
        (row) => !taken.has(`${row}:${from.column}`),
      )
    )
      return -1;
    return lanes++ % TREE_LANES;
  });
  return {
    kind: "tree",
    columns: Math.max(...[...cells.values()].map((cell) => cell.column)) + 1,
    rows: Math.max(...[...cells.values()].map((cell) => cell.row)) + 1,
    cells: block.nodes.map((node) => cells.get(node.id)!),
    detours,
    lanes: Math.min(lanes, TREE_LANES),
  };
}

/**
 * Column gap a tree needs so the label of a link between row neighbours fits between the tiles: an 11px pill
 * estimated per character plus its padding, capped so tiles keep readable widths. 0 for other layouts.
 * The static Blog renderer (ArticleFlowchartSvg::labelRoom) uses the same estimate.
 */
export function sideLabelRoom(
  block: ApiDocFlowBlock,
  layout: ApiDocFlowLayout,
): number {
  if (layout.kind !== "tree") return 0;
  const cell = new Map(layout.cells.map((item) => [item.id, item]));
  const longest = Math.max(
    0,
    ...block.edges
      .filter(
        (edge) =>
          edge.label &&
          cell.get(edge.from)!.row === cell.get(edge.to)!.row &&
          Math.abs(cell.get(edge.from)!.column - cell.get(edge.to)!.column) ===
            1,
      )
      .map((edge) => Array.from(edge.label).length),
  );
  return longest ? Math.min(180, Math.ceil(longest * 6.2 + 38)) : 0;
}

/** Horizontal room a narrow stage reserves at its inline end for the bypass lanes of a layout. */
export function laneGutter(layout: ApiDocFlowLayout): number {
  return layout.lanes ? LANE_INSET + layout.lanes * LANE_WIDTH : 0;
}

/**
 * Where each tile goes. A linear sequence becomes a rail of up to three tiles per row (two rows of two for
 * four steps) so the stage stays short; branches become columns ordered by depth with their tiles stacked
 * and centred; branching flows too deep for that become a top-down tree. Narrow containers stack everything in
 * one column with bypass lanes for links that skip a tile. An authored `layout` picks one arrangement for wide
 * containers. Runtime callers can prefer another rail width without changing the stored article definition.
 */
export function layoutFlow(
  block: ApiDocFlowBlock,
  narrow = false,
  preferredRailColumns = 0,
): ApiDocFlowLayout {
  const count = block.nodes.length;
  if (narrow) return column(block);
  const choice = block.layout ?? "auto";
  if (choice === "tree") return tree(block);
  const incoming = new Map<string, number>();
  const outgoing = new Map<string, number>();
  for (const edge of block.edges) {
    incoming.set(edge.to, (incoming.get(edge.to) ?? 0) + 1);
    outgoing.set(edge.from, (outgoing.get(edge.from) ?? 0) + 1);
  }
  const branching = block.nodes.some(
    (node) =>
      (incoming.get(node.id) ?? 0) > 1 || (outgoing.get(node.id) ?? 0) > 1,
  );
  const railColumns = Math.min(
    count,
    preferredRailColumns || (count <= 3 ? count : count === 4 ? 2 : 3),
  );
  if (choice === "rail" || (choice === "auto" && !branching))
    return rail(block, railColumns);
  // Cycles keep their authored reading order unless the author asks for a tree.
  const depth = depths(block);
  if (!depth) return rail(block, railColumns);
  const columns = Math.max(...depth.values()) + 1;
  if (columns > 4 && choice === "auto") return tree(block);
  const byColumn: string[][] = Array.from({ length: columns }, () => []);
  for (const node of block.nodes)
    byColumn[depth.get(node.id) ?? 0].push(node.id);
  const rows = Math.max(...byColumn.map((members) => members.length));
  const cells: ApiDocFlowCell[] = [];
  byColumn.forEach((members, column) => {
    const span = Math.max(1, Math.floor(rows / members.length));
    const offset = Math.floor((rows - span * members.length) / 2);
    members.forEach((id, index) =>
      cells.push({ id, column, row: offset + index * span, span }),
    );
  });
  return { kind: "layered", columns, rows, cells };
}

/**
 * Stage width below which a block stacks in one column: 480px, or 150px per column of its wide layout plus
 * 40px gaps when that needs more, so tiles keep readable labels. A column that is already narrow needs 60px
 * more to switch back, which keeps a scrollbar that appears with the taller column from flipping the layout.
 */
const NARROW_STAGE = 480;
const MIN_TILE = 150;
const MIN_GAP = 40;
const NARROW_RELEASE = 60;
/** Compact runtime rails (product workspaces): icon-over-label tiles need less room per column. */
export const COMPACT_TILE = 84;
export const COMPACT_GAP = 20;
const COMPACT_RAIL = { tile: COMPACT_TILE, gap: COMPACT_GAP };

export function narrowThreshold(
  block: ApiDocFlowBlock,
  narrow = false,
  preferredRailColumns = 0,
  compact = false,
  compactRail = COMPACT_RAIL,
): number {
  const layout = layoutFlow(block, false, preferredRailColumns);
  const columns = layout.columns;
  const tile = compact ? compactRail.tile : MIN_TILE;
  const gap = Math.max(
    compact ? compactRail.gap : MIN_GAP,
    sideLabelRoom(block, layout),
  );
  return (
    Math.max(
      NARROW_STAGE,
      columns * tile + (columns - 1) * gap + laneGutter(layout),
    ) + (narrow ? NARROW_RELEASE : 0)
  );
}

/**
 * Columns of a compact rail at a stage width: every tile in one row when it fits, otherwise the fewest rows
 * with the tiles spread evenly over them, so no row ends with a lone tile. `max` caps the columns (0 = no cap).
 */
export function compactRailColumns(
  count: number,
  width: number,
  max = 0,
  { tile, gap } = COMPACT_RAIL,
): number {
  if (count < 1) return 1;
  const fit = Math.max(
    1,
    Math.min(
      max || count,
      count,
      Math.floor((width + gap) / (tile + gap)),
    ),
  );
  return Math.ceil(count / Math.ceil(count / fit));
}

/** Animation stage of every edge: its source's place in a rail (reading order, or the column order when narrow), its source's depth in a layered flow or tree. */
export function edgeStages(
  block: ApiDocFlowBlock,
  layout: ApiDocFlowLayout,
): number[] {
  const order = new Map(
    layout.cells.map((cell) => [
      cell.id,
      cell.row * layout.columns + cell.column,
    ]),
  );
  const depth =
    layout.kind === "layered"
      ? (depths(block) ?? order)
      : layout.kind === "tree"
        ? forwardDepths(block)
        : order;
  return block.edges.map((edge) => depth.get(edge.from) ?? 0);
}

/**
 * Seconds between the start of one stage and the next so the whole story, including the longest travel of
 * 0.9s after a 0.3s lead-in, finishes within the four-second illustration budget.
 */
export function motionStep(stages: number): number {
  return Math.min(0.7, 2.1 / Math.max(1, stages - 1));
}

function cubic(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  p3: [number, number],
): ApiDocFlowConnector {
  const at = (t: number): [number, number] => {
    const u = 1 - t;
    return [
      u * u * u * p0[0] +
        3 * u * u * t * p1[0] +
        3 * u * t * t * p2[0] +
        t * t * t * p3[0],
      u * u * u * p0[1] +
        3 * u * u * t * p1[1] +
        3 * u * t * t * p2[1] +
        t * t * t * p3[1],
    ];
  };
  let length = 0;
  let previous = p0;
  for (let step = 1; step <= 16; step++) {
    const point = at(step / 16);
    length += Math.hypot(point[0] - previous[0], point[1] - previous[1]);
    previous = point;
  }
  const r = (value: number) => Math.round(value * 10) / 10;
  const mid = at(0.5);
  return {
    d: `M${r(p0[0])},${r(p0[1])} C${r(p1[0])},${r(p1[1])} ${r(p2[0])},${r(p2[1])} ${r(p3[0])},${r(p3[1])}`,
    mid: { x: r(mid[0]), y: r(mid[1]) },
    horizontal: false,
    length: Math.max(1, Math.ceil(length)),
  };
}

const round = (value: number) => Math.round(value * 10) / 10;

function quadraticLength(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
): number {
  let length = 0;
  let previous = p0;
  for (let step = 1; step <= 8; step++) {
    const t = step / 8;
    const u = 1 - t;
    const point: [number, number] = [
      u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
      u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
    ];
    length += Math.hypot(point[0] - previous[0], point[1] - previous[1]);
    previous = point;
  }
  return length;
}

/**
 * A link that skips tiles in a narrow column: it leaves the outer edge of the source, turns into its lane, runs
 * past the skipped tiles and turns back into the outer edge of the target. Lanes sit at the inline end so the
 * writing direction mirrors them; the pill is aligned to the lane in the gap above the target.
 */
function bypass(
  from: ApiDocFlowBox,
  to: ApiDocFlowBox,
  rtl: boolean,
  lane: number,
  stack: number,
): ApiDocFlowConnector {
  const side = rtl ? -1 : 1;
  const start: [number, number] = [
    rtl ? from.x : from.x + from.w,
    from.y + from.h / 2 + lane * 6,
  ];
  const end: [number, number] = [
    rtl ? to.x : to.x + to.w,
    to.y + to.h / 2 - lane * 6,
  ];
  const laneX = start[0] + side * (LANE_INSET + lane * LANE_WIDTH);
  const down = end[1] >= start[1] ? 1 : -1;
  const k = Math.min(LANE_CORNER, Math.abs(end[1] - start[1]) / 2);
  const outer: [number, number] = [laneX, start[1] + down * k];
  const inner: [number, number] = [laneX, end[1] - down * k];
  const length =
    quadraticLength(start, [laneX, start[1]], outer) +
    Math.abs(inner[1] - outer[1]) +
    quadraticLength(inner, [laneX, end[1]], end);
  return {
    d: `M${round(start[0])},${round(start[1])} Q${round(laneX)},${round(start[1])} ${round(outer[0])},${round(outer[1])} L${round(inner[0])},${round(inner[1])} Q${round(laneX)},${round(end[1])} ${round(end[0])},${round(end[1])}`,
    mid: { x: round(laneX - side * 6), y: round(to.y - 12 - stack * 18) },
    horizontal: false,
    length: Math.max(1, Math.ceil(length)),
    align: "end",
  };
}

/** Polyline with rounded corners; the length follows the drawn path closely enough for the dash animation. */
function orthogonal(points: [number, number][]): { d: string; length: number } {
  const corner = 10;
  let d = `M${round(points[0][0])},${round(points[0][1])}`;
  let length = 0;
  let previous = points[0];
  for (let index = 1; index < points.length; index++) {
    const point = points[index];
    const after = points[index + 1];
    const distance = (a: [number, number], b: [number, number]) =>
      Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!after) {
      d += ` L${round(point[0])},${round(point[1])}`;
      length += distance(previous, point);
      break;
    }
    const k = Math.min(
      corner,
      distance(previous, point) / 2,
      distance(point, after) / 2,
    );
    const toward = (target: [number, number]): [number, number] => {
      const span = distance(point, target) || 1;
      return [
        point[0] + ((target[0] - point[0]) * k) / span,
        point[1] + ((target[1] - point[1]) * k) / span,
      ];
    };
    const enter = toward(previous);
    const leave = toward(after);
    d += ` L${round(enter[0])},${round(enter[1])} Q${round(point[0])},${round(point[1])} ${round(leave[0])},${round(leave[1])}`;
    length += distance(previous, enter) + k * 1.6;
    previous = leave;
  }
  return { d, length: Math.max(1, Math.ceil(length)) };
}

function centreX(box: ApiDocFlowBox): number {
  const frame = box.anchor ?? box;
  return frame.x + frame.w / 2;
}

/**
 * Tree link that cannot join its tiles directly. detour -2: a skip inside one row runs through the gap under
 * the row; 0+: the link runs through that outer lane at the inline end, leaving and entering tiles from their
 * inline-end side when nothing else sits there, otherwise through the gap next to their row.
 */
function treeDetour(
  from: ApiDocFlowBox,
  to: ApiDocFlowBox,
  boxes: ApiDocFlowBox[],
  rtl: boolean,
  detour: number,
): ApiDocFlowConnector {
  const sameRow = (a: ApiDocFlowBox, b: ApiDocFlowBox) =>
    Math.abs(a.y - b.y) < 2;
  const row = (box: ApiDocFlowBox) =>
    boxes.filter((other) => sameRow(other, box));
  const bottom = (box: ApiDocFlowBox) =>
    Math.max(...row(box).map((other) => other.y + other.h));
  const middle = (box: ApiDocFlowBox) => box.y + box.h / 2;
  /** Middle of the gap under a row, or a short way below the last row. */
  const under = (box: ApiDocFlowBox) => {
    const next = boxes
      .filter((other) => other.y > bottom(box) - 1)
      .map((other) => other.y);
    return next.length
      ? (bottom(box) + Math.min(...next)) / 2
      : bottom(box) + 18;
  };
  /** Middle of the gap above a row, or a short way above the first row. */
  const over = (box: ApiDocFlowBox) => {
    const previous = boxes
      .filter((other) => other.y + other.h < box.y + 1)
      .map((other) => other.y + other.h);
    return previous.length ? (box.y + Math.max(...previous)) / 2 : box.y - 18;
  };
  let points: [number, number][];
  let labelled = 0;
  if (detour < 0) {
    const y = under(from);
    points = [
      [centreX(from), from.y + from.h],
      [centreX(from), y],
      [centreX(to), y],
      [centreX(to), to.y + to.h],
    ];
    labelled = 1;
  } else {
    const side = rtl ? -1 : 1;
    const end = (box: ApiDocFlowBox) => (rtl ? box.x : box.x + box.w);
    const open = (box: ApiDocFlowBox) =>
      !row(box).some((other) =>
        rtl ? other.x < box.x - 1 : other.x > box.x + 1,
      );
    const lane =
      (rtl
        ? Math.min(...boxes.map((box) => box.x))
        : Math.max(...boxes.map((box) => box.x + box.w))) +
      side * (LANE_INSET + detour * LANE_WIDTH);
    const leave: [number, number][] = open(from)
      ? [
          [end(from), middle(from)],
          [lane, middle(from)],
        ]
      : [
          [centreX(from), from.y + from.h],
          [centreX(from), under(from)],
          [lane, under(from)],
        ];
    const enter: [number, number][] = open(to)
      ? [
          [lane, middle(to)],
          [end(to), middle(to)],
        ]
      : [
          [lane, over(to)],
          [centreX(to), over(to)],
          [centreX(to), to.y],
        ];
    labelled = open(from) ? 0 : 1;
    points = [...leave, ...enter];
  }
  const { d, length } = orthogonal(points);
  const a = points[labelled];
  const b = points[labelled + 1];
  return {
    d,
    mid: { x: round((a[0] + b[0]) / 2), y: round((a[1] + b[1]) / 2) },
    // A side exit runs through an empty cell, so its label can sit above the line; gap segments carry it on the line.
    horizontal: detour >= 0 && labelled === 0,
    length,
  };
}

/**
 * Curve between two measured tiles. Tiles in one row join at their facing edges; a tile in a later row is
 * reached from the bottom of the source with an S-curve into its top; layered branches leave the inline end
 * of the source and enter the inline start of the target. Ports follow the writing direction.
 */
export function connectorPath(
  from: ApiDocFlowBox,
  to: ApiDocFlowBox,
  options: {
    rtl?: boolean;
    layered?: boolean;
    /** Narrow column: the bypass lane (0-based) of a link that skips a tile and its pill's place in the gap above the target. */
    lane?: number;
    stack?: number;
    /** Large wrapped rails: measured tiles used to keep long links outside intervening rows. */
    railBoxes?: ApiDocFlowBox[];
    /** Tree layouts: the edge's detour (see ApiDocFlowLayout.detours) and every measured tile. */
    detour?: number;
    boxes?: ApiDocFlowBox[];
    /** Shifts a link between row neighbours off the centre line, so two opposite links stay apart. */
    offset?: number;
  } = {},
): ApiDocFlowConnector {
  const rtl = options.rtl === true;
  if (options.lane !== undefined && options.lane >= 0)
    return bypass(from, to, rtl, options.lane, options.stack ?? 0);
  if (options.boxes && options.detour !== undefined && options.detour !== -1)
    return treeDetour(from, to, options.boxes, rtl, options.detour);
  const start: [number, number] = [
    rtl ? from.x : from.x + from.w,
    from.y + from.h / 2,
  ];
  const end: [number, number] = [rtl ? to.x + to.w : to.x, to.y + to.h / 2];
  const sameRow = Math.abs(from.y - to.y) < 2;
  const boxes = options.railBoxes;
  if (
    boxes &&
    sameRow &&
    ((rtl ? to.x > from.x : to.x < from.x) ||
      boxes.some(
        (box) =>
          Math.abs(box.y - from.y) < 2 &&
          box.x > Math.min(from.x, to.x) &&
          box.x < Math.max(from.x, to.x),
      ))
  ) {
    const top: [number, number] = [centreX(from), from.y];
    const end: [number, number] = [centreX(to), to.y];
    return cubic(top, [top[0], top[1] - 32], [end[0], end[1] - 32], end);
  }
  if (
    boxes &&
    !sameRow &&
    boxes.some(
      (box) =>
        box.y > Math.min(from.y, to.y) + 2 &&
        box.y < Math.max(from.y, to.y) - 2,
    )
  ) {
    const down = to.y > from.y;
    const row = (tile: ApiDocFlowBox) =>
      boxes.filter((box) => Math.abs(box.y - tile.y) < 2);
    const exit = down
      ? Math.max(...row(from).map((box) => box.y + box.h)) + 24
      : from.y - 24;
    const entry = down
      ? to.y - 24
      : Math.max(...row(to).map((box) => box.y + box.h)) + 24;
    const outside = rtl
      ? Math.min(...boxes.map((box) => box.x)) - 20
      : Math.max(...boxes.map((box) => box.x + box.w)) + 20;
    const points = [
      [centreX(from), down ? from.y + from.h : from.y],
      [centreX(from), exit],
      [outside, exit],
      [outside, entry],
      [centreX(to), entry],
      [centreX(to), down ? to.y : to.y + to.h],
    ];
    return {
      d: points
        .map(
          (point, index) =>
            `${index ? "L" : "M"}${round(point[0])},${round(point[1])}`,
        )
        .join(" "),
      mid: { x: outside + (rtl ? 6 : -6), y: entry },
      horizontal: false,
      align: "end",
      length: Math.max(
        1,
        Math.ceil(
          points
            .slice(1)
            .reduce(
              (length, point, index) =>
                length +
                Math.hypot(
                  point[0] - points[index][0],
                  point[1] - points[index][1],
                ),
              0,
            ),
        ),
      ),
    };
  }
  if (sameRow) {
    // Feedback links face each other even when they run against the reading direction.
    const moveRight = from.x < to.x;
    const direction = moveRight ? 1 : -1;
    const fromPort = from.anchor ?? from;
    const toPort = to.anchor ?? to;
    const gap = 5 * direction;
    const fromX =
      (moveRight ? fromPort.x + fromPort.w : fromPort.x) + (from.anchor ? gap : 0);
    const toX =
      (moveRight ? toPort.x : toPort.x + toPort.w) - (to.anchor ? gap : 0);
    const clearance = from.anchor || to.anchor
      ? (toX - fromX) * direction
      : Math.abs(start[0] - end[0]);
    if (clearance >= 8) {
      const offset = options.offset ?? 0;
      const fromY = fromPort.y + fromPort.h / 2 + offset;
      const toY = toPort.y + toPort.h / 2 + offset;
      const midpoint = (fromX + toX) / 2;
      return {
        ...cubic([fromX, fromY], [midpoint, fromY], [midpoint, toY], [toX, toY]),
        horizontal: true,
        ...(offset > 0 ? { below: true } : {}),
      };
    }
  }
  if (options.layered && from.x !== to.x) {
    const xm = (start[0] + end[0]) / 2;
    return cubic(start, [xm, start[1]], [xm, end[1]], end);
  }
  const down = to.y >= from.y;
  const top: [number, number] = [
    centreX(from),
    down ? from.y + from.h : from.y,
  ];
  const bottom: [number, number] = [centreX(to), down ? to.y : to.y + to.h];
  const k = Math.max(24, Math.abs(bottom[1] - top[1]) * 0.6) * (down ? 1 : -1);
  return cubic(top, [top[0], top[1] + k], [bottom[0], bottom[1] - k], bottom);
}
