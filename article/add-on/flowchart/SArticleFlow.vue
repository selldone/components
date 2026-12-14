<template>
  <div v-if="content.length" class="api-doc-content text-start">
    <template v-for="(block, blockIndex) in content" :key="blockIndex">
      <figure
        :ref="(el) => setFigure(blockIndex, el)"
        class="api-doc-content__flow sd-modern-illustration"
        :class="{
          'api-doc-content__flow--armed': block.animated && !played[blockIndex],
          'api-doc-content__flow--play': block.animated && played[blockIndex],
          'api-doc-content__flow--compact': compactRail,
          'api-doc-content__flow--card': card,
        }"
      >
        <slot v-if="$slots.caption" name="caption" />
        <figcaption v-else class="api-doc-content__caption">
          <span class="api-doc-content__eyebrow">{{
            $t("api_docs_unified.illustration")
          }}</span>
          <h2>{{ block.title }}</h2>
          <p>{{ block.description }}</p>
        </figcaption>

        <div
          :ref="(el) => setStage(blockIndex, el)"
          class="api-doc-content__stage"
          :class="[
            `api-doc-content__stage--${layouts[blockIndex].kind}`,
            {
              'api-doc-content__stage--compact':
                compactRail && !narrow[blockIndex],
              'api-doc-content__stage--compact-column':
                compactRail && narrow[blockIndex],
              'api-doc-content__stage--card': card,
              'api-doc-content__stage--card-narrow': card && narrow[blockIndex],
              'api-doc-content__stage--disclosure': detailMode,
              'api-doc-content__stage--extended':
                !compactRail &&
                !card &&
                block.nodes.length > 6 &&
                layouts[blockIndex].kind === 'rail' &&
                layouts[blockIndex].columns > 1,
            },
          ]"
          :style="[
            {
              '--doc-flow-columns': layouts[blockIndex].columns,
              '--doc-flow-rows': layouts[blockIndex].rows,
              '--doc-flow-step': `${steps[blockIndex]}s`,
              '--doc-flow-gutter': `${stageGutter(blockIndex)}px`,
              '--doc-flow-gap-extra': `${(layouts[blockIndex].stacked || 0) * 28}px`,
              '--doc-flow-label-room': `${labelRoom(blockIndex)}px`,
              '--doc-flow-compact-gap': detailMode
                ? `${detailRail.gap}px`
                : undefined,
            },
            cardStage(blockIndex),
          ]"
        >
          <slot
            name="stage-decoration"
            :boxes="boxes[blockIndex] || {}"
            :size="sizes[blockIndex]"
            :layout="layouts[blockIndex]"
          />
          <svg
            class="api-doc-content__wires"
            :viewBox="`0 0 ${sizes[blockIndex]?.w || 1} ${sizes[blockIndex]?.h || 1}`"
            aria-hidden="true"
            focusable="false"
          >
            <defs>
              <marker
                :id="`${uid}-head-${blockIndex}`"
                orient="auto"
                markerWidth="8"
                markerHeight="8"
                refX="7"
                refY="4"
                overflow="visible"
              >
                <path class="api-doc-content__head" d="M0 0 L8 4 L0 8 Z" />
              </marker>
              <!-- Card variant: a smaller solid head, one per wire tone. -->
              <template v-if="card">
                <marker
                  v-for="tone in ['', 'success', 'error', 'warning']"
                  :id="`${uid}-card-${blockIndex}-${tone}`"
                  :key="tone"
                  orient="auto"
                  markerWidth="6"
                  markerHeight="6"
                  refX="5.5"
                  refY="3"
                  overflow="visible"
                >
                  <path
                    class="api-doc-content__head"
                    :class="tone && `api-doc-content__head--${tone}`"
                    d="M0 0 L6 3 L0 6 Z"
                  />
                </marker>
              </template>
            </defs>
            <path
              v-for="(wire, wireIndex) in wires[blockIndex] || []"
              :key="`wire-${wireIndex}`"
              class="api-doc-content__wire"
              :class="
                card && [
                  wire.tone && `api-doc-content__wire--${wire.tone}`,
                  { 'api-doc-content__wire--dashed': wire.dashed },
                ]
              "
              :d="wire.d"
              :marker-end="
                card
                  ? `url(#${uid}-card-${blockIndex}-${wire.tone || ''})`
                  : `url(#${uid}-head-${blockIndex})`
              "
              :style="{
                '--doc-flow-length': wire.length,
                '--doc-flow-stage': wire.stage,
              }"
            />
            <circle
              v-for="(wire, wireIndex) in wires[blockIndex] || []"
              :key="`pulse-${wireIndex}`"
              class="api-doc-content__pulse"
              r="3.5"
              :style="{
                'offset-path': `path('${wire.d}')`,
                '--doc-flow-stage': wire.stage,
                '--doc-flow-travel': `${wire.travel}s`,
              }"
            />
          </svg>

          <template v-for="(node, index) in block.nodes" :key="node.id">
            <button
              :ref="(el) => setTile(blockIndex, node.id, el)"
              type="button"
              class="api-doc-content__tile"
              :data-node-id="node.id"
              :class="[
                node.kind ? `api-doc-content__tile--${node.kind}` : null,
                {
                  'api-doc-content__tile--target':
                    arrivals[blockIndex]?.[node.id],
                  // Captions and outcomes line up with the label after the shared icon.
                  'api-doc-content__tile--indent':
                    node.icon && !$slots['node-icon'] && !card,
                  'api-doc-content__tile--action': card && node.action === true,
                  'api-doc-content__tile--bare':
                    card && !node.icon && !$slots['node-icon'],
                },
              ]"
              :style="tileStyle(blockIndex, node.id)"
              :aria-expanded="detailMode ? activeNode === node.id : undefined"
              :aria-controls="
                detailMode && activeNode === node.id ? nodeDetailId : undefined
              "
              :aria-describedby="
                node.description ? `${uid}-${blockIndex}-${index}` : undefined
              "
              @click="interactive && $emit('select', node.id)"
            >
              <span class="api-doc-content__tile-head">
                <slot name="node-icon" :node="node">
                  <v-icon
                    v-if="node.icon"
                    class="api-doc-content__icon"
                    size="18"
                    aria-hidden="true"
                    >{{ node.icon }}</v-icon
                  >
                </slot>
                <strong>{{ node.label }}</strong>
                <slot name="node-indicator" :node="node" :index="index">
                  <span
                    v-if="!card"
                    class="api-doc-content__index"
                    aria-hidden="true"
                    >{{ index + 1 }}</span
                  >
                </slot>
              </span>
              <slot name="node-caption" :node="node">
                <span v-if="node.caption" class="api-doc-content__tile-caption">{{
                  node.caption
                }}</span>
              </slot>
              <span
                v-if="node.outcome"
                class="api-doc-content__outcome"
                :class="`api-doc-content__outcome--${node.outcome.tone}`"
              >
                <span
                  class="api-doc-content__dot"
                  :class="{ 'no-inv': node.outcome.tone !== 'neutral' }"
                  aria-hidden="true"
                ></span
                >{{ node.outcome.label }}
              </span>
              <span
                v-if="node.description"
                :id="`${uid}-${blockIndex}-${index}`"
                class="api-doc-content__sr"
                >{{ node.description }}</span
              >
              <v-tooltip
                v-if="node.description"
                activator="parent"
                location="top"
                open-on-focus
                :open-on-click="!interactive"
                content-class="sd-modern-tooltip text-start"
                :text="node.description"
              />
            </button>
            <div
              v-if="activeDetail?.id === node.id && inlineDetailRow(blockIndex)"
              :id="nodeDetailId"
              class="api-doc-content__detail api-doc-content__detail--inline"
              :style="{ gridColumn: 1, gridRow: inlineDetailRow(blockIndex) }"
            >
              <slot name="node-detail" :node="node" />
            </div>
          </template>

          <template v-for="(wire, wireIndex) in wires[blockIndex] || []">
            <span
              v-if="wire.label && wire.note"
              :key="`note-${wireIndex}`"
              class="api-doc-content__note"
              aria-hidden="true"
              :style="noteStyle(wire.note)"
              >{{ wire.label }}</span
            >
            <span
              v-else-if="wire.label"
              :key="`pill-${wireIndex}`"
              class="api-doc-content__pill"
              :class="{ 'api-doc-content__pill--end': wire.align === 'end' }"
              aria-hidden="true"
              :style="{
                left: `${wire.mid.x}px`,
                top: `${wire.horizontal ? wire.mid.y + (wire.below ? 16 : -16) : wire.mid.y}px`,
              }"
              >{{ wire.label }}</span
            >
          </template>
        </div>

        <div
          v-if="activeDetail && !inlineDetailRow(blockIndex)"
          :id="nodeDetailId"
          class="api-doc-content__detail"
        >
          <slot name="node-detail" :node="activeDetail" />
        </div>

        <p
          v-if="legend(block)"
          class="api-doc-content__legend"
          aria-hidden="true"
        >
          <span v-if="block.animated"
            ><span
              class="api-doc-content__dot api-doc-content__dot--data"
            ></span
            >{{ legendLabel("data") }}</span
          >
          <span v-for="tone in legend(block)" :key="tone"
            ><span
              class="api-doc-content__dot no-inv"
              :class="`api-doc-content__dot--${tone}`"
            ></span
            >{{ legendLabel(tone) }}</span
          >
        </p>

        <component
          :is="showTextVersion ? 'details' : 'div'"
          :class="
            showTextVersion ? 'api-doc-content__text' : 'api-doc-content__sr'
          "
        >
          <summary v-if="showTextVersion">
            {{ $t("api_docs_unified.flow_text_version") }}
          </summary>
          <ol class="api-doc-content__accessible-nodes">
            <li v-for="node in block.nodes" :key="node.id">
              {{ node.label
              }}<template v-if="node.description"
                >: {{ node.description }}</template
              ><template v-if="node.outcome">
                ({{ node.outcome.label }})</template
              >
            </li>
          </ol>
          <ul v-if="block.edges.length" class="api-doc-content__connections">
            <li v-for="(edge, index) in block.edges" :key="index">
              <span>{{ nodeLabel(block, edge.from) }}</span>
              <v-icon
                size="13"
                class="api-doc-content__direction"
                aria-hidden="true"
                >arrow_forward</v-icon
              >
              <span>{{ nodeLabel(block, edge.to) }}</span>
              <span
                v-if="edge.label"
                class="api-doc-content__connection-label"
                >{{ edge.label }}</span
              >
            </li>
          </ul>
        </component>
      </figure>
    </template>
  </div>
</template>

<script lang="ts">
import { defineComponent, type PropType } from "vue";
import {
  CARD_INDENT,
  CARD_TILE_MIN,
  connectorPath,
  edgeStages,
  laneGutter,
  layoutFlow,
  narrowThreshold,
  compactRailColumns,
  motionStep,
  sideLabelRoom,
  type ApiDocFlowBlock,
  type ApiDocFlowBox,
  type ApiDocFlowConnector,
  type ApiDocFlowLayout,
  type ApiDocFlowTone,
} from "./flow-content";

interface Wire {
  d: string;
  mid: { x: number; y: number };
  horizontal: boolean;
  length: number;
  align?: "end";
  below?: boolean;
  note?: ApiDocFlowConnector["note"];
  label: string;
  stage: number;
  travel: number;
  /** Card variant only. */
  dashed?: boolean;
  tone?: ApiDocFlowTone;
}
const WIRE_TONES: ApiDocFlowTone[] = ["success", "error", "warning"];

/** Template refs arrive as elements or component instances; only real elements can be measured. */
const asElement = (el: unknown): HTMLElement | null =>
  el &&
  typeof el === "object" &&
  typeof (el as HTMLElement).getBoundingClientRect === "function"
    ? (el as HTMLElement)
    : null;
let instances = 0;
const detailRail = { tile: 82, gap: 14 };

export default defineComponent({
  name: "SArticleFlow",
  props: {
    block: { type: Object as PropType<ApiDocFlowBlock>, required: true },
    showTextVersion: { type: Boolean, default: false },
    interactive: { type: Boolean, default: false },
    activeNode: { type: String, default: null },
    detailId: { type: String, default: null },
    railColumns: { type: Number, default: 0 },
    /** Runtime product rails: icon-over-label tiles, as many per row as the measured stage fits. */
    compact: { type: Boolean, default: false },
    /**
     * Runtime presentation. "card": tiles that hug their text with the icon beside it, orthogonal wires through
     * the gaps and an indented stack on narrow stages; it replaces `compact`. Empty keeps the article renderer.
     */
    variant: { type: String as PropType<"" | "card">, default: "" },
    legendLabels: {
      type: Object as PropType<
        Partial<Record<ApiDocFlowTone | "data", string>>
      >,
      default: () => ({}),
    },
  },
  emits: ["select", "measure"],
  setup: () => ({ detailRail }),
  data() {
    return {
      uid: `api-doc-flow-${++instances}`,
      narrow: {} as Record<number, boolean>,
      sizes: {} as Record<number, { w: number; h: number }>,
      boxes: {} as Record<number, Record<string, ApiDocFlowBox>>,
      wires: {} as Record<number, Wire[]>,
      played: {} as Record<number, boolean>,
      figures: {} as Record<number, HTMLElement | null>,
      stages: {} as Record<number, HTMLElement | null>,
      tiles: {} as Record<number, Record<string, HTMLElement | null>>,
      flips: {} as Record<number, number[]>,
      /** Compact mode: rail columns chosen from the measured stage width. */
      fits: {} as Record<number, number>,
      resize: null as ResizeObserver | null,
      resizeFrame: null as number | null,
      intersection: null as IntersectionObserver | null,
      direction: null as MutationObserver | null,
    };
  },
  computed: {
    card(): boolean {
      return this.variant === "card";
    },
    /** The compact rail applies only without the card variant. */
    compactRail(): boolean {
      return this.compact && !this.card;
    },
    detailMode(): boolean {
      return this.interactive && !!this.$slots["node-detail"];
    },
    nodeDetailId(): string {
      return this.detailId || `${this.uid}-detail`;
    },
    activeDetail() {
      return this.detailMode
        ? this.block.nodes.find((node) => node.id === this.activeNode)
        : undefined;
    },
    content(): ApiDocFlowBlock[] {
      // Callers supply validated article definitions or trusted runtime data; keep canonical text intact.
      return [this.block];
    },
    flows(): ApiDocFlowBlock[] {
      return this.content.filter(
        (block): block is ApiDocFlowBlock => block.type === "flow",
      );
    },
    layouts(): Record<number, ApiDocFlowLayout> {
      const out: Record<number, ApiDocFlowLayout> = {};
      this.content.forEach((block, index) => {
        if (block.type === "flow")
          out[index] = layoutFlow(
            block,
            this.narrow[index] === true,
            this.railColumnsFor(index),
            this.card,
          );
      });
      return out;
    },
    steps(): Record<number, number> {
      const out: Record<number, number> = {};
      this.content.forEach((block, index) => {
        if (block.type !== "flow") return;
        const stages = edgeStages(block, this.layouts[index]);
        out[index] = motionStep(Math.max(0, ...stages) + 1);
      });
      return out;
    },
    /** Per tile: the stage and travel time of the edge that reaches it, for the arrival highlight. */
    arrivals(): Record<
      number,
      Record<string, { stage: number; travel: number }>
    > {
      const out: Record<
        number,
        Record<string, { stage: number; travel: number }>
      > = {};
      this.content.forEach((block, index) => {
        if (block.type !== "flow") return;
        const stages = edgeStages(block, this.layouts[index]);
        const map: Record<string, { stage: number; travel: number }> =
          Object.create(null);
        block.edges.forEach((edge, edgeIndex) => {
          const current = map[edge.to];
          const candidate = {
            stage: stages[edgeIndex],
            travel: this.travelTime(index, edgeIndex),
          };
          if (!current || candidate.stage < current.stage)
            map[edge.to] = candidate;
        });
        out[index] = map;
      });
      return out;
    },
  },
  watch: {
    content() {
      this.$nextTick(() => this.measure());
    },
    activeNode() {
      this.$nextTick(() => this.measure());
    },
    variant() {
      this.$nextTick(() => this.measure());
    },
  },
  mounted() {
    if (typeof ResizeObserver !== "undefined") {
      // Layout writes must run after observer delivery, coalesced into one frame.
      this.resize = new ResizeObserver(() => {
        if (this.resizeFrame !== null) return;
        const frame = (this.resizeFrame = requestAnimationFrame(() => {
          this.resizeFrame = null;
          this.measure();
        }));
        // Background tabs pause animation frames; a card flow still follows a dialog resized out of view.
        if (this.card)
          setTimeout(() => {
            if (this.resizeFrame !== frame) return;
            cancelAnimationFrame(frame);
            this.resizeFrame = null;
            this.measure();
          }, 120);
      });
    }
    if (typeof IntersectionObserver !== "undefined") {
      // The story plays once, when the reader reaches the figure; before that the wires stay hidden.
      this.intersection = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const index = Number(
              (entry.target as HTMLElement).dataset.flowIndex,
            );
            // Fonts and the writing direction may have settled since mount: measure right before playing.
            this.measure();
            this.played[index] = true;
            this.intersection?.unobserve(entry.target);
          }
        },
        { threshold: 0.2 },
      );
    }
    if (
      typeof MutationObserver !== "undefined" &&
      typeof document !== "undefined"
    ) {
      // The language switch flips dir on an ancestor without resizing the stage; the wires must follow the tiles.
      this.direction = new MutationObserver(() =>
        this.$nextTick(() => this.measure()),
      );
      this.direction.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["dir"],
        subtree: true,
      });
    }
    // Function refs run before mounted, so register the already-rendered elements too.
    for (const stage of Object.values(this.stages))
      if (stage) this.resize?.observe(stage);
    for (const figure of Object.values(this.figures))
      if (figure) this.intersection?.observe(figure);
    this.$nextTick(() => this.measure());
  },
  beforeUnmount() {
    this.resize?.disconnect();
    if (this.resizeFrame !== null) cancelAnimationFrame(this.resizeFrame);
    this.resizeFrame = null;
    this.intersection?.disconnect();
    this.direction?.disconnect();
  },
  methods: {
    setFigure(index: number, el: unknown) {
      const element = asElement(el);
      this.figures[index] = element;
      if (!element) return;
      element.dataset.flowIndex = String(index);
      if (this.intersection) this.intersection.observe(element);
      else if (typeof IntersectionObserver === "undefined")
        this.played[index] = true;
    },
    setStage(index: number, el: unknown) {
      const element = asElement(el);
      this.stages[index] = element;
      if (element && this.resize) this.resize.observe(element);
    },
    setTile(index: number, id: string, el: unknown) {
      (this.tiles[index] ||= Object.create(null))[id] = asElement(el);
    },
    focusNode(id: string) {
      this.tiles[0]?.[id]?.focus();
    },
    nodeLabel(block: ApiDocFlowBlock, id: string) {
      return block.nodes.find((node) => node.id === id)?.label || id;
    },
    legendLabel(tone: ApiDocFlowTone | "data") {
      return (
        this.legendLabels[tone] ||
        this.$t(`api_docs_unified.flow_legend_${tone}`)
      );
    },
    legend(block: ApiDocFlowBlock): ApiDocFlowTone[] | null {
      const tones = (
        ["error", "warning", "success"] as ApiDocFlowTone[]
      ).filter((tone) =>
        block.nodes.some((node) => node.outcome?.tone === tone),
      );
      return tones.length || block.animated ? tones : null;
    },
    tileStyle(index: number, id: string) {
      const cell = this.layouts[index]?.cells.find((item) => item.id === id);
      const arrival = this.arrivals[index]?.[id];
      if (this.card && cell)
        // Card grids interleave tile tracks with sized gap tracks (see cardStage).
        return {
          gridColumn: `${cell.column * 2 + 1}`,
          gridRow: `${cell.row * 2 + 1} / span ${cell.span * 2 - 1}`,
          marginInlineStart: cell.indent ? `${CARD_INDENT}px` : undefined,
          "--doc-flow-stage": arrival?.stage ?? 0,
          "--doc-flow-travel": `${arrival?.travel ?? 0.6}s`,
        };
      const detailRow = this.inlineDetailRow(index);
      let row = cell ? cell.row + 1 : 0;
      if (detailRow && row >= detailRow) row++;
      return {
        gridColumn: cell ? `${cell.column + 1}` : undefined,
        gridRow: cell ? `${row} / span ${cell.span}` : undefined,
        "--doc-flow-stage": arrival?.stage ?? 0,
        "--doc-flow-travel": `${arrival?.travel ?? 0.6}s`,
      };
    },
    /** Card variant: tile tracks between CARD_TILE_MIN and their content, gap tracks and outer padding from the layout. */
    cardStage(index: number) {
      const layout = this.layouts[index];
      if (!this.card || !layout?.card) return {};
      const { columnGaps, rowGaps } = layout.card;
      const tracks = (count: number, track: string, gaps: number[]) =>
        Array.from({ length: count }, (_, at) =>
          at ? `${gaps[at]}px ${track}` : track,
        ).join(" ");
      return {
        gridTemplateColumns: tracks(
          layout.columns,
          this.narrow[index]
            ? "minmax(0, 1fr)"
            : `minmax(${CARD_TILE_MIN}px, max-content)`,
          columnGaps,
        ),
        gridTemplateRows: tracks(layout.rows, "auto", rowGaps),
        paddingBlock: `${rowGaps[0]}px ${rowGaps[layout.rows]}px`,
        paddingInline: `${columnGaps[0]}px ${columnGaps[layout.columns]}px`,
      };
    },
    noteStyle(note: NonNullable<Wire["note"]>) {
      const x = { left: "0", center: "-50%", right: "-100%" }[note.align];
      const y = { above: "-100%", middle: "-50%", below: "0" }[note.place];
      return {
        left: `${note.x}px`,
        top: `${note.y}px`,
        maxWidth: `${note.room}px`,
        transform: `translate(${x}, ${y})`,
      };
    },
    inlineDetailRow(index: number): number {
      if (!this.compactRail || !this.narrow[index] || !this.activeDetail)
        return 0;
      const cell = this.layouts[index]?.cells.find(
        (item) => item.id === this.activeNode,
      );
      return cell ? cell.row + 2 : 0;
    },
    /** A link that changes rows travels longer than a neighbour link; both stay inside the story budget. */
    travelTime(index: number, edgeIndex: number): number {
      const block = this.content[index];
      if (!block || block.type !== "flow") return 0.6;
      const edge = block.edges[edgeIndex];
      const cells = this.layouts[index]?.cells || [];
      const from = cells.find((cell) => cell.id === edge.from);
      const to = cells.find((cell) => cell.id === edge.to);
      return from &&
        to &&
        from.row !== to.row &&
        this.layouts[index].kind === "rail"
        ? 0.9
        : 0.6;
    },
    /** Narrow columns reserve their bypass lanes at the inline end so a skip link never crosses a tile. */
    railColumnsFor(index: number): number {
      return (this.compactRail && this.fits[index]) || this.railColumns;
    },
    stageGutter(index: number): number {
      const layout = this.layouts[index];
      return layout ? laneGutter(layout) : 0;
    },
    /** Trees widen their column gap so a label between row neighbours never covers a tile. */
    labelRoom(index: number): number {
      const layout = this.layouts[index];
      return layout ? sideLabelRoom(this.content[index], layout) : 0;
    },
    measure() {
      this.content.forEach((block, index) => {
        if (block.type !== "flow") return;
        const stage = this.stages[index];
        if (!stage) return;
        let rect = stage.getBoundingClientRect();
        // Card flows measure in layout pixels: an opening dialog scales the stage, and a hidden one has no width.
        const scale =
          this.card &&
          stage.offsetWidth > 0 &&
          Math.abs(rect.width / stage.offsetWidth - 1) > 0.01
            ? rect.width / stage.offsetWidth
            : 1;
        if (this.card && rect.width === 0) return;
        if (scale !== 1)
          rect = {
            left: rect.left,
            top: rect.top,
            width: rect.width / scale,
            height: rect.height / scale,
          } as DOMRect;
        // Compact rails fit their columns to the stage width; the stage width does not depend on them.
        if (this.compactRail && rect.width > 0) {
          const fit = compactRailColumns(
            block.nodes.length,
            rect.width,
            this.railColumns,
            this.detailMode ? detailRail : undefined,
          );
          if (fit !== this.fits[index]) {
            this.fits[index] = fit;
            this.$nextTick(() => this.measure());
            return;
          }
        }
        // Stack in one column when the wide layout has no readable room per column (see narrowThreshold).
        const wasNarrow = this.narrow[index] === true;
        const narrow =
          rect.width > 0 &&
          rect.width <
            narrowThreshold(
              block,
              wasNarrow,
              this.railColumnsFor(index),
              this.compactRail,
              this.detailMode ? detailRail : undefined,
              this.card,
            );
        // A layout that keeps flipping (the container resizes with the column) stays as it is and is drawn.
        const now = Date.now();
        const recent = (this.flips[index] || []).filter((at) => now - at < 500);
        if (narrow !== wasNarrow && recent.length < 3) {
          this.flips[index] = [...recent, now];
          this.narrow[index] = narrow;
          // The layout changes the grid; measure again once the tiles have moved.
          this.$nextTick(() => this.measure());
          return;
        }
        // A card stage's width never depends on its layout, so try again once the flips have aged out.
        if (narrow !== wasNarrow && this.card)
          setTimeout(() => this.measure(), 520);
        const rtl =
          typeof getComputedStyle === "function" &&
          getComputedStyle(stage).direction === "rtl";
        const detailRow = this.inlineDetailRow(index);
        const boxes: Record<string, ApiDocFlowBox> = {};
        for (const node of block.nodes) {
          const tile = this.tiles[index]?.[node.id];
          if (!tile) continue;
          const box = tile.getBoundingClientRect();
          const inlineDetail =
            detailRow && node.id === this.activeNode
              ? tile.nextElementSibling?.getBoundingClientRect()
              : undefined;
          // On mobile the arrow leaves the complete step, below its open details.
          const height = inlineDetail
            ? Math.max(box.height, inlineDetail.bottom - box.top)
            : box.height;
          const measured: ApiDocFlowBox = {
            x: (box.left - rect.left) / scale,
            y: (box.top - rect.top) / scale,
            w: box.width / scale,
            h: height / scale,
          };
          const anchor = tile
            .querySelector?.("[data-flow-anchor]")
            ?.getBoundingClientRect();
          if (anchor && anchor.width > 0 && anchor.height > 0) {
            measured.anchor = {
              x: (anchor.left - rect.left) / scale,
              y: (anchor.top - rect.top) / scale,
              w: anchor.width / scale,
              h: anchor.height / scale,
            };
          }
          boxes[node.id] = measured;
        }
        const stages = edgeStages(block, this.layouts[index]);
        // Runtime decorations share the exact measured geometry used by the connectors.
        this.boxes[index] = boxes;
        this.sizes[index] = {
          w: Math.max(1, Math.round(rect.width)),
          h: Math.max(1, Math.round(rect.height)),
        };
        const layout = this.layouts[index];
        this.wires[index] = block.edges.flatMap((edge, edgeIndex) => {
          const from = boxes[edge.from];
          const to = boxes[edge.to];
          if (!from || !to) return [];
          // Two opposite links between the same tiles run on either side of the centre line.
          const reverse = block.edges.findIndex(
            (other) => other.from === edge.to && other.to === edge.from,
          );
          const connector = connectorPath(from, to, {
            rtl,
            layered: layout.kind === "layered",
            lane: layout.edgeLanes?.[edgeIndex] ?? -1,
            stack: layout.edgeStacks?.[edgeIndex] ?? 0,
            railBoxes:
              !this.compactRail &&
              block.nodes.length > 6 &&
              layout.kind === "rail" &&
              layout.columns > 1
                ? Object.values(boxes)
                : undefined,
            detour: layout.detours?.[edgeIndex],
            boxes:
              layout.kind === "tree" || layout.card
                ? Object.values(boxes)
                : undefined,
            offset: reverse < 0 ? 0 : reverse > edgeIndex ? -5 : 5,
            card: layout.card?.routes[edgeIndex],
            width: rect.width,
          });
          return [
            {
              ...connector,
              label: edge.label,
              stage: stages[edgeIndex],
              travel: this.travelTime(index, edgeIndex),
              ...(layout.card
                ? {
                    dashed: edge.dashed === true,
                    tone: WIRE_TONES.includes(edge.tone as ApiDocFlowTone)
                      ? edge.tone
                      : undefined,
                  }
                : {}),
            },
          ];
        });
        this.$emit("measure", {
          index,
          boxes,
          size: this.sizes[index],
          layout: this.layouts[index],
        });
      });
    },
  },
});
</script>

<style scoped lang="scss">
.api-doc-content {
  --doc-flow-accent-rgb: var(--sd-modern-illustration-accent-rgb, 147, 66, 193);
  // Opaque theme colors keep crossing wires and arrowheads from darkening at overlaps.
  --doc-flow-wire: color-mix(
    in srgb,
    rgb(var(--v-theme-on-surface)) 28%,
    rgb(var(--v-theme-surface))
  );
  display: grid;
  gap: 16px;
  min-width: 0;
  margin-block: 0;
  color: rgb(var(--v-theme-on-surface));

  &__flow {
    min-width: 0;
    margin: 0;
    padding: 20px;
    border: 1px solid rgba(var(--v-theme-on-surface), 0.1);
    border-radius: 18px;
    background: rgba(var(--v-theme-on-surface), 0.018);
  }

  &__caption {
    // Native article headings use !important; the embedded figure keeps its own measured typography.
    h2 {
      margin-block: 4px 6px !important;
      margin-inline: 0 !important;
      font-size: 15px !important;
      font-weight: 600 !important;
      line-height: 1.5 !important;
    }
    p {
      margin: 0 !important;
      font-size: 13px !important;
      line-height: 1.7 !important;
      color: rgba(var(--v-theme-on-surface), 0.72);
    }
  }

  &__eyebrow {
    font-size: 11px;
    line-height: 1.5;
    color: rgba(var(--v-theme-on-surface), 0.6);
  }

  // The stage is a grid of opaque tiles; the wires and pills are drawn over it from the measured tile boxes.
  &__stage {
    position: relative;
    display: grid;
    grid-template-columns: repeat(var(--doc-flow-columns, 1), minmax(0, 1fr));
    column-gap: clamp(40px, 9%, 100px);
    // A narrow column adds room for the pills stacked in each gap and for the bypass lanes at the inline end.
    row-gap: calc(104px + var(--doc-flow-gap-extra, 0px));
    margin-top: 18px;
    padding: 2px;
    padding-inline-end: calc(2px + var(--doc-flow-gutter, 0px));
    min-width: 0;
  }
  &__stage--layered {
    row-gap: 24px;
  }
  &__stage--extended {
    padding-block: 34px;
    padding-inline-end: 34px;
  }
  &__stage--layered &__tile {
    align-self: center;
  }
  // A top-down tree: readable tile widths centred in the stage, short straight links between rows.
  &__stage--tree {
    grid-template-columns: repeat(var(--doc-flow-columns, 1), minmax(0, 300px));
    justify-content: center;
    column-gap: max(clamp(48px, 10%, 88px), var(--doc-flow-label-room, 0px));
    row-gap: calc(40px + var(--doc-flow-gap-extra, 0px));
  }
  &__stage--tree &__tile {
    min-height: 0;
  }
  // Compact runtime rails: icon over a two-line label, the step number in a corner, short gaps.
  &__flow--compact {
    padding: 16px 14px 14px;
  }
  &__stage--compact {
    column-gap: var(--doc-flow-compact-gap, 20px);
    row-gap: calc(64px + var(--doc-flow-gap-extra, 0px));
    margin-top: 0;
  }
  // Top-aligned, so icons and labels share one line across the row whatever the captions.
  &__stage--compact &__tile {
    align-items: center;
    justify-content: flex-start;
    gap: 2px;
    min-height: 88px;
    padding: 16px 6px 10px;
    text-align: center;
  }
  &__stage--compact &__tile-head {
    flex-direction: column;
    align-items: center;
    gap: 7px;
    width: 100%;
    strong {
      flex: none;
      display: -webkit-box;
      width: 100%;
      padding: 0;
      font-size: 12px;
      font-weight: 500;
      line-height: 16px;
      overflow: hidden;
      overflow-wrap: break-word;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
    }
  }
  &__stage--compact &__index {
    position: absolute;
    top: 5px;
    inset-inline-start: 8px;
    padding: 0;
  }
  &__stage--compact &__tile-caption,
  &__stage--compact &__outcome {
    justify-content: center;
    max-width: 100%;
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  &__stage--compact &__tile-caption {
    font-size: 11px;
  }
  // A compact flow stacked on a narrow screen: short tiles and gaps, so the steps stay one short list.
  &__stage--compact-column {
    row-gap: calc(24px + var(--doc-flow-gap-extra, 0px)) !important;
    margin-top: 0;
  }
  &__stage--compact-column &__tile {
    justify-content: center;
    min-height: 0;
    padding: 9px 12px;
  }
  // Card variant: the figure sits inside a product card, so it adds no second surface. Tiles hug their text
  // beside a soft icon square; the layout sizes every gap track, so the diagram keeps its inline-start edge
  // instead of stretching. Two classes outrank the shared stage gaps and the phone padding.
  &__flow.api-doc-content__flow--card {
    padding: 0;
    border: 0;
    background: none;
  }
  &__stage.api-doc-content__stage--card {
    --doc-flow-wire: color-mix(
      in srgb,
      rgb(var(--v-theme-on-surface)) 38%,
      rgb(var(--v-theme-surface))
    );
    gap: 0;
    justify-content: start;
    margin-top: 0;
  }
  &__caption + &__stage--card {
    margin-top: 16px;
  }
  &__stage--card &__tile {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    align-self: center;
    gap: 0 10px;
    max-width: 240px;
    min-height: 0;
    padding: 10px 12px;
    border-color: rgba(var(--v-theme-on-surface), 0.12);
    box-shadow: 0 1px 2px rgba(var(--v-theme-on-surface), 0.04);
  }
  &__stage--card-narrow &__tile {
    max-width: none;
  }
  &__stage--card &__tile-head {
    display: contents;
    strong {
      grid-column: 2;
      grid-row: 1;
      overflow-wrap: break-word;
    }
  }
  &__stage--card &__icon {
    grid-column: 1;
    grid-row: 1 / span 3;
    width: 30px;
    height: 30px;
    border-radius: 9px;
    color: rgba(var(--v-theme-on-surface), 0.66);
    background: rgba(var(--v-theme-on-surface), 0.05);
  }
  &__stage--card &__tile--decision &__icon {
    background: none;
  }
  &__stage--card &__tile-caption,
  &__stage--card &__outcome {
    grid-column: 2;
    margin-top: 2px;
  }
  &__stage--card &__tile-caption {
    font-size: 12px;
    line-height: 17px;
    direction: inherit;
    overflow-wrap: break-word;
  }
  &__stage--card &__tile--bare {
    grid-template-columns: minmax(0, 1fr) auto;
    strong,
    .api-doc-content__tile-caption,
    .api-doc-content__outcome {
      grid-column: 1;
    }
  }
  // Steps the reader takes: a primary border and icon, kept on hover.
  &__stage--card &__tile.api-doc-content__tile--action {
    border-color: rgb(var(--v-theme-primary));
    box-shadow: inset 0 0 0 0.5px rgb(var(--v-theme-primary));
    .api-doc-content__icon {
      color: rgb(var(--v-theme-primary));
      background: rgba(var(--v-theme-primary), 0.1);
    }
  }
  &__stage--card &__wires {
    stroke-linejoin: round;
  }
  // Two classes: the shared wire and head rules below would otherwise reset the dash and the tone.
  &__wire.api-doc-content__wire--dashed {
    stroke-dasharray: 4 3;
  }
  @each $tone in success, error, warning {
    &__wire.api-doc-content__wire--#{$tone} {
      stroke: rgb(var(--v-theme-#{$tone}));
    }
    &__head.api-doc-content__head--#{$tone} {
      fill: rgb(var(--v-theme-#{$tone}));
    }
  }
  // A short label on a straight segment, over the surface so a wire behind it never runs through the text.
  &__note {
    position: absolute;
    z-index: 2;
    width: max-content;
    max-width: 120px;
    padding: 0 4px;
    border-radius: 4px;
    background: rgb(var(--v-theme-surface));
    font-size: 11px;
    font-weight: 500;
    line-height: 15px;
    color: rgba(var(--v-theme-on-surface), 0.66);
    text-align: center;
    pointer-events: none;
  }

  &__detail--inline {
    position: relative;
    z-index: 1;
    margin-block-start: -14px;
    min-width: 0;
  }
  &__stage--disclosure &__tile {
    cursor: pointer;
  }

  &__wires {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    fill: none;
    stroke: var(--doc-flow-wire);
    stroke-width: 1.5;
    stroke-linecap: round;
    pointer-events: none;
  }
  &__head {
    fill: var(--doc-flow-wire);
    stroke: none;
  }
  &__wire {
    stroke-dasharray: var(--doc-flow-length);
    stroke-dashoffset: 0;
  }
  &__pulse {
    fill: rgb(var(--doc-flow-accent-rgb));
    stroke: none;
    opacity: 0;
    offset-rotate: 0deg;
  }

  &__tile {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    min-height: 84px;
    padding: 10px 12px;
    border: 1px solid rgba(var(--v-theme-on-surface), 0.14);
    border-radius: 12px;
    background: rgb(var(--v-theme-surface));
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: help;
    transition: border-color 0.16s ease;
    &:hover {
      border-color: rgba(var(--v-theme-on-surface), 0.32);
    }
    &:focus-visible {
      outline: 2px solid rgb(var(--v-theme-primary));
      outline-offset: 2px;
    }
  }
  // Labels, captions and outcomes wrap in full: a tile grows with its text instead of cutting it.
  &__tile-head {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    min-width: 0;
    strong {
      flex: 1;
      min-width: 0;
      font-size: 13px;
      font-weight: 600;
      line-height: 18px;
      overflow-wrap: anywhere;
    }
  }
  &__icon {
    flex: none;
    width: 26px;
    height: 26px;
    border-radius: 8px;
    color: rgb(var(--doc-flow-accent-rgb));
    background: rgba(var(--doc-flow-accent-rgb), 0.08);
  }
  &__index {
    flex: none;
    padding-top: 2px;
    font-size: 10px;
    line-height: 14px;
    color: rgba(var(--v-theme-on-surface), 0.5);
    font-variant-numeric: tabular-nums;
  }
  &__tile-caption {
    font-size: 11.5px;
    line-height: 16px;
    color: rgba(var(--v-theme-on-surface), 0.68);
    overflow-wrap: anywhere;
    direction: ltr;
    text-align: start;
    unicode-bidi: plaintext;
  }
  &__outcome {
    display: flex;
    align-items: baseline;
    gap: 6px;
    min-width: 0;
    font-size: 10.5px;
    line-height: 14px;
    color: rgba(var(--v-theme-on-surface), 0.68);
    overflow-wrap: anywhere;
  }
  &__outcome &__dot {
    align-self: center;
  }
  &__stage:not(.api-doc-content__stage--compact)
    &__tile--indent
    > &__tile-caption,
  &__stage:not(.api-doc-content__stage--compact) &__tile--indent > &__outcome {
    // The 18px icon plus the head gap.
    padding-inline-start: 26px;
  }
  // Node kinds share the same card shape. A decision gets a diamond badge.
  &__tile--decision &__icon {
    position: relative;
    z-index: 0;
    font-size: 13px !important;
    background: none;
    &::before {
      content: "";
      position: absolute;
      z-index: -1;
      inset: -2px;
      border-radius: 3px;
      background: rgba(var(--doc-flow-accent-rgb), 0.14);
      transform: rotate(45deg);
    }
  }
  &__tile--start {
    border-color: rgba(var(--doc-flow-accent-rgb), 0.5);
  }
  // Outcome tone is carried by a small dot beside readable text, never by a coloured surface.
  &__dot {
    flex: none;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: rgba(var(--v-theme-on-surface), 0.4);
  }
  &__outcome--success &__dot,
  &__dot--success {
    background: rgb(var(--v-theme-success));
  }
  &__outcome--error &__dot,
  &__dot--error {
    background: rgb(var(--v-theme-error));
  }
  &__outcome--warning &__dot,
  &__dot--warning {
    background: rgb(var(--v-theme-warning));
  }
  &__dot--data {
    width: 8px;
    height: 8px;
    background: rgb(var(--doc-flow-accent-rgb));
  }
  &__sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  &__pill {
    position: absolute;
    z-index: 2;
    transform: translate(-50%, -50%);
    max-width: 170px;
    padding: 2px 8px;
    border: 1px solid rgba(var(--v-theme-on-surface), 0.12);
    border-radius: 10px;
    background: rgb(var(--v-theme-surface));
    font-size: 11px;
    line-height: 14px;
    color: rgba(var(--v-theme-on-surface), 0.7);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    pointer-events: none;
  }
  // A bypass pill ends at its lane and extends over the gap, never over a tile.
  &__pill--end {
    transform: translate(-100%, -50%);
  }

  &__legend {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 16px;
    margin: 14px 0 0;
    font-size: 11px;
    line-height: 15px;
    color: rgba(var(--v-theme-on-surface), 0.6);
    > span {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
  }

  &__text {
    margin-top: 10px;
    > summary {
      width: fit-content;
      padding: 6px;
      margin-inline-start: -6px;
      border-radius: 5px;
      cursor: pointer;
      font-size: 12px;
      line-height: 1.6;
      color: rgba(var(--v-theme-on-surface), 0.7);
    }
    > summary:hover {
      background: rgba(var(--v-theme-on-surface), 0.04);
    }
    > summary:focus-visible {
      outline: 2px solid rgb(var(--v-theme-primary));
      outline-offset: 2px;
    }
  }
  &__accessible-nodes {
    margin: 8px 0 0;
    padding-inline-start: 20px;
    font-size: 12px;
    line-height: 1.7;
    color: rgba(var(--v-theme-on-surface), 0.78);
  }
  &__connections {
    display: grid;
    gap: 6px;
    padding: 0;
    margin: 10px 0 0;
    list-style: none;
  }
  &__connections li {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 6px;
    font-size: 12px;
    line-height: 1.6;
  }
  &__connection-label {
    flex-basis: 100%;
    color: rgba(var(--v-theme-on-surface), 0.65);
  }
  &__direction {
    align-self: center;
  }

  // One automatic story: each stage draws its wire, sends a data dot along it and lights the next tile.
  &__flow--armed &__wire {
    stroke-dashoffset: var(--doc-flow-length);
  }
  &__flow--play &__wire {
    stroke-dashoffset: var(--doc-flow-length);
    animation: api-doc-wire-draw 0.55s ease-out both;
    animation-delay: calc(0.2s + var(--doc-flow-stage) * var(--doc-flow-step));
  }
  &__flow--play &__pulse {
    animation: api-doc-pulse-travel var(--doc-flow-travel) ease-in-out both;
    animation-delay: calc(0.3s + var(--doc-flow-stage) * var(--doc-flow-step));
  }
  &__flow--play &__tile--target {
    animation: api-doc-tile-arrive 0.7s ease both;
    animation-delay: calc(
      0.3s + var(--doc-flow-stage) * var(--doc-flow-step) +
        var(--doc-flow-travel)
    );
  }
  // A dashed wire cannot be drawn on by its dash offset, so it fades in at its stage.
  &__flow--armed &__wire--dashed {
    opacity: 0;
  }
  &__flow--play &__wire--dashed {
    stroke-dashoffset: 0;
    animation-name: api-doc-wire-fade;
  }
}

@keyframes api-doc-wire-fade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.api-doc-content:dir(rtl) .api-doc-content__direction {
  transform: rotate(180deg);
}

@keyframes api-doc-wire-draw {
  to {
    stroke-dashoffset: 0;
  }
}
@keyframes api-doc-pulse-travel {
  0% {
    offset-distance: 0%;
    opacity: 0;
  }
  12% {
    opacity: 1;
  }
  88% {
    opacity: 1;
  }
  100% {
    offset-distance: 100%;
    opacity: 0;
  }
}
@keyframes api-doc-tile-arrive {
  0% {
    border-color: rgba(var(--v-theme-on-surface), 0.14);
  }
  40% {
    border-color: rgb(var(--doc-flow-accent-rgb));
    box-shadow: 0 0 0 3px rgba(var(--doc-flow-accent-rgb), 0.14);
  }
  100% {
    border-color: rgba(var(--v-theme-on-surface), 0.14);
    box-shadow: none;
  }
}

.api-doc-content:dir(rtl) .api-doc-content__pill--end {
  transform: translate(0, -50%);
}

@media (max-width: 640px) {
  .api-doc-content {
    &__flow {
      padding: 16px;
    }
    &__stage {
      row-gap: calc(56px + var(--doc-flow-gap-extra, 0px));
    }
    &__pill:not(.api-doc-content__pill--end) {
      transform: translate(8px, -50%);
    }
  }
  .api-doc-content:dir(rtl)
    .api-doc-content__pill:not(.api-doc-content__pill--end) {
    transform: translate(calc(-100% - 8px), -50%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .api-doc-content__flow--armed .api-doc-content__wire,
  .api-doc-content__flow--play .api-doc-content__wire,
  .api-doc-content__flow--play .api-doc-content__pulse,
  .api-doc-content__flow--play .api-doc-content__tile--target {
    animation: none;
  }
  .api-doc-content__flow--armed .api-doc-content__wire,
  .api-doc-content__flow--play .api-doc-content__wire {
    stroke-dashoffset: 0;
  }
  .api-doc-content__flow--play .api-doc-content__pulse {
    opacity: 0;
  }
  .api-doc-content__flow--armed .api-doc-content__wire--dashed {
    opacity: 1;
  }
  .api-doc-content__tile {
    transition: none;
  }
}
</style>
