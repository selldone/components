<template>
  <!-- Inert picture of the step's state today; the sentence beside it says the same in words. -->
  <div
    class="s-launch-scene"
    :class="'s-launch-scene--' + scene.type"
    aria-hidden="true"
  >
    <!-- Who sells to whom: boxes joined by arrows, an optional dashed note under them. -->
    <template v-if="scene.type === 'flow'">
      <div class="s-launch-scene__flow">
        <template v-for="(node, index) in scene.nodes" :key="index">
          <svg
            v-if="index"
            class="s-launch-scene__arrow"
            viewBox="0 0 40 16"
            focusable="false"
          >
            <path d="M3 8h31M29 3.5 34 8l-5 4.5" />
          </svg>
          <span
            class="s-launch-scene__node"
            :class="{ 'is-you': node.you, 'is-empty': node.empty }"
          >
            <span class="s-launch-scene__node-icon"
              ><s-launch-plan-icon :glyph="node.glyph" :size="22"
            /></span>
            <span class="s-launch-scene__node-label">{{ node.label }}</span>
          </span>
        </template>
      </div>
      <p v-if="scene.note" class="s-launch-scene__note">
        <svg viewBox="0 0 200 18" preserveAspectRatio="none" focusable="false">
          <path d="M4 2c0 12 30 14 96 14s96-2 96-14" />
        </svg>
        {{ scene.note }}
      </p>
    </template>

    <!-- The top of the storefront: logo, name and brand colors. -->
    <div v-else-if="scene.type === 'storefront'" class="s-launch-scene__window">
      <span class="s-launch-scene__dots"><i /><i /><i /></span>
      <span class="s-launch-scene__brand">
        <img
          v-if="scene.logo"
          :src="scene.logo"
          alt=""
          width="40"
          height="40"
        /><span v-else class="s-launch-scene__initial">{{ scene.initial }}</span
        ><strong dir="auto">{{ scene.name }}</strong>
      </span>
      <span class="s-launch-scene__colors"
        ><i
          v-for="color in scene.colors"
          :key="color"
          :style="{ background: color }"
      /></span>
      <span class="s-launch-scene__skeleton"><i /><i /><i /></span>
    </div>

    <!-- Today's layout and, while it is the standard one, the layout it could be. -->
    <div v-else-if="scene.type === 'layout'" class="s-launch-scene__pair">
      <figure class="s-launch-scene__figure">
        <span class="s-launch-scene__window s-launch-scene__window--small">
          <img v-if="scene.image" :src="scene.image" alt="" />
          <template v-else>
            <span class="s-launch-scene__dots"><i /><i /><i /></span>
            <span class="s-launch-scene__hero-block" />
            <span class="s-launch-scene__skeleton"><i /><i /><i /></span>
          </template>
        </span>
        <figcaption dir="auto">{{ scene.current }}</figcaption>
      </figure>
      <template v-if="!scene.custom">
        <svg
          class="s-launch-scene__arrow s-launch-scene__arrow--dashed"
          viewBox="0 0 40 16"
          focusable="false"
        >
          <path d="M3 8h31M29 3.5 34 8l-5 4.5" />
        </svg>
        <figure class="s-launch-scene__figure s-launch-scene__figure--next">
          <span
            class="s-launch-scene__window s-launch-scene__window--small s-launch-scene__window--next"
          >
            <span class="s-launch-scene__dots"><i /><i /><i /></span>
            <span class="s-launch-scene__hero-block" />
            <span class="s-launch-scene__skeleton"><i /><i /></span>
            <b>{{ scene.free }}</b>
          </span>
          <figcaption>{{ scene.next }}</figcaption>
        </figure>
      </template>
    </div>

    <!-- What is on the shelves: product kinds with their counts. -->
    <div v-else-if="scene.type === 'shelf'" class="s-launch-scene__shelf">
      <span
        v-for="(item, index) in scene.items.length ? scene.items : [{}, {}, {}]"
        :key="index"
        class="s-launch-scene__item"
        :class="{ 'is-empty': !item.label }"
      >
        <s-launch-plan-icon glyph="products" :size="22" />
        <strong>{{ item.count }}</strong>
        <span>{{ item.label }}</span>
      </span>
    </div>

    <!-- What customers see at checkout. -->
    <div v-else-if="scene.type === 'checkout'" class="s-launch-scene__card">
      <span class="s-launch-scene__card-head"
        ><strong>{{ scene.title }}</strong
        ><span dir="ltr">{{ scene.currencies }}</span></span
      >
      <span
        v-for="(row, index) in scene.rows"
        :key="row.name"
        class="s-launch-scene__option"
        :class="{ 'is-on': index === 0 }"
        ><img v-if="row.logo" :src="row.logo" alt="" width="22" height="22" />
        <span dir="auto">{{ row.name }}</span><i
      /></span>
      <span v-if="scene.more" class="s-launch-scene__muted">{{
        scene.more
      }}</span>
    </div>

    <!-- From the warehouse to customers, and how orders travel. -->
    <div v-else-if="scene.type === 'route'" class="s-launch-scene__route">
      <span class="s-launch-scene__ends">
        <span
          class="s-launch-scene__place"
          :class="{ 'is-empty': !scene.place }"
          ><span class="s-launch-scene__node-icon"
            ><s-launch-plan-icon glyph="shipping" :size="20" /></span
          ><span
            ><strong dir="auto">{{ scene.from }}</strong
            ><span dir="auto">{{ scene.place }}</span></span
          ></span
        >
        <svg
          class="s-launch-scene__path"
          viewBox="0 0 110 30"
          focusable="false"
        >
          <path d="M4 22C30 2 80 2 100 18" />
          <path d="M93 17l8 2-3-8" />
        </svg>
        <span class="s-launch-scene__node">
          <span class="s-launch-scene__node-icon"
            ><s-launch-plan-icon glyph="expert" :size="22"
          /></span>
          <span class="s-launch-scene__node-label">{{ scene.to }}</span>
        </span>
      </span>
      <span v-if="scene.methods.length" class="s-launch-scene__methods">
        <span v-for="method in scene.methods" :key="method" dir="auto">{{
          method
        }}</span>
      </span>
    </div>

    <!-- Label and value rows, like a store footer or a list of addresses. -->
    <div v-else-if="scene.type === 'rows'" class="s-launch-scene__card">
      <span v-if="scene.title" class="s-launch-scene__card-head"
        ><strong dir="auto">{{ scene.title }}</strong></span
      >
      <span
        v-for="row in scene.rows"
        :key="row.label"
        class="s-launch-scene__row"
        ><i :class="{ 'is-on': row.on }" /><span dir="auto">{{
          row.label
        }}</span
        ><b dir="auto">{{ row.value }}</b></span
      >
    </div>

    <!-- An order's way through the store. -->
    <div v-else-if="scene.type === 'funnel'" class="s-launch-scene__flow">
      <template v-for="(item, index) in scene.steps" :key="item.label">
        <svg
          v-if="index"
          class="s-launch-scene__arrow"
          viewBox="0 0 40 16"
          focusable="false"
        >
          <path d="M3 8h31M29 3.5 34 8l-5 4.5" />
        </svg>
        <span
          class="s-launch-scene__node"
          :class="{ 'is-you': index === scene.steps.length - 1 }"
        >
          <span class="s-launch-scene__node-icon"
            ><s-launch-plan-icon :glyph="item.glyph" :size="22"
          /></span>
          <span class="s-launch-scene__node-label">{{ item.label }}</span>
          <strong v-if="index === scene.steps.length - 1">{{
            scene.count
          }}</strong>
        </span>
      </template>
    </div>

    <!-- The store as visitors find it. -->
    <div v-else-if="scene.type === 'live'" class="s-launch-scene__window">
      <span class="s-launch-scene__address"
        ><s-launch-plan-icon glyph="domain" :size="14" /><span dir="ltr">{{
          scene.url
        }}</span></span
      >
      <span class="s-launch-scene__hero-block" />
      <span class="s-launch-scene__live">
        <b>{{ scene.badge }}</b>
        <span>{{ scene.sold }}</span>
      </span>
    </div>

    <!-- The AI agent reaches the store through Selldone MCP: the request travels, the store's tools light up. -->
    <div
      v-else-if="scene.type === 'agent'"
      class="s-launch-scene__agent"
      :class="{ 'is-on': scene.connected }"
    >
      <span class="s-launch-scene__chat">
        <span class="s-launch-scene__apps"
          ><img
            v-for="app in scene.apps"
            :key="app"
            :src="app"
            alt=""
            width="20"
            height="20"
          /><b>{{ scene.agent }}</b></span
        >
        <span class="s-launch-scene__bubble" dir="auto">{{
          scene.prompt
        }}</span>
        <span class="s-launch-scene__thinking">{{ scene.action }}</span>
      </span>
      <span class="s-launch-scene__link">
        <svg viewBox="0 0 80 24" preserveAspectRatio="none" focusable="false">
          <path class="s-launch-scene__link-line" d="M2 12h76" pathLength="1" />
        </svg>
        <i class="s-launch-scene__packet" />
        <span class="s-launch-scene__lock"
          ><s-launch-plan-icon glyph="policies" :size="14" />{{
            scene.bridge
          }}</span
        >
      </span>
      <span class="s-launch-scene__tools">
        <span class="s-launch-scene__tools-head"
          ><img
            v-if="scene.logo"
            :src="scene.logo"
            alt=""
            width="24"
            height="24"
          /><span v-else class="s-launch-scene__initial">{{
            scene.initial
          }}</span
          ><strong dir="auto">{{ scene.store }}</strong></span
        >
        <span
          v-for="(tool, index) in scene.tools"
          :key="tool.label"
          class="s-launch-scene__tool"
          :style="{ '--tool-i': index }"
          ><s-launch-plan-icon :glyph="tool.glyph" :size="16" /><span>{{
            tool.label
          }}</span
          ><svg viewBox="0 0 24 24" focusable="false">
            <path d="M5.5 12.5l4.2 4.2 8.8-9.2" pathLength="1" /></svg
        ></span>
      </span>
      <span class="s-launch-scene__state"><i />{{ scene.status }}</span>
    </div>
  </div>
</template>

<script lang="ts">
import SLaunchPlanIcon from "./SLaunchPlanIcon.vue";

export default {
  name: "SLaunchPlanScene",
  components: { SLaunchPlanIcon },
  props: {
    // { type, ...data } built by the Launch plan from the shop's real data.
    scene: { type: Object, required: true },
  },
};
</script>

<style lang="scss" scoped>
.s-launch-scene {
  container: scene / inline-size;
  --scene-line: rgba(var(--v-theme-on-surface), 0.28);
  --scene-soft: rgba(var(--v-theme-on-surface), 0.05);
  --scene-border: rgba(var(--v-theme-on-surface), 0.1);
  width: 100%;
  max-width: 460px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  color: rgb(var(--v-theme-on-surface));
  font-size: 12px;
  line-height: 1.35;

  svg path {
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: 1.6;
  }
  &__flow {
    display: flex;
    align-items: flex-start;
    justify-content: center;
    gap: 6px;
    width: 100%;
  }
  &__arrow {
    flex: none;
    width: 40px;
    height: 16px;
    margin-top: 22px;
    path {
      stroke: var(--scene-line);
    }
    &--dashed path {
      stroke-dasharray: 3 4;
    }
  }
  &__node {
    flex: 0 1 112px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    text-align: center;
    strong {
      font-size: 15px;
      font-weight: 600;
    }
    &.is-you .s-launch-scene__node-icon {
      background: color-mix(in srgb, var(--lp-accent) 14%, transparent);
      box-shadow: 0 0 0 2px var(--lp-accent);
    }
    &.is-empty .s-launch-scene__node-icon {
      background: transparent;
      box-shadow: inset 0 0 0 1.5px var(--scene-border);
      opacity: 0.6;
    }
  }
  &__node-icon {
    display: grid;
    place-items: center;
    width: 56px;
    height: 56px;
    border-radius: 18px;
    background: var(--scene-soft);
  }
  &__node-label {
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  &__note {
    position: relative;
    width: 72%;
    margin: -4px 0 0;
    font-weight: 600;
    text-align: center;
    color: color-mix(in srgb, var(--lp-accent) 80%, #000);
    svg {
      display: block;
      width: 100%;
      height: 18px;
      margin-bottom: 2px;
    }
    path {
      stroke: var(--lp-accent);
      stroke-dasharray: 4 5;
    }
  }

  // A small browser window.
  &__window {
    position: relative;
    box-sizing: border-box;
    width: 100%;
    max-width: 320px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 10px 12px 14px;
    border-radius: 14px;
    border: 1px solid var(--scene-border);
    background: rgb(var(--v-theme-surface));
    &--small {
      width: 100%;
      height: auto;
      aspect-ratio: 160 / 118;
      padding: 8px;
      gap: 6px;
      overflow: hidden;
      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: 8px;
      }
    }
    &--next {
      overflow: visible;
      border: 1.5px dashed color-mix(in srgb, var(--lp-accent) 55%, transparent);
      .s-launch-scene__hero-block {
        background: color-mix(in srgb, var(--lp-accent) 40%, transparent);
      }
      .s-launch-scene__skeleton i {
        background: color-mix(in srgb, var(--lp-accent) 10%, transparent);
      }
      b {
        position: absolute;
        top: -10px;
        inset-inline-end: 10px;
        padding: 1px 8px;
        border-radius: 999px;
        background: var(--lp-launch, #f0566b);
        color: #fff;
        font-size: 11px;
        font-weight: 600;
      }
    }
  }
  &__dots {
    display: flex;
    gap: 3px;
    i {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: var(--scene-border);
    }
  }
  &__brand {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    img {
      flex: none;
      width: 40px;
      height: 40px;
      border-radius: 12px;
      object-fit: cover;
    }
    strong {
      min-width: 0;
      font-size: 15px;
      font-weight: 600;
      overflow-wrap: anywhere;
    }
  }
  &__initial {
    flex: none;
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 12px;
    background: var(--scene-soft);
    font-size: 17px;
    font-weight: 700;
  }
  &__colors {
    display: flex;
    gap: 6px;
    i {
      width: 22px;
      height: 22px;
      border-radius: 50%;
      box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.12);
    }
  }
  &__hero-block {
    display: block;
    height: 28px;
    border-radius: 6px;
    background: var(--scene-soft);
  }
  &__skeleton {
    display: flex;
    flex: 1;
    gap: 5px;
    min-height: 22px;
    i {
      flex: 1;
      border-radius: 5px;
      background: var(--scene-soft);
    }
  }
  &__pair {
    width: 100%;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    gap: 10px;
  }
  // The two windows share the width on phones instead of overflowing.
  &__figure {
    flex: 0 1 160px;
    min-width: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    figcaption {
      max-width: 160px;
      font-weight: 600;
      text-align: center;
      overflow-wrap: anywhere;
    }
    &--next figcaption {
      color: color-mix(in srgb, var(--lp-accent) 80%, #000);
    }
  }
  &__pair &__arrow {
    width: 28px;
    margin-top: 52px;
  }

  &__shelf {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
    gap: 10px;
    width: 100%;
  }
  &__item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 14px 8px 12px;
    border-radius: 14px;
    border: 1px solid var(--scene-border);
    text-align: center;
    --lp-accent: var(--lp-catalog, #e8930c);
    strong {
      margin-top: 4px;
      font-size: 18px;
      font-weight: 600;
    }
    span {
      color: rgba(var(--v-theme-on-surface), 0.66);
    }
    &.is-empty {
      min-height: 86px;
      border-style: dashed;
      opacity: 0.55;
    }
  }

  // A small card: checkout options or label/value rows.
  &__card {
    box-sizing: border-box;
    width: 100%;
    max-width: 320px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 14px 16px;
    border-radius: 16px;
    border: 1px solid var(--scene-border);
    background: rgb(var(--v-theme-surface));
  }
  &__card-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    strong {
      font-size: 13px;
      font-weight: 600;
    }
    span {
      color: rgba(var(--v-theme-on-surface), 0.66);
    }
  }
  &__option {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 7px 10px;
    border-radius: 10px;
    box-shadow: inset 0 0 0 1px var(--scene-border);
    font-size: 12.5px;
    font-weight: 500;
    img {
      flex: none;
      border-radius: 6px;
      object-fit: contain;
    }
    span {
      flex: 1;
      min-width: 0;
    }
    i {
      flex: none;
      width: 12px;
      height: 12px;
      border-radius: 50%;
      box-shadow: inset 0 0 0 1.5px var(--scene-line);
    }
    &.is-on {
      box-shadow: inset 0 0 0 1.5px var(--lp-accent);
      i {
        box-shadow: inset 0 0 0 4px var(--lp-accent);
      }
    }
  }
  &__muted {
    color: rgba(var(--v-theme-on-surface), 0.66);
  }
  &__row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 0;
    border-top: 1px solid var(--scene-border);
    &:first-child,
    .s-launch-scene__card-head + & {
      border-top: 0;
    }
    i {
      flex: none;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--scene-line);
      &.is-on {
        background: var(--lp-paid, #17a05d);
      }
    }
    span {
      flex: 1;
      min-width: 0;
      overflow-wrap: anywhere;
    }
    b {
      font-weight: 600;
    }
  }

  &__route {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  &__ends {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }
  &__place {
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 12px 8px 8px;
    padding-inline: 8px 12px;
    border-radius: 14px;
    box-shadow: 0 0 0 1.5px var(--lp-accent);
    .s-launch-scene__node-icon {
      width: 36px;
      height: 36px;
      border-radius: 11px;
      background: color-mix(in srgb, var(--lp-accent) 14%, transparent);
    }
    > span:last-child {
      min-width: 0;
      display: flex;
      flex-direction: column;
      span {
        color: rgba(var(--v-theme-on-surface), 0.66);
      }
    }
    &.is-empty {
      box-shadow: inset 0 0 0 1.5px var(--scene-border);
    }
  }
  &__path {
    flex: 1 1 60px;
    min-width: 40px;
    max-width: 110px;
    height: 30px;
    path {
      stroke: var(--lp-accent);
      stroke-dasharray: 4 5;
    }
    path + path {
      stroke-dasharray: none;
    }
  }
  &__methods {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px 14px;
    padding: 12px 14px;
    border-radius: 14px;
    border: 1px solid var(--scene-border);
    span {
      overflow-wrap: anywhere;
    }
  }

  &__address {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
    border-radius: 8px;
    background: var(--scene-soft);
    color: rgba(var(--v-theme-on-surface), 0.72);
    span {
      min-width: 0;
      overflow-wrap: anywhere;
    }
  }
  &__live {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    b {
      padding: 2px 10px;
      border-radius: 999px;
      background: color-mix(in srgb, var(--lp-paid, #17a05d) 14%, transparent);
      color: color-mix(in srgb, var(--lp-paid, #17a05d) 70%, #000);
      font-weight: 600;
    }
    span {
      color: rgba(var(--v-theme-on-surface), 0.66);
    }
  }

  /* AI agent ⇄ store. One story, finished by 3.4 s:
     the chat appears, the request is typed, the link draws, a packet travels,
     each store tool lights up and the status settles. */
  &__agent {
    --agent: var(--lp-ai-color, rgb(147, 66, 193));
    width: 100%;
    display: grid;
    grid-template-columns: minmax(0, 1fr) 92px minmax(0, 1fr);
    align-items: center;
    gap: 14px 6px;
  }
  &__chat,
  &__tools {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
    border-radius: 16px;
    border: 1px solid var(--scene-border);
    background: rgb(var(--v-theme-surface));
  }
  &__chat {
    animation: s-launch-scene-rise 0.45s 0.1s ease-out both;
  }
  &__apps {
    display: flex;
    align-items: center;
    gap: 6px;
    img {
      flex: none;
      border-radius: 6px;
      object-fit: contain;
    }
    b {
      margin-inline-start: 2px;
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }
  &__bubble {
    align-self: flex-end;
    max-width: 100%;
    padding: 8px 10px;
    border-radius: 12px 12px 4px 12px;
    background: color-mix(in srgb, var(--agent) 12%, transparent);
    color: color-mix(in srgb, var(--agent) 70%, #000);
    font-weight: 500;
    overflow-wrap: anywhere;
    animation: s-launch-scene-type 0.8s 0.45s steps(18, end) both;
  }
  &__thinking {
    align-self: flex-start;
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--scene-soft);
    color: rgba(var(--v-theme-on-surface), 0.66);
    font-size: 11px;
    animation: s-launch-scene-rise 0.35s 1.2s ease-out both;
  }
  &__link {
    position: relative;
    height: 64px;
    display: grid;
    align-items: center;
    // Only the line itself: the lock badge holds an icon of its own.
    > svg {
      width: 100%;
      height: 24px;
    }
  }
  &__link-line {
    stroke: var(--scene-line);
    stroke-dasharray: 0.05 0.06;
    .is-on & {
      stroke: var(--agent);
      stroke-dasharray: 1;
      animation: s-launch-scene-draw 0.6s 1s ease-out both;
    }
  }
  &__packet {
    position: absolute;
    top: 50%;
    inset-inline-start: 0;
    width: 10px;
    height: 10px;
    margin-top: -5px;
    border-radius: 50%;
    background: var(--agent);
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--agent) 18%, transparent);
    opacity: 0;
    .is-on & {
      animation: s-launch-scene-travel 1s 1.4s ease-in-out both;
    }
  }
  &__lock {
    position: absolute;
    top: 0;
    inset-inline: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    font-size: 10.5px;
    font-weight: 600;
    white-space: nowrap;
    color: rgba(var(--v-theme-on-surface), 0.66);
    --lp-accent: var(--agent);
    animation: s-launch-scene-rise 0.35s 1.1s ease-out both;
  }
  &__tools-head {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    img,
    .s-launch-scene__initial {
      flex: none;
      width: 24px;
      height: 24px;
      border-radius: 7px;
      font-size: 12px;
      object-fit: cover;
    }
    strong {
      min-width: 0;
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }
  &__tool {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 5px 8px;
    border-radius: 9px;
    background: var(--scene-soft);
    color: rgba(var(--v-theme-on-surface), 0.6);
    --lp-accent: rgba(var(--v-theme-on-surface), 0.4);
    > span {
      flex: 1;
      min-width: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    > svg {
      flex: none;
      width: 14px;
      height: 14px;
      opacity: 0;
    }
    .is-on & {
      color: rgb(var(--v-theme-on-surface));
      background: color-mix(in srgb, var(--lp-paid, #17a05d) 9%, transparent);
      --lp-accent: var(--lp-paid, #17a05d);
      animation: s-launch-scene-light 0.4s calc(2s + var(--tool-i) * 0.2s)
        ease-out both;
      > svg {
        opacity: 1;
      }
      path {
        stroke: var(--lp-paid, #17a05d);
        stroke-width: 3;
        stroke-dasharray: 1;
        animation: s-launch-scene-draw 0.35s calc(2.15s + var(--tool-i) * 0.2s)
          ease-out both;
      }
    }
  }
  &__state {
    grid-column: 1 / -1;
    justify-self: center;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 4px 12px;
    border-radius: 999px;
    border: 1px solid var(--scene-border);
    font-weight: 600;
    animation: s-launch-scene-rise 0.4s 3s ease-out both;
    i {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--scene-line);
    }
    .is-on & i {
      background: var(--lp-paid, #17a05d);
      box-shadow: 0 0 0 3px
        color-mix(in srgb, var(--lp-paid, #17a05d) 20%, transparent);
    }
  }
  // Narrow pictures: chat above the store, the link running down between them.
  @container scene (max-width: 400px) {
    &__agent {
      grid-template-columns: minmax(0, 1fr);
      gap: 0;
    }
    &__link {
      height: 52px;
      > svg {
        width: 52px;
        justify-self: center;
        transform: rotate(90deg);
      }
    }
    &__packet {
      inset-inline-start: calc(50% - 5px);
      top: 0;
      margin-top: 0;
    }
    .is-on &__packet {
      animation-name: s-launch-scene-drop;
    }
    &__lock {
      top: 50%;
      inset-inline: calc(50% + 18px) auto;
      justify-content: flex-start;
      margin-top: -8px;
    }
    &__state {
      margin-top: 14px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    &__chat,
    &__bubble,
    &__thinking,
    &__link-line,
    &__lock,
    &__tool,
    &__tool path,
    &__state {
      animation: none !important;
    }
    &__packet {
      display: none;
    }
  }
}
.v-locale--is-rtl .s-launch-scene__arrow,
.v-locale--is-rtl .s-launch-scene__path,
.v-locale--is-rtl .s-launch-scene__note svg {
  transform: scaleX(-1);
}
// Right-to-left text is typed from the right.
.v-locale--is-rtl .s-launch-scene__bubble {
  border-radius: 12px 12px 12px 4px;
  animation-name: s-launch-scene-type-rtl;
}
// Photos and real colors keep their look in the inverted dark window.
.smart-invert .s-launch-scene img,
.smart-invert .s-launch-scene__colors i {
  filter: invert(1);
}
@keyframes s-launch-scene-rise {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@keyframes s-launch-scene-type {
  from {
    clip-path: inset(0 100% 0 0);
  }
  to {
    clip-path: inset(0 0 0 0);
  }
}
@keyframes s-launch-scene-type-rtl {
  from {
    clip-path: inset(0 0 0 100%);
  }
  to {
    clip-path: inset(0 0 0 0);
  }
}
@keyframes s-launch-scene-draw {
  from {
    stroke-dashoffset: 1;
  }
  to {
    stroke-dashoffset: 0;
  }
}
@keyframes s-launch-scene-travel {
  0% {
    inset-inline-start: 0;
    opacity: 0;
  }
  12%,
  88% {
    opacity: 1;
  }
  100% {
    inset-inline-start: calc(100% - 10px);
    opacity: 0;
  }
}
@keyframes s-launch-scene-drop {
  0% {
    top: 0;
    opacity: 0;
  }
  12%,
  88% {
    opacity: 1;
  }
  100% {
    top: calc(100% - 10px);
    opacity: 0;
  }
}
@keyframes s-launch-scene-light {
  from {
    background-color: rgba(var(--v-theme-on-surface), 0.05);
  }
  to {
    background-color: color-mix(
      in srgb,
      var(--lp-paid, #17a05d) 9%,
      transparent
    );
  }
}
</style>
