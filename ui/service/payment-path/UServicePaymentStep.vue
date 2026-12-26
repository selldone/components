<template>
  <svg
    class="u-service-payment-step"
    width="100"
    height="88"
    viewBox="0 0 100 88"
    data-flow-anchor
    aria-hidden="true"
    focusable="false"
  >
    <g class="picture">
      <g stroke="var(--step-edge, var(--edge))" stroke-width="1.25" stroke-linejoin="round">
        <path fill="var(--frost)" d="M4 54v6q0 3 4 5l34 17q8 4 16 0l34-17q4-2 4-5v-6L50 35Z" />
        <path fill="var(--platform)" d="M8 49l34-17q8-4 16 0l34 17q8 4 0 8L58 74q-8 4-16 0L8 57q-8-4 0-8Z" />
        <path fill="none" d="M13 60v4m4-2v4m4-2v4m62-6v4" />
      </g>
      <svg
        class="sd-modern-illustration__icon drawing"
        x="7"
        y="4"
        width="86"
        height="66"
        viewBox="0 0 100 76"
        focusable="false"
      >
        <g v-if="step === 'order'">
          <g transform="rotate(-7 40 37)">
            <rect x="17" y="13" width="48" height="47" rx="8" class="ice" />
            <rect x="17" y="10" width="48" height="47" rx="8" class="paper" />
            <path d="M17 25h48M29 6v9M53 6v9" />
            <path class="soft" d="M24 33h4m6 0h4m7 0h4M24 41h4m6 0h4m7 0h4m-25 8h4m6 0h4" />
            <rect x="43" y="29" width="9" height="9" rx="2.5" class="blue" />
            <path d="m45 33 2 2 3-4" class="reverse tick" pathLength="1" />
          </g>
          <g class="rise">
            <path class="blue" d="M55 34h27l3.5 27a4 4 0 0 1-4 4.5h-32a4 4 0 0 1-4-4.5L49 34Z" />
            <path d="M58 34v-4a7 7 0 0 1 14 0v4" />
            <path class="reverse" d="M58 39v2a7 7 0 0 0 14 0v-2" />
            <path class="reverse" opacity=".55" d="M78 40l2 19" />
          </g>
          <path d="M78 13h8m-4-4v8M10 49h.2" class="accent spark" />
        </g>
        <g v-else-if="step === 'full' || step === 'deposit'">
          <g transform="rotate(-13 50 32)">
            <rect x="20" y="10" width="62" height="39" rx="7" class="ice" />
            <path d="M20 20h62v6H20Z" class="ink" />
          </g>
          <g class="rise">
            <rect x="12" y="25" width="65" height="39" rx="7" class="blue" />
            <path d="M49 26Q47 47 76 48M43 26Q42 53 76 54" class="reverse" opacity=".26" />
            <rect x="20" y="34" width="13" height="10" rx="2.5" class="chip" />
            <path d="M24 35v8m5-8v8m-8-4h3m5 0h3" stroke-width="1" class="accent" />
            <path d="M41 35q4 4 0 8m3-10q6 6 0 12M21 55h6m5 0h6m5 0h6" class="reverse" stroke-width="2" />
          </g>
          <g transform="translate(75 52)">
            <circle r="15" class="paper" stroke="var(--paper)" stroke-width="6" />
            <circle r="14" class="paper" />
            <path d="M4-5c-1-3-8-3-8 1 0 5 8 1 8 6 0 4-7 5-9 1M0-9V9" class="accent" stroke-width="2.1" />
          </g>
          <path d="M12 12h8m-4-4v8m73 10h.2" class="accent spark" />
        </g>
        <g v-else-if="step === 'provide'">
          <path d="M20 28h57v33H20Z" class="ice" />
          <rect x="27" y="37" width="17" height="24" rx="2" class="paper" />
          <path d="M39 49v2M14 61h69" />
          <rect x="51" y="37" width="18" height="14" rx="2" class="paper" />
          <path d="m54 45 4-4m0 7 5-5" class="soft" />
          <path class="paper" d="M17 24l6-14h51l6 14v2a6.3 6.3 0 0 1-12.6 0 6.3 6.3 0 0 1-12.6 0 6.3 6.3 0 0 1-12.6 0 6.3 6.3 0 0 1-12.6 0A6.3 6.3 0 0 1 17 26Z" />
          <path class="blue" d="M33 10h10l-.8 16a6.3 6.3 0 0 1-12.6 0v-2Zm21 0h10l3.4 14v2a6.3 6.3 0 0 1-12.6 0Z" />
          <path d="M17 24h63" />
          <circle cx="76" cy="53" r="15" class="blue" stroke-width="4" />
          <path d="m69 53 5 5 9-10" pathLength="1" class="reverse tick" stroke-width="3" />
          <path d="M83 11h8m-4-4v8M9 35h.2" class="accent spark" />
        </g>
        <g v-else-if="step === 'request'">
          <g transform="rotate(-7 40 35)">
            <rect x="21" y="10" width="44" height="54" rx="6" class="ice" />
            <rect x="25" y="14" width="36" height="46" rx="3.5" class="paper" />
            <rect x="33" y="7" width="20" height="9" rx="3" class="blue" />
            <path d="M32 25h20m-20 7h15m-15 7h18m-18 7h10" class="soft" />
          </g>
          <g class="rise">
            <path d="M45 42 89 26 74 66l-8-16Z" class="blue" />
            <path d="M88 27 66 50l-5 10 1.5-12.5Z" class="reverse" />
          </g>
          <path d="M72 12h8m-4-4v8M11 45h.2" class="accent spark" />
        </g>
        <g v-else-if="step === 'agree'">
          <path d="M9 15h43a6 6 0 0 1 6 6v17a6 6 0 0 1-6 6H32L21 53v-9h-5a7 7 0 0 1-7-7Z" class="paper" />
          <path d="M18 25h20m-20 8h12" class="soft" />
          <g class="rise">
            <path d="M44 28h39q7 0 7 7v17q0 7-7 7h-5v8l-11-8H44q-7 0-7-7V35q0-7 7-7Z" class="blue" />
            <path d="m54 44 6 6 12-13" pathLength="1" class="reverse tick" stroke-width="3" />
          </g>
          <path d="M69 12h8m-4-4v8M25 62h.2" class="accent spark" />
        </g>
        <g v-else-if="step === 'estimate'">
          <g transform="rotate(-8 44 35)">
            <path d="M20 10h32l14 14v38H20Z" class="paper" />
            <path d="M52 10v14h14M28 27h13m-13 9h20m-20 8h16m-16 8h12" class="soft" />
          </g>
          <g class="rise">
            <rect x="46" y="22" width="37" height="45" rx="6" class="blue" />
            <rect x="52" y="28" width="25" height="10" rx="2" class="chip" />
            <path class="reverse" d="M54 46h2m7 0h2m7 0h2m-20 7h2m7 0h2m8 0v7m-19 0h2m7 0h2" stroke-width="3" />
          </g>
          <path d="M71 10h8m-4-4v8M9 38h.2" class="accent spark" />
        </g>
        <g v-else-if="step === 'bills' || step === 'balance'">
          <g transform="rotate(-13 42 36)">
            <rect x="21" y="10" width="40" height="51" rx="5" class="ice" />
            <path d="M28 19h24m-24 8h18m-18 8h24m-24 8h12" class="soft" />
          </g>
          <g class="rise">
            <path d="M39 14h41v52l-7-4-7 4-7-4-7 4-7-4-6 4Z" class="paper" />
            <path class="soft" d="M46 39h25m-25 6h13m8 0h5" />
            <path class="accent" d="M62 23c-3-3-8-1-6 2 2 2 7 1 6 5-1 3-6 2-7 0m4-10v14M46 54h26" stroke-width="2" />
          </g>
          <path d="M84 9h8m-4-4v8M10 49h.2" class="accent spark" />
        </g>
        <g v-else-if="step === 'confirm' || step === 'cancel' || step === 'no_show'">
          <rect x="18" y="14" width="62" height="48" rx="8" class="paper" />
          <path d="M18 29h62m-48-9V9m34 11V9" />
          <path d="M27 38h4m7 0h4m7 0h4m-26 9h4m7 0h4m7 0h4m-26 8h4m7 0h4" class="soft" stroke-width="3" />
          <g v-if="step === 'confirm'">
            <path d="M60 38h4" class="soft" stroke-width="3" />
            <circle cx="72" cy="51" r="17" class="blue" stroke-width="4" />
            <path d="m64 51 6 6 10-12" class="reverse tick" pathLength="1" stroke-width="3" />
            <path d="M7 28h6m-3-3v6m76-16h.2" class="accent spark" />
          </g>
          <g v-else>
            <circle cx="72" cy="51" r="17" class="ink" stroke-width="4" />
            <path d="m66 45 12 12m0-12-12 12" class="reverse tick" pathLength="1" stroke-width="3" />
          </g>
        </g>
        <g v-else-if="step === 'refund'">
          <rect x="21" y="19" width="63" height="41" rx="7" class="ice" />
          <path class="ink" d="M21 28h63v7H21Z" />
          <path d="M61 49h11" />
          <circle cx="31" cy="51" r="18" class="blue" stroke-width="4" />
          <path d="m28 42-6 6 6 6m-6-6h13a5 5 0 0 1 0 10h-2" class="reverse tick" pathLength="1" stroke-width="2.3" />
        </g>
      </svg>
    </g>
  </svg>
</template>

<script setup lang="ts">
defineProps<{ step: string }>();
</script>

<style scoped lang="scss">
.u-service-payment-step {
  --sd-modern-illustration-accent-rgb: 23, 105, 230;
  --sd-modern-illustration-highlight-rgb: 9, 100, 226;
  --paper: rgb(var(--v-theme-surface));
  --detail: #252f40;
  --muted: #8fa4bf;
  --frost: #e8f2ff;
  --platform: #f5f9ff;
  --edge: #b6d2fb;
  display: block;
  flex: none;
  overflow: visible;
  pointer-events: none;

  .drawing {
    color: var(--detail);
    fill: none;
    stroke: currentColor;
    stroke-width: 1.75;
    stroke-linecap: round;
    stroke-linejoin: round;
    overflow: visible;
  }

  .paper { fill: var(--paper); }
  .ice { fill: var(--frost); }
  .blue {
    fill: rgb(var(--sd-modern-illustration-accent-rgb));
    stroke: rgb(var(--sd-modern-illustration-accent-rgb));
  }
  .ink { fill: var(--detail); }
  .chip { fill: white; stroke: white; }
  .soft { stroke: var(--muted); }
  .accent { stroke: rgb(var(--sd-modern-illustration-highlight-rgb)); }
  .reverse { stroke: white; }
  circle.blue, circle.ink, .ink + .reverse { stroke: var(--paper); }
}

.v-theme--dark .u-service-payment-step,
.smart-invert .s--card-window-content .u-service-payment-step {
  --sd-modern-illustration-accent-rgb: 41, 109, 215;
  --sd-modern-illustration-highlight-rgb: 116, 175, 255;
  --paper: #1b1d22;
  --detail: #e3ebfa;
  --muted: #8999b7;
  --frost: #273950;
  --platform: #1d293b;
  --edge: #3f669c;
}

.smart-invert .s--card-window-content .u-service-payment-step {
  filter: invert(1);
}

@media (prefers-reduced-motion: no-preference) {
  // Animate inside the measured SVG so the path endpoints remain stationary.
  .api-doc-content__flow--play .u-service-payment-step {
    .picture { animation: arrive 0.52s ease-out var(--step-delay, 0s) both; }
    .rise { animation: receive 0.45s ease-out var(--step-delay, 0s) both; }
    .tick {
      stroke-dasharray: 1;
      animation: sign 0.39s ease-out var(--step-delay, 0s) both;
    }
    .spark {
      transform-box: fill-box;
      transform-origin: center;
      animation: shine 0.55s ease-out var(--step-delay, 0s) both;
    }
  }
}

@keyframes arrive {
  0% { transform: translateY(2px); opacity: 0.65; }
  50% { transform: translateY(-2px); opacity: 1; }
  100% { transform: none; opacity: 1; }
}
@keyframes receive {
  from { transform: translateY(-5px); opacity: 0.28; }
  to { transform: none; opacity: 1; }
}
@keyframes sign {
  from { stroke-dashoffset: 1; }
  to { stroke-dashoffset: 0; }
}
@keyframes shine {
  0% { opacity: 0; }
  70% { opacity: 1; transform: scale(1.12); }
  100% { opacity: 1; transform: scale(1); }
}
</style>
