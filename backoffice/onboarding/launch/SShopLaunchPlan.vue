<template>
  <div class="s-launch-plan text-start">
    <!-- ▃▃▃▃▃▃▃▃▃▃ Progress by stage, the goal and the fast track ▃▃▃▃▃▃▃▃▃▃ -->
    <section
      class="sd-modern-widget s-launch-plan__hero"
      :aria-label="$t('onboarding.modern.plan.eyebrow')"
    >
      <div class="s-launch-plan__hero-main">
        <div class="s-launch-plan__hero-head">
          <div class="s-launch-plan__heading">
            <p class="s-launch-plan__eyebrow">
              {{ $t("onboarding.modern.plan.eyebrow") }}
            </p>
            <h2>{{ progress_text }}</h2>
            <p class="s-launch-plan__muted">
              {{
                $t(
                  next_step
                    ? "onboarding.modern.plan.progress_note"
                    : "onboarding.modern.plan.all_done",
                )
              }}
            </p>
          </div>
          <div
            class="s-launch-plan__goal-pill"
            :title="
              signals.sales
                ? $t('onboarding.modern.plan.goal_reached')
                : undefined
            "
          >
            <!-- One round holder: the receipt draws, its gold spark pops, the circle glows once. -->
            <span class="s-launch-plan__goal-icon"
              ><s-launch-plan-icon glyph="sale" :size="20" draw /><span
                v-if="signals.sales"
                class="s-launch-plan__check"
                aria-hidden="true"
                ><svg viewBox="0 0 24 24" width="10" height="10">
                  <path
                    d="M5.5 12.5l4.2 4.2 8.8-9.2"
                    pathLength="1"
                  /></svg></span
            ></span>
            <span class="d-sr-only"
              >{{ $t("onboarding.modern.plan.goal_label") }}:
            </span>
            <strong>{{ $t("onboarding.modern.plan.goal") }}</strong>
            <span v-if="signals.sales" class="d-sr-only">{{
              $t("onboarding.modern.plan.goal_reached")
            }}</span>
          </div>
        </div>

        <!-- Every stage gets the same column: label, its own bar, then its steps. -->
        <div class="s-launch-plan__track">
          <div
            v-for="stage in stages"
            :key="stage.id"
            class="s-launch-plan__track-stage"
            :style="{ '--lp-accent': stage.color }"
          >
            <span class="s-launch-plan__stage-label"
              ><i aria-hidden="true" /><span
                class="s-launch-plan__stage-name"
                >{{ $t("onboarding.modern.plan.stages." + stage.id) }}</span
              ><span class="s-launch-plan__stage-count"
                >{{ stage.done }}/{{ stage.steps.length }}</span
              ></span
            >
            <span class="s-launch-plan__stage-bar" aria-hidden="true"
              ><i :style="{ width: stage.pct + '%' }"
            /></span>
            <div class="s-launch-plan__nodes">
              <button
                v-for="step in stage.steps"
                :key="step.id"
                type="button"
                class="s-launch-plan__node"
                :class="{
                  'is-done': step.complete === true,
                  'is-selected': tab === step.id,
                  'is-next': next_step?.id === step.id,
                }"
                :style="{ '--lp-i': step.number }"
                :aria-label="stepLabel(step)"
                :aria-current="tab === step.id ? 'step' : undefined"
                :title="stepTitle(step)"
                @click="openStep(step.id)"
              >
                <s-launch-plan-icon :glyph="step.glyph" :size="18" />
                <span
                  v-if="step.complete === true"
                  class="s-launch-plan__check"
                  aria-hidden="true"
                  ><svg viewBox="0 0 24 24" width="10" height="10">
                    <path d="M5.5 12.5l4.2 4.2 8.8-9.2" pathLength="1" /></svg
                ></span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Fast track: a compact dark card at its natural height, its own calm buttons. -->
      <aside
        v-if="next_step"
        class="s-launch-plan__next"
        :aria-label="
          $t('onboarding.modern.plan.next_up', { step: next_step.number })
        "
        :style="{ '--lp-accent': stageColor(next_step.stage) }"
      >
        <div class="s-launch-plan__next-title">
          <span class="s-launch-plan__tile s-launch-plan__tile--next"
            ><s-launch-plan-icon :glyph="next_step.glyph" :size="22"
          /></span>
          <div>
            <p class="s-launch-plan__next-eyebrow">
              <i aria-hidden="true" />{{
                $t("onboarding.modern.plan.next_up", {
                  step: next_step.number,
                })
              }}
            </p>
            <strong>{{ stepTitle(next_step) }}</strong>
            <span
              >{{ $t("onboarding.modern.plan.stages." + next_step.stage) }} ·
              {{
                $t("onboarding.modern.plan.about", {
                  time: stepText(next_step, "time"),
                })
              }}</span
            >
          </div>
        </div>
        <v-btn
          v-if="next_step.editor"
          class="sd-modern-button s-launch-plan__next-primary"
          variant="flat"
          block
          @click="startStep(next_step)"
          >{{ $t("onboarding.modern.plan.set_up_here")
          }}<v-icon end size="18" class="flip-rtl">arrow_forward</v-icon></v-btn
        >
        <v-btn
          v-else
          v-bind="linkTarget(next_step.links[0])"
          class="sd-modern-button s-launch-plan__next-primary"
          variant="flat"
          block
          >{{ $t("onboarding.modern.plan.links." + next_step.links[0].key)
          }}<v-icon end size="18">north_east</v-icon></v-btn
        >
        <div class="s-launch-plan__next-actions">
          <a
            v-if="next_step.id !== 'ai'"
            class="s-launch-plan__next-link"
            v-bind="linkTarget({ to: packages_route })"
            >{{ $t("onboarding.modern.plan.expert_short")
            }}<v-icon size="14" aria-hidden="true">north_east</v-icon></a
          >
          <button
            type="button"
            class="s-launch-plan__next-copy"
            :class="{ 'is-copied': copied('hero', next_step) }"
            :aria-label="copyLabel(next_step, 'hero')"
            @click="copyPrompt(next_step, 'hero')"
          >
            <v-icon
              v-if="copied('hero', next_step)"
              size="18"
              aria-hidden="true"
              >check</v-icon
            ><s-launch-plan-icon v-else glyph="prompt" :size="18" /><v-tooltip
              activator="parent"
              location="top"
              content-class="sd-modern-tooltip"
              >{{ copyLabel(next_step, "hero") }}</v-tooltip
            >
          </button>
        </div>
      </aside>
      <aside v-else class="s-launch-plan__next s-launch-plan__next--done">
        <p class="s-launch-plan__next-eyebrow">
          <i aria-hidden="true" />{{ $t("onboarding.modern.plan.goal_label") }}
        </p>
        <strong>{{ $t("onboarding.modern.plan.all_done") }}</strong>
        <v-btn
          :href="store_url"
          target="_blank"
          rel="noopener noreferrer"
          class="sd-modern-button s-launch-plan__next-primary"
          variant="flat"
          block
          >{{ $t("onboarding.modern.plan.links.open_store")
          }}<v-icon end size="18">north_east</v-icon></v-btn
        >
      </aside>
    </section>

    <!-- ▃▃▃▃▃▃▃▃▃▃ Steps and the selected step ▃▃▃▃▃▃▃▃▃▃ -->
    <section class="sd-modern-widget s-launch-plan__workspace">
      <nav
        class="s-launch-plan__rail"
        :aria-label="$t('onboarding.modern.plan.eyebrow')"
      >
        <template v-for="stage in stages" :key="stage.id">
          <div
            class="s-launch-plan__rail-stage"
            :style="{ '--lp-accent': stage.color }"
          >
            <span
              ><i aria-hidden="true" />{{
                $t("onboarding.modern.plan.stages." + stage.id)
              }}</span
            >
            <span>{{ stage.done }}/{{ stage.steps.length }}</span>
          </div>
          <button
            v-for="step in stage.steps"
            :key="step.id"
            type="button"
            class="s-launch-plan__row sd-modern-clickable-item"
            :class="{ 'is-selected': tab === step.id }"
            :style="{ '--lp-accent': stage.color }"
            :aria-current="tab === step.id ? 'step' : undefined"
            :aria-controls="detail_id"
            @click="openStep(step.id)"
          >
            <span class="s-launch-plan__tile"
              ><s-launch-plan-icon :glyph="step.glyph" :size="20" /><span
                v-if="step.complete === true"
                class="s-launch-plan__check"
                aria-hidden="true"
                ><svg viewBox="0 0 24 24" width="10" height="10">
                  <path
                    d="M5.5 12.5l4.2 4.2 8.8-9.2"
                    pathLength="1"
                  /></svg></span
            ></span>
            <span class="s-launch-plan__row-copy">
              <span class="s-launch-plan__row-title">{{
                stepTitle(step)
              }}</span>
              <span
                class="s-launch-plan__row-meta"
                :class="{
                  'is-done': step.complete === true,
                  'is-next': next_step?.id === step.id,
                }"
                >{{ stepMeta(step) }}</span
              >
            </span>
            <span class="s-launch-plan__row-number">{{ step.number }}</span>
          </button>
        </template>
        <div class="s-launch-plan__rail-extras">
          <button
            v-for="extra in extras"
            :key="extra.id"
            type="button"
            class="s-launch-plan__extra"
            :class="{ 'is-selected': tab === extra.id }"
            :aria-current="tab === extra.id ? 'page' : undefined"
            :aria-controls="detail_id"
            @click="openStep(extra.id)"
          >
            <s-launch-plan-icon :glyph="extra.glyph" :size="18" />{{
              $t("onboarding.modern.plan." + extra.id)
            }}
          </button>
        </div>
      </nav>

      <section
        :id="detail_id"
        ref="detail"
        tabindex="-1"
        class="s-launch-plan__detail"
        :aria-labelledby="detail_id + '-title'"
      >
        <template v-if="selected_step">
          <header
            class="s-launch-plan__detail-header"
            :style="{ '--lp-accent': stageColor(selected_step.stage) }"
          >
            <span class="s-launch-plan__tile s-launch-plan__tile--hero"
              ><s-launch-plan-icon
                :key="selected_step.id"
                :glyph="selected_step.glyph"
                :size="30"
                draw
            /></span>
            <div class="s-launch-plan__detail-copy">
              <p class="s-launch-plan__eyebrow">
                {{
                  $t("onboarding.modern.plan.step_of", {
                    step: selected_step.number,
                    total: steps.length,
                    stage: $t(
                      "onboarding.modern.plan.stages." + selected_step.stage,
                    ),
                  })
                }}
              </p>
              <h3 :id="detail_id + '-title'">{{ stepTitle(selected_step) }}</h3>
              <p class="s-launch-plan__muted">
                {{ stepText(selected_step, "why") }}
              </p>
              <div class="s-launch-plan__chips">
                <span class="s-launch-plan__chip"
                  ><v-icon size="15" aria-hidden="true">schedule</v-icon
                  >{{
                    $t("onboarding.modern.plan.about", {
                      time: stepText(selected_step, "time"),
                    })
                  }}</span
                >
                <span
                  class="s-launch-plan__chip"
                  :class="{
                    's-launch-plan__chip--done':
                      selected_step.complete === true,
                  }"
                  ><v-icon size="15" aria-hidden="true">{{
                    selected_step.complete === true
                      ? "check_circle"
                      : "radio_button_unchecked"
                  }}</v-icon
                  >{{
                    $t("onboarding.modern.plan.done_when", {
                      rule: stepText(selected_step, "rule"),
                    })
                  }}</span
                >
                <span
                  v-if="selected_step.tag"
                  class="s-launch-plan__chip s-launch-plan__chip--tag"
                  >{{
                    $t("onboarding.modern.plan.tags." + selected_step.tag)
                  }}</span
                >
                <!-- A step Selldone can't check is marked right beside its rule. -->
                <template
                  v-if="
                    selected_step.manual &&
                    (selected_step.complete !== true || selected_step.marked)
                  "
                >
                  <span
                    v-if="selected_step.marked"
                    class="s-launch-plan__chip"
                    >{{ $t("onboarding.modern.plan.marked") }}</span
                  >
                  <button
                    type="button"
                    class="s-launch-plan__mark"
                    @click="toggleMark(selected_step.id)"
                  >
                    {{
                      $t(
                        selected_step.marked
                          ? "onboarding.modern.plan.undo"
                          : "onboarding.modern.plan.mark_done",
                      )
                    }}<v-tooltip
                      v-if="!selected_step.marked"
                      activator="parent"
                      location="top"
                      content-class="sd-modern-tooltip"
                      >{{ $t("onboarding.modern.plan.manual_note") }}</v-tooltip
                    >
                  </button>
                </template>
              </div>
            </div>
            <a
              v-if="!selected_step.prompt_only"
              class="s-launch-plan__expert s-launch-plan__expert--wide"
              v-bind="linkTarget({ to: packages_route })"
              >{{ $t("onboarding.modern.plan.expert")
              }}<v-icon size="14" aria-hidden="true">north_east</v-icon></a
            >
          </header>

          <!-- Today: a picture of the step's real state and one plain sentence about it. -->
          <section
            v-if="view"
            class="s-launch-plan__today"
            :style="{ '--lp-accent': stageColor(selected_step.stage) }"
            :aria-label="stepText(selected_step, 'now')"
          >
            <div class="s-launch-plan__today-picture">
              <s-launch-plan-scene :scene="view.scene" />
            </div>
            <div class="s-launch-plan__today-words">
              <p class="s-launch-plan__today-label">
                <i aria-hidden="true" />{{ stepText(selected_step, "now") }}
              </p>
              <h4 dir="auto">{{ view.title }}</h4>
              <p>{{ view.text }}</p>
            </div>
          </section>

          <!-- The path to done: connected points, then the AI agent as the last branch. Step 1's path is the connection guide itself. -->
          <section
            ref="native"
            class="s-launch-plan__path"
            :aria-label="$t('onboarding.modern.plan.path_title')"
          >
            <div v-if="view" class="s-launch-plan__path-head">
              <h4>{{ $t("onboarding.modern.plan.path_title") }}</h4>
              <span>{{
                $t("onboarding.modern.plan.path_progress", pathProgress(view))
              }}</span>
            </div>
            <shop-onboarding-ai-tab
              v-if="selected_step.editor === 'ai'"
              :shop="shop"
              :connection="aiConnection"
              :loading="aiLoading"
              :error="aiError"
              @refresh="$emit('refresh-ai')"
            />
            <ol v-else>
              <li
                v-for="(point, index) in view ? view.nodes : []"
                :key="point.key"
                class="s-launch-plan__point"
                :class="{
                  'is-done': point.done,
                  'is-optional': point.optional,
                }"
              >
                <span class="s-launch-plan__point-mark" aria-hidden="true"
                  ><svg
                    v-if="point.done"
                    viewBox="0 0 24 24"
                    width="14"
                    height="14"
                  >
                    <path d="M5.5 12.5l4.2 4.2 8.8-9.2" /></svg
                  ><template v-else>{{ index + 1 }}</template></span
                >
                <div class="s-launch-plan__point-copy">
                  <strong
                    >{{ point.title
                    }}<span
                      v-if="point.optional"
                      class="s-launch-plan__point-tag"
                      >{{ $t("onboarding.modern.plan.status.optional") }}</span
                    ><span class="d-sr-only">
                      ·
                      {{
                        $t(
                          "onboarding.modern.plan.status." +
                            (point.done ? "done" : "todo"),
                        )
                      }}</span
                    ></strong
                  >
                  <span dir="auto">{{ point.state }}</span>
                </div>
                <a
                  v-if="point.link"
                  class="s-launch-plan__link"
                  v-bind="linkTarget(point.link)"
                  >{{ $t("onboarding.modern.plan.links." + point.link.key)
                  }}<v-icon size="15" aria-hidden="true">north_east</v-icon></a
                >
              </li>
              <li class="s-launch-plan__point s-launch-plan__point--ai">
                <span class="s-launch-plan__point-mark" aria-hidden="true"
                  ><s-launch-plan-icon glyph="prompt" :size="16"
                /></span>
                <div class="s-launch-plan__point-copy">
                  <div class="s-launch-plan__ai-head">
                    <strong>{{
                      $t(
                        view
                          ? "onboarding.modern.plan.ai_branch"
                          : "onboarding.modern.plan.ai",
                      )
                    }}</strong>
                    <span class="s-launch-plan__badge">{{
                      $t("onboarding.modern.plan.fastest")
                    }}</span>
                  </div>
                  <!-- A small icon button copies, so the prompt adds no filled action. -->
                  <div class="s-launch-plan__prompt-box">
                    <p
                      ref="promptText"
                      class="s-launch-plan__prompt"
                      dir="auto"
                    >
                      {{ promptOf(selected_step) }}
                    </p>
                    <v-btn
                      class="s-launch-plan__copy"
                      :class="{ 'is-copied': copied('detail', selected_step) }"
                      icon
                      variant="text"
                      size="small"
                      :aria-label="copyLabel(selected_step)"
                      :loading="
                        copy_state === 'copying' &&
                        copy_key === 'detail:' + selected_step.id
                      "
                      @click="copyPrompt(selected_step, 'detail')"
                      ><v-icon size="18">{{
                        copied("detail", selected_step)
                          ? "check"
                          : "content_copy"
                      }}</v-icon
                      ><v-tooltip
                        activator="parent"
                        location="top"
                        content-class="sd-modern-tooltip"
                        >{{ copyLabel(selected_step) }}</v-tooltip
                      ></v-btn
                    >
                  </div>
                  <p class="s-launch-plan__ai-status" role="status">
                    <template v-if="copy_state === 'failed'">{{
                      $t("onboarding.modern.plan.copy_fallback")
                    }}</template>
                    <template v-else
                      ><i
                        :class="{ 'is-on': signals.ai === true }"
                        aria-hidden="true"
                      />{{
                        $t(
                          signals.ai === true
                            ? "onboarding.modern.plan.ai_connected"
                            : "onboarding.modern.plan.ai_not_connected",
                        )
                      }}<span
                        v-if="copied('detail', selected_step)"
                        class="d-sr-only"
                        >{{ $t("onboarding.modern.plan.copied_ai") }}</span
                      ></template
                    >
                  </p>
                  <p
                    v-if="stepHas(selected_step, 'note')"
                    class="s-launch-plan__note"
                  >
                    {{ stepText(selected_step, "note") }}
                  </p>
                </div>
              </li>
            </ol>
          </section>

          <!-- Phones: the team link moves down here, the header has no room for it. -->
          <a
            v-if="!selected_step.prompt_only"
            class="s-launch-plan__expert s-launch-plan__expert--narrow"
            v-bind="linkTarget({ to: packages_route })"
            >{{ $t("onboarding.modern.plan.expert_short")
            }}<v-icon size="14" aria-hidden="true">north_east</v-icon></a
          >

          <!-- Previous and Next are the same quiet text links. -->
          <footer class="s-launch-plan__pager">
            <button
              v-if="previous_step"
              type="button"
              class="s-launch-plan__pager-link"
              @click="openStep(previous_step.id)"
            >
              <v-icon size="16" class="flip-rtl" aria-hidden="true"
                >arrow_back</v-icon
              ><span class="s-launch-plan__pager-full">{{
                $t("onboarding.modern.plan.previous", {
                  step: stepTitle(previous_step),
                })
              }}</span
              ><span class="s-launch-plan__pager-short">{{
                $t("onboarding.modern.plan.previous_short")
              }}</span>
            </button>
            <span v-else />
            <span class="s-launch-plan__pager-position">{{
              $t("onboarding.modern.plan.position", {
                step: selected_step.number,
                total: steps.length,
              })
            }}</span>
            <button
              v-if="following_step"
              type="button"
              class="s-launch-plan__pager-link"
              @click="openStep(following_step.id)"
            >
              <span class="s-launch-plan__pager-full">{{
                $t("onboarding.modern.plan.next", {
                  step: stepTitle(following_step),
                })
              }}</span><span class="s-launch-plan__pager-short">{{
                $t("onboarding.modern.plan.next_short")
              }}</span
              ><v-icon size="16" class="flip-rtl" aria-hidden="true"
                >arrow_forward</v-icon
              >
            </button>
            <span v-else />
          </footer>
        </template>

        <template v-else-if="tab === 'migration'">
          <h3 :id="detail_id + '-title'" class="s-launch-plan__extra-title">
            {{ $t("onboarding.modern.plan.migration") }}
          </h3>
          <shop-onboarding-migration-tab
            :shop="shop"
            :time-series="timeSeries"
            modern
          />
        </template>
        <template v-else-if="tab === 'learning'">
          <h3 :id="detail_id + '-title'" class="s-launch-plan__extra-title">
            {{ $t("onboarding.modern.plan.learning") }}
          </h3>
          <slot name="learning" />
        </template>
      </section>
    </section>
  </div>
</template>

<script lang="ts">
import SLaunchPlanIcon from "./SLaunchPlanIcon.vue";
import SLaunchPlanScene from "./SLaunchPlanScene.vue";
import ShopOnboardingAiTab from "../tabs/ShopOnboardingAiTab.vue";
import ShopOnboardingMigrationTab from "../tabs/ShopOnboardingMigrationTab.vue";
import { ShopURLs } from "@selldone/core-js/helper";

// Stage order drives numbering, the journey track and the rail.
const STAGES = [
  { id: "build", steps: ["ai", "model"] },
  { id: "design", steps: ["brand", "layout"] },
  { id: "catalog", steps: ["products", "catalog"] },
  { id: "paid", steps: ["payments", "shipping", "policies"] },
  { id: "launch", steps: ["domain", "test", "launch"] },
];
const PRODUCT_KINDS = [
  "physical",
  "virtual",
  "file",
  "service",
  "subscription",
];

export default {
  name: "SShopLaunchPlan",
  emits: ["refresh-ai"],
  components: {
    SLaunchPlanIcon,
    SLaunchPlanScene,
    ShopOnboardingAiTab,
    ShopOnboardingMigrationTab,
  },
  props: {
    shop: { type: Object, required: true },
    timeSeries: { type: Object, default: null },
    aiConnection: { type: Object, default: null },
    aiLoading: Boolean,
    aiError: Boolean,
  },
  data: () => ({
    tab: null as string | null,
    // Until the user picks a step, keep showing the next one as late data (AI status) arrives.
    follow_next: true,
    marks: [] as string[],
    copy_state: "",
    copy_key: "",
    copy_request: 0,
    disposed: false,
    extras: [
      { id: "migration", glyph: "migrate" },
      { id: "learning", glyph: "learn" },
    ],
  }),
  computed: {
    detail_id() {
      return "shop-launch-plan-" + this.shop.id;
    },
    store_url() {
      return ShopURLs.MainShopUrl(this.shop);
    },
    packages_route() {
      return {
        name: "BPageShopDashboard",
        params: { shop_id: this.shop.id },
        query: { dashboard: "setup-packages" },
      };
    },
    /** Totals from the dashboard time series; checkouts, sales and categories cover the selected period. */
    counts() {
      const total = (keys: string[]) =>
        keys.reduce(
          (sum, key) => sum + (Number(this.timeSeries?.totalOf?.(key)) || 0),
          0,
        );
      const last = this.timeSeries?.lastDayData?.() || {};
      const by_kind = Object.fromEntries(
        PRODUCT_KINDS.map((kind) => [
          kind,
          Number(last["total_products_" + kind]) || 0,
        ]),
      );
      return {
        by_kind,
        products: PRODUCT_KINDS.reduce((sum, kind) => sum + by_kind[kind], 0),
        checkouts: total(PRODUCT_KINDS.map((kind) => `order_${kind}_checkout`)),
        sold: total(PRODUCT_KINDS.map((kind) => `sell_products_${kind}`)),
        categories_added: total(["categories_add"]),
      };
    },
    online_gateways() {
      return (this.shop.shop_gateways || []).filter(
        (item) =>
          item.gateway &&
          !item.gateway.cod &&
          !item.gateway.cash &&
          !item.gateway.dir,
      );
    },
    /** One logo per online provider (Stripe in three currencies shows once). */
    gateway_icons() {
      const seen = new Set();
      return this.online_gateways
        .map((item) => item.gateway)
        .filter(
          (gateway) =>
            gateway.icon && !seen.has(gateway.icon) && seen.add(gateway.icon),
        );
    },
    layout_summary() {
      const summary = this.shop.layout_summary;
      if (!summary) return null;
      const mode = summary.effective_mode || summary.mode;
      return {
        name: summary.name || this.$t("domain_layouts.default_tab"),
        image_url: summary.image_url,
        label:
          this.$t("domain_layouts." + mode) +
          (summary.version ? " · v" + summary.version : ""),
      };
    },
    /** Server-backed done checks; undefined means the step has no automatic check. */
    signals() {
      const shop = this.shop;
      const connections = this.aiConnection?.active_connections;
      const layout =
        shop.layout_summary?.effective_mode || shop.layout_summary?.mode;
      return {
        ai:
          Number.isInteger(connections) && connections >= 0
            ? connections > 0
            : null,
        model: !!shop.model,
        brand: !!shop.theme && Object.keys(shop.theme).length > 0,
        layout: !!layout && layout !== "standard",
        products: this.counts.products > 0,
        payments: this.online_gateways.length > 0,
        shipping: !!shop.warehouse?.location,
        domain: (shop.domains || []).some((domain) => domain.enable),
        // Period-bound: the dashboard only loads the selected date range.
        test: this.counts.checkouts > 0,
        sales: this.counts.sold > 0,
      };
    },
    steps() {
      const params = { shop_id: this.shop.id };
      const to = (name: string, query?: object) => ({
        to: { name, params, ...(query ? { query } : {}) },
      });
      // editor: the setup editor embedded under "Set it up here"; only the AI connection guide stays, because connecting is the step.
      const definitions = {
        ai: {
          editor: "ai",
          // Connecting is done in the embedded guide; the step only offers its first prompt.
          prompt_only: true,
          links: [
            {
              key: "manage_ai",
              ...to("BPageShopDashboard", { dashboard: "ai-agents" }),
            },
          ],
        },
        model: {
          links: [
            { key: "business_model", ...to("BPageShopSettingBusinessModel") },
          ],
        },
        brand: {
          links: [
            { key: "store_info", ...to("BPageShopSettingInfo") },
            { key: "theme", ...to("BPageShopSettingTheme") },
          ],
        },
        layout: {
          optional: true,
          manual: true,
          tag: "free_layout",
          links: [
            {
              key: "layout",
              ...to("BPageShopSettingDomain", { tab: "layout" }),
            },
          ],
        },
        products: {
          links: [{ key: "products", ...to("BPageShopProductsList") }],
        },
        catalog: {
          optional: true,
          manual: true,
          tag: "optional",
          links: [
            { key: "categories", ...to("BPageShopClassificationCategories") },
          ],
        },
        payments: {
          links: [
            { key: "gateways", ...to("BPageShopFinanceGateways") },
            { key: "currencies", ...to("BPageShopFinanceExchange") },
          ],
        },
        shipping: {
          links: [
            { key: "warehouse", ...to("BPageShopLogisticWarehouse") },
            { key: "shipping", ...to("BPageShopLogisticShipping") },
          ],
        },
        policies: {
          manual: true,
          links: [
            { key: "terms", ...to("BPageShopPagesTerms") },
            { key: "privacy", ...to("BPageShopPagesPrivacy") },
          ],
        },
        domain: {
          tag: "recommended",
          links: [{ key: "domain", ...to("BPageShopSettingDomain") }],
        },
        test: {
          manual: true,
          links: [
            { key: "open_store", href: this.store_url },
            { key: "orders", ...to("BPageShopOrdersPhysical") },
          ],
        },
        launch: {
          manual: true,
          links: [
            { key: "visibility", ...to("BPageShopSettingAccess") },
            { key: "discount", ...to("BPageShopIncentivesDiscountCode") },
          ],
        },
      };
      let number = 0;
      return STAGES.flatMap((stage) =>
        stage.steps.map((id) => {
          const definition = definitions[id];
          const signal = this.signals[id];
          const marked = !!definition.manual && this.marks.includes(id);
          number++;
          return {
            id,
            number,
            stage: stage.id,
            glyph: id,
            ...definition,
            complete:
              signal === true || marked ? true : signal === null ? null : false,
            // A server check overrides a manual mark.
            marked: marked && signal !== true,
          };
        }),
      );
    },
    stages() {
      return STAGES.map((stage) => {
        const steps = this.steps.filter((step) => step.stage === stage.id);
        const done = steps.filter((step) => step.complete === true).length;
        return {
          id: stage.id,
          color: this.stageColor(stage.id),
          steps,
          done,
          pct: Math.round((100 * done) / steps.length),
        };
      });
    },
    required_steps() {
      return this.steps.filter((step) => !step.optional);
    },
    progress_text() {
      return this.$t("onboarding.modern.plan.progress", {
        done: this.required_steps.filter((step) => step.complete === true)
          .length,
        total: this.required_steps.length,
      });
    },
    next_step() {
      return (
        this.required_steps.find((step) => step.complete !== true) ||
        this.steps.find((step) => step.complete !== true) ||
        null
      );
    },
    selected_step() {
      return this.steps.find((step) => step.id === this.tab) || null;
    },
    previous_step() {
      const index = this.steps.indexOf(this.selected_step);
      return index > 0 ? this.steps[index - 1] : null;
    },
    following_step() {
      const index = this.steps.indexOf(this.selected_step);
      return index >= 0 ? this.steps[index + 1] || null : null;
    },
    /**
     * The selected step as the user reads it: a picture of today with one plain sentence,
     * then its path to done. Every value comes from the shop or the time series; at most one
     * link per destination page.
     */
    view() {
      const step = this.selected_step;
      if (!step) return null;
      const shop = this.shop;
      const counts = this.counts;
      const t = (key: string, values = {}) =>
        this.$t("onboarding.modern.plan." + key, values);
      const s = (key: string, values = {}) => this.stepText(step, key, values);
      const num = (value: number) =>
        Number(value).toLocaleString(this.$i18n?.locale);
      const list = (values: string[], max = 3) =>
        values.slice(0, max).join(", ") +
        (values.length > max
          ? " " + t("more", { count: num(values.length - max) })
          : "");
      const option = (code: string) =>
        (shop.options || []).find((item) => item.code === code)?.value;
      const kindName = (kind: string) =>
        this.$t("global.product_types." + kind);
      const link = (key: string) =>
        step.links.find((item) => item.key === key) || null;
      const node = (key: string, state, done: boolean, extra = {}) => ({
        key,
        title: s("nodes." + key),
        state: state === "" || state == null ? t("now.not_set") : state,
        done,
        optional: false,
        link: null,
        ...extra,
      });
      const complete = step.complete === true;

      switch (step.id) {
        case "ai": {
          // Its path is the embedded connection guide: three points are done once an agent is connected.
          const count = this.aiConnection?.active_connections;
          const known = Number.isInteger(count) && count >= 0;
          const on = known && count > 0;
          const name = shop.title || shop.name || "";
          return {
            title: s(
              on
                ? "today_title_on"
                : known
                  ? "today_title_off"
                  : "today_title_unknown",
            ),
            text: this.$t("onboarding.modern.ai.description"),
            scene: {
              type: "agent",
              connected: on,
              apps: ["chatgpt", "claude"].map(
                (app) => "/assets/img/mcp-agents/" + app + ".svg",
              ),
              agent: this.$t("onboarding.modern.ai.your_agent"),
              prompt: this.$t("onboarding.modern.ai.example_prompt"),
              action: this.$t("onboarding.modern.ai.example_action"),
              bridge: "MCP · OAuth",
              store: name,
              logo: shop.icon ? this.getShopImagePath(shop.icon, 64) : "",
              initial: name.charAt(0).toUpperCase(),
              tools: [
                ["products", "products"],
                ["orders", "test"],
                ["content", "policies"],
                ["reports", "reports"],
              ].map(([key, glyph]) => ({
                label: this.$t("onboarding.modern.ai." + key),
                glyph,
              })),
              status: on
                ? t("scene.connected", { count: num(count) })
                : t(known ? "scene.not_connected" : "scene.not_checked"),
            },
            nodes: [],
            progress: { done: on ? 3 : 0, total: 4 },
          };
        }
        case "model": {
          const model = shop.model;
          const name = model
            ? this.$t(`business_model.modern.models.${model}.title`)
            : "";
          const types = (option("types") || [])
            .map((type) => String(type).toLowerCase())
            .filter((kind) => PRODUCT_KINDS.includes(kind));
          // Who sells to whom under each model.
          const roles = {
            dropshipping: ["suppliers", "you", "customers"],
            wholesaler: ["you", "other_stores", "customers"],
            marketplace: ["vendors", "marketplace", "customers"],
            franchise: ["you", "branches", "customers"],
          }[model] || ["you", "customers"];
          const glyphs = {
            you: "model",
            marketplace: "model",
            customers: "expert",
            suppliers: "shipping",
            other_stores: "brand",
            vendors: "brand",
            branches: "brand",
          };
          return {
            title: name || s("today_none_title"),
            text: model
              ? this.$t(`business_model.modern.models.${model}.description`)
              : s("today_none"),
            scene: {
              type: "flow",
              nodes: roles.map((role) => ({
                label: t("scene." + role),
                glyph: glyphs[role],
                you: role === "you" || role === "marketplace",
                empty: !model && role !== "you",
              })),
              note: model === "wholesaler" ? t("scene.ship_direct") : "",
            },
            nodes: [
              node("how", name, !!model, { link: link("business_model") }),
              node("what", list(types.map(kindName), 5), types.length > 0),
            ],
          };
        }
        case "brand": {
          const name = shop.title || shop.name || "";
          const colors = ["color_light", "color_dark", "color_deep_dark"]
            .map((key) => shop.theme?.[key])
            .filter(Boolean);
          return {
            title: name,
            text: s("today"),
            scene: {
              type: "storefront",
              logo: shop.icon ? this.getShopImagePath(shop.icon, 128) : "",
              initial: name.charAt(0).toUpperCase(),
              name,
              colors,
            },
            nodes: [
              node(
                "info",
                s(shop.icon ? "state_logo" : "state_no_logo", { title: name }),
                !!shop.icon,
                { link: link("store_info") },
              ),
              node(
                "colors",
                colors.length
                  ? s("state_colors", { count: num(colors.length) })
                  : "",
                colors.length > 0,
                { link: link("theme") },
              ),
            ],
          };
        }
        case "layout": {
          const summary = this.layout_summary;
          const custom = this.signals.layout;
          return {
            title: custom
              ? s("today_title", { name: summary?.name })
              : s("today_title_standard"),
            text: s(custom ? "today_custom" : "today_standard"),
            scene: {
              type: "layout",
              custom,
              image: summary?.image_url || "",
              current: custom ? summary?.label : t("scene.standard"),
              next: t("scene.own_layout"),
              free: this.$t("onboarding.modern.ai.offer_badge"),
            },
            nodes: [
              node("design", s("design_state"), custom),
              node("review", s("review_state"), custom),
              node(
                "assign",
                s("assign_state", { layout: summary?.label || "" }),
                custom,
                { link: link("layout") },
              ),
            ],
          };
        }
        case "products": {
          const kinds = PRODUCT_KINDS.filter(
            (kind) => counts.by_kind[kind] > 0,
          );
          const count = num(counts.products);
          return {
            title: counts.products
              ? s("today_title", { count })
              : s("today_none_title"),
            text: s(counts.products ? "today" : "today_none"),
            scene: {
              type: "shelf",
              items: kinds.slice(0, 4).map((kind) => ({
                label: kindName(kind),
                count: num(counts.by_kind[kind]),
              })),
            },
            nodes: [
              node(
                "add",
                counts.products ? s("today_title", { count }) : t("now.none"),
                counts.products > 0,
                { link: link("products") },
              ),
            ],
          };
        }
        case "catalog":
          return {
            title: s("today_title", { count: num(counts.products) }),
            text: s("today"),
            scene: {
              type: "flow",
              nodes: [
                {
                  label: s("scene_products", { count: num(counts.products) }),
                  glyph: "products",
                  you: true,
                },
                {
                  label: t("scene.categories"),
                  glyph: "catalog",
                  empty: !complete,
                },
              ],
            },
            nodes: [
              node(
                "group",
                s("group_state", { count: num(counts.categories_added) }),
                complete,
                { link: link("categories") },
              ),
            ],
          };
        case "payments": {
          const online = this.online_gateways.length;
          const offline = (shop.shop_gateways || []).length - online;
          const currencies = shop.currencies || [];
          const shown = this.gateway_icons.slice(0, 3);
          return {
            title: s("today_title", {
              online: num(online),
              offline: num(offline),
            }),
            text: currencies.length
              ? s("today", { count: num(currencies.length) })
              : s("today_none"),
            scene: {
              type: "checkout",
              title: t("scene.pay_with"),
              currencies: list(currencies),
              rows: shown.map((gateway) => ({
                name: gateway.name,
                logo: this.getShopImagePath(gateway.icon),
              })),
              more:
                this.gateway_icons.length > shown.length
                  ? t("more", {
                      count: num(this.gateway_icons.length - shown.length),
                    })
                  : "",
            },
            nodes: [
              node("currencies", list(currencies, 5), currencies.length > 0, {
                link: link("currencies"),
              }),
              node(
                "online",
                online
                  ? s("state_online", { count: num(online) })
                  : t("now.none"),
                online > 0,
                { link: link("gateways") },
              ),
              node(
                "offline",
                offline
                  ? s("state_offline", { count: num(offline) })
                  : t("now.none"),
                offline > 0,
                { optional: true },
              ),
            ],
          };
        }
        case "shipping": {
          const warehouse = shop.warehouse;
          const place = warehouse?.location
            ? [
                warehouse.city,
                warehouse.state_code || warehouse.state,
                warehouse.country,
              ]
                .filter(Boolean)
                .join(", ")
            : "";
          const methods = (shop.transportations || [])
            .filter((item) => item.enable)
            .map((item) =>
              String(item.title || item.type).replace(/\s*\|\s*/g, " · "),
            );
          return {
            title: place
              ? s("today_title", { place, count: num(methods.length) })
              : s("today_none_title"),
            text: place
              ? s("today", { warehouse: warehouse.title || place })
              : s("today_none"),
            scene: {
              type: "route",
              from: place ? warehouse.title || place : t("now.not_set"),
              place,
              to: t("scene.customers"),
              methods: methods.slice(0, 6),
            },
            nodes: [
              node(
                "warehouse",
                place
                  ? [warehouse.title, place].filter(Boolean).join(" · ")
                  : "",
                !!warehouse?.location,
                { link: link("warehouse") },
              ),
              node(
                "delivery",
                methods.length
                  ? s("state_delivery", { count: num(methods.length) })
                  : t("now.none"),
                methods.length > 0,
                { link: link("shipping") },
              ),
            ],
          };
        }
        case "policies": {
          const refund = option("refund_policy");
          const returns = refund?.enable
            ? refund.days
              ? t("now.returns_days", { days: num(Number(refund.days)) })
              : t("now.on")
            : t("now.off");
          return {
            title: s(
              refund?.enable
                ? refund.days
                  ? "today_title_days"
                  : "today_title_on"
                : "today_title_off",
              { days: num(Number(refund?.days)) },
            ),
            text: s("today"),
            scene: {
              type: "rows",
              title: t("scene.policies"),
              rows: [
                {
                  label: t("now.returns"),
                  value: returns,
                  on: !!refund?.enable,
                },
                {
                  label: t("now.gdpr"),
                  value: option("gdpr") ? t("now.on") : t("now.off"),
                  on: !!option("gdpr"),
                },
                { label: t("links.terms"), value: "", on: complete },
                { label: t("links.privacy"), value: "", on: complete },
              ],
            },
            nodes: [
              node("returns", returns, !!refund?.enable),
              node("terms", s("pages_state"), complete, {
                link: link("terms"),
              }),
              node("privacy", s("pages_state"), complete, {
                link: link("privacy"),
              }),
            ],
          };
        }
        case "domain": {
          const domains = shop.domains || [];
          const enabled = domains.filter((domain) => domain.enable);
          return {
            title: enabled[0]?.domain || this.store_url,
            text: s(enabled.length ? "today" : "today_none"),
            scene: {
              type: "rows",
              title: t("scene.addresses"),
              rows: [
                { label: this.store_url, value: t("now.on"), on: true },
                ...domains.slice(0, 3).map((domain) => ({
                  label: domain.domain,
                  value: t(domain.enable ? "now.on" : "now.off"),
                  on: !!domain.enable,
                })),
              ],
            },
            nodes: [
              node(
                "connect",
                domains.length
                  ? t("now.domains_count", {
                      enabled: num(enabled.length),
                      total: num(domains.length),
                    })
                  : t("now.none"),
                enabled.length > 0,
                { link: link("domain") },
              ),
            ],
          };
        }
        case "test": {
          const count = num(counts.checkouts);
          return {
            title: s("today_title", { count }),
            text: s("today"),
            scene: {
              type: "funnel",
              count,
              steps: [
                { label: t("scene.cart"), glyph: "test" },
                { label: t("scene.checkout"), glyph: "payments" },
                { label: t("scene.order"), glyph: "sale" },
              ],
            },
            nodes: [
              node("order", s("today_title", { count }), complete, {
                link: link("open_store"),
              }),
              node("check", s("check_state"), complete, {
                link: link("orders"),
              }),
            ],
          };
        }
        case "launch": {
          const visibility = shop.restriction
            ? this.$t("shop_privacy.nav." + shop.restriction.toLowerCase())
            : "";
          return {
            title: visibility
              ? s("today_title", { visibility })
              : s("today_none_title"),
            text: s("today", { count: num(counts.sold) }),
            scene: {
              type: "live",
              url: this.store_url,
              badge: visibility || t("now.not_set"),
              sold: s("today", { count: num(counts.sold) }),
            },
            nodes: [
              node("open", visibility, shop.restriction === "PUBLIC", {
                link: link("visibility"),
              }),
              node("discount", s("discount_state"), complete, {
                optional: true,
                link: link("discount"),
              }),
            ],
          };
        }
      }
      return null;
    },
  },
  watch: {
    "shop.id": {
      handler() {
        this.loadMarks();
        this.resetCopy();
        this.selectFirstStep();
      },
    },
    "next_step.id"(id) {
      if (this.follow_next && id) this.tab = id;
    },
    // An edited address or an in-app link to `#payments` opens that step.
    "$route.hash"() {
      const id = this.hashStep();
      if (!id || id === this.tab) return;
      this.follow_next = false;
      this.tab = id;
      this.resetCopy();
    },
  },
  created() {
    this.loadMarks();
    this.selectFirstStep();
  },
  mounted() {
    // A shared link lands on its step, not on the hero above it.
    if (this.hashStep())
      this.$nextTick(() =>
        (this.$refs.detail as HTMLElement | undefined)?.scrollIntoView?.({
          block: "nearest",
        }),
      );
  },
  beforeUnmount() {
    this.disposed = true;
    this.resetCopy();
  },
  methods: {
    stageColor(stage: string) {
      return `var(--lp-${stage})`;
    },
    stepText(step, key: string, values = {}) {
      return this.$t(`onboarding.modern.plan.steps.${step.id}.${key}`, values);
    },
    stepHas(step, key: string) {
      const path = `onboarding.modern.plan.steps.${step.id}.${key}`;
      return this.$t(path) !== path;
    },
    stepTitle(step) {
      return this.stepText(step, "title");
    },
    pathProgress(view) {
      return (
        view.progress || {
          done: view.nodes.filter((point) => point.done).length,
          total: view.nodes.length,
        }
      );
    },
    stepMeta(step) {
      const status = (key: string) =>
        this.$t("onboarding.modern.plan.status." + key);
      if (step.complete === true) return status("done");
      const time = this.stepText(step, "time");
      if (step.complete === null) return status("checking");
      if (this.next_step?.id === step.id) return status("next") + " · " + time;
      if (step.optional) return status("optional") + " · " + time;
      return time;
    },
    stepLabel(step) {
      return (
        step.number + ". " + this.stepTitle(step) + " · " + this.stepMeta(step)
      );
    },
    promptOf(step) {
      return this.stepText(step, "prompt", { shop: "#" + this.shop.id });
    },
    linkTarget(link) {
      return link.href
        ? { href: link.href, target: "_blank", rel: "noopener noreferrer" }
        : {
            href: this.$router.resolve(link.to).href,
            target: "_blank",
            rel: "noopener noreferrer",
          };
    },
    copyLabel(step, where = "detail") {
      return this.$t(
        this.copied(where, step)
          ? "onboarding.modern.plan.copied_ai"
          : "onboarding.modern.plan.copy_ai",
      );
    },
    copied(where: string, step) {
      return (
        this.copy_state === "copied" && this.copy_key === where + ":" + step.id
      );
    },
    // The URL hash names the open step (`?dashboard=setup#payments`) so a step can be shared or bookmarked.
    hashStep() {
      const id = (this.$route?.hash || "").slice(1);
      return STAGES.some((stage) => stage.steps.includes(id)) ||
        this.extras.some((extra) => extra.id === id)
        ? id
        : null;
    },
    selectFirstStep() {
      const id = this.hashStep();
      // Without a step in the URL, keep following the next step as late data arrives.
      this.follow_next = !id;
      this.tab = id || this.next_step?.id || "ai";
    },
    openStep(id: string) {
      this.follow_next = false;
      this.tab = id;
      this.resetCopy();
      // Replace, not push: Back should leave the dashboard, not replay every step visited.
      if (this.$route && this.$route.hash !== "#" + id)
        this.$router.replace({ query: this.$route.query, hash: "#" + id });
      this.$nextTick(() => {
        const detail = this.$refs.detail as HTMLElement | undefined;
        detail?.focus({ preventScroll: true });
        detail?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
      });
    },
    startStep(step) {
      this.openStep(step.id);
      this.$nextTick(() => this.scrollToNative());
    },
    scrollToNative() {
      (this.$refs.native as HTMLElement | undefined)?.scrollIntoView?.({
        block: "start",
        behavior: "smooth",
      });
    },
    resetCopy() {
      this.copy_request++;
      this.copy_state = "";
      this.copy_key = "";
    },
    async copyPrompt(step, where: string) {
      if (this.disposed) return;
      const text = this.promptOf(step);
      const request = ++this.copy_request;
      this.copy_key = where + ":" + step.id;
      this.copy_state = "copying";
      try {
        await navigator.clipboard.writeText(text);
        if (!this.disposed && request === this.copy_request)
          this.copy_state = "copied";
      } catch {
        if (this.disposed || request !== this.copy_request) return;
        // Clipboard can be denied: open the step and leave its prompt selected.
        if (this.tab !== step.id) this.tab = step.id;
        this.copy_state = "failed";
        await this.$nextTick();
        if (this.disposed || request !== this.copy_request) return;
        const node = this.$refs.promptText as HTMLElement | undefined;
        const selection = window.getSelection?.();
        if (!node || !selection) return;
        const range = document.createRange();
        range.selectNodeContents(node);
        selection.removeAllRanges();
        selection.addRange(range);
        node.scrollIntoView?.({ block: "nearest" });
      }
    },
    marksKey() {
      return `shop:${this.shop.id}-launch-plan`;
    },
    loadMarks() {
      try {
        const value = JSON.parse(localStorage.getItem(this.marksKey()) || "[]");
        this.marks = Array.isArray(value)
          ? value.filter((id) => typeof id === "string")
          : [];
      } catch {
        this.marks = [];
      }
    },
    toggleMark(id: string) {
      this.marks = this.marks.includes(id)
        ? this.marks.filter((item) => item !== id)
        : [...this.marks, id];
      // shortcut: marks live in this browser only; move them to the shop when the team should share them.
      try {
        localStorage.setItem(this.marksKey(), JSON.stringify(this.marks));
      } catch {
        /* Storage can be blocked; the mark still applies to this visit. */
      }
    },
  },
};
</script>

<style lang="scss" scoped>
// Stage and accent colors as drawn on a light surface.
@mixin lp-palette {
  --lp-build: rgb(88, 101, 242);
  --lp-design: rgb(147, 66, 193);
  --lp-catalog: rgb(232, 147, 12);
  --lp-paid: rgb(23, 160, 93);
  --lp-launch: rgb(240, 86, 107);
  --lp-ai-color: rgb(147, 66, 193);
  --lp-gold-color: rgb(245, 184, 61);
  --lp-primary: rgb(var(--v-theme-primary));
}
$lp-dark: #15171c;

.s-launch-plan {
  @include lp-palette;
  --lp-ink: rgb(var(--v-theme-on-surface));
  --lp-muted: var(--sd-modern-muted, rgba(0, 0, 0, 0.66));
  --lp-border: var(--sd-modern-border, rgba(0, 0, 0, 0.09));
  --lp-soft: rgba(var(--v-theme-on-surface), 0.035);
  display: flex;
  flex-direction: column;
  gap: 20px;
  color: var(--lp-ink);
  font-size: 13.5px;
  line-height: 1.55;

  p {
    margin: 0;
  }
  h2,
  h3,
  h4 {
    font: inherit;
    margin: 0;
  }
  &__muted {
    color: var(--lp-muted);
  }
  &__eyebrow {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--lp-muted);
    &--design {
      color: var(--lp-design);
    }
  }

  /* ─── Tiles, checks and links ─── */
  &__tile {
    position: relative;
    flex: none;
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 11px;
    background: color-mix(in srgb, var(--lp-accent) 13%, transparent);
    &--hero {
      width: 60px;
      height: 60px;
      border-radius: 18px;
    }
  }
  &__check {
    position: absolute;
    inset-inline-end: -4px;
    bottom: -4px;
    display: grid;
    place-items: center;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--lp-paid);
    border: 2px solid rgb(var(--v-theme-surface));
    path {
      fill: none;
      stroke: #fff;
      stroke-width: 3.2;
      stroke-linecap: round;
      stroke-linejoin: round;
      stroke-dasharray: 1;
      animation: s-launch-plan-draw 0.4s calc(0.5s + var(--lp-i, 0) * 60ms)
        ease-out both;
    }
  }
  &__link {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 40px;
    padding: 0 6px;
    border: 0;
    border-radius: 10px;
    background: transparent;
    color: rgb(var(--v-theme-primary));
    font: inherit;
    font-weight: 600;
    text-decoration: none;
    cursor: pointer;
    &:hover {
      background: var(--lp-soft);
    }
  }
  button:focus-visible,
  a:focus-visible,
  &__detail:focus-visible {
    outline: 2px solid rgb(var(--v-theme-primary));
    outline-offset: 2px;
  }

  /* ─── Hero: progress by stage, goal and fast track ─── */
  &__hero {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 24px 32px;
    padding: 28px 32px;
  }
  &__hero-main {
    flex: 999 1 640px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 24px;
    container-type: inline-size;
  }
  &__hero-head {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px 24px;
  }
  &__heading {
    flex: 1 1 320px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
    h2 {
      font-size: 26px;
      font-weight: 600;
      letter-spacing: -0.015em;
      line-height: 1.25;
    }
  }
  // Five equal columns: every stage label, bar and step group lines up.
  &__track {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 16px;
  }
  &__track-stage {
    min-width: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      "label"
      "bar"
      "nodes";
    gap: 10px;
  }
  &__stage-label {
    grid-area: label;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 12px;
    font-weight: 600;
    i {
      flex: none;
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--lp-accent);
    }
  }
  &__stage-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__stage-count {
    flex: none;
    font-weight: 500;
    color: var(--lp-muted);
    font-variant-numeric: tabular-nums;
  }
  &__stage-bar {
    grid-area: bar;
    display: block;
    height: 4px;
    border-radius: 2px;
    background: rgba(var(--v-theme-on-surface), 0.07);
    overflow: hidden;
    i {
      display: block;
      height: 100%;
      border-radius: 2px;
      background: var(--lp-accent);
      transform-origin: left center;
      animation: s-launch-plan-fill 0.9s 0.2s cubic-bezier(0.3, 0, 0.2, 1) both;
    }
  }
  &__nodes {
    grid-area: nodes;
    display: flex;
    gap: 6px;
    padding: 4px;
    border-radius: 999px;
    background: rgba(var(--v-theme-on-surface), 0.045);
  }
  &__node {
    position: relative;
    flex: none;
    display: grid;
    place-items: center;
    width: 34px;
    height: 34px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: rgb(var(--v-theme-surface));
    box-shadow: 0 0 0 1px var(--lp-border);
    color: var(--lp-ink);
    cursor: pointer;
    animation: s-launch-plan-pop 0.35s calc(var(--lp-i) * 60ms)
      cubic-bezier(0.3, 1.3, 0.6, 1) both;
    transition: transform 0.15s;
    &:hover {
      transform: translateY(-1px);
    }
    &.is-done {
      background: color-mix(
        in srgb,
        var(--lp-accent) 15%,
        rgb(var(--v-theme-surface))
      );
      box-shadow: none;
    }
    &.is-next::after {
      content: "";
      position: absolute;
      inset: -3px;
      border-radius: 50%;
      border: 2px solid var(--lp-primary);
      opacity: 0;
      animation: s-launch-plan-ring 1.2s 1.2s ease-out 2;
    }
    &.is-next {
      box-shadow: 0 0 0 2px
        color-mix(in srgb, var(--lp-primary) 35%, transparent);
    }
    &.is-selected {
      box-shadow: 0 0 0 2px var(--lp-primary);
    }
    .s-launch-plan__check {
      inset-inline-end: -3px;
      bottom: -3px;
      width: 15px;
      height: 15px;
    }
  }
  // Too narrow for five columns: one row per stage, step groups share one width.
  @container (max-width: 760px) {
    &__track {
      grid-template-columns: minmax(0, 1fr);
      gap: 14px;
    }
    &__track-stage {
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-areas:
        "label nodes"
        "bar nodes";
      align-items: center;
      gap: 7px 14px;
    }
    &__nodes {
      box-sizing: border-box;
      width: 122px;
    }
  }

  /* Goal: one black pill, one round holder with the sale glyph and its gold accent. */
  &__goal-pill {
    flex: none;
    display: flex;
    align-items: center;
    gap: 10px;
    height: 48px;
    box-sizing: border-box;
    padding-block: 4px;
    padding-inline: 4px 16px;
    border-radius: 999px;
    background: $lp-dark;
    color: #fff;
    white-space: nowrap;
    strong {
      font-size: 13px;
      font-weight: 600;
    }
  }
  &__goal-icon {
    position: relative;
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background-color: rgba(255, 255, 255, 0.12);
    color: #fff;
    --lp-accent: var(--lp-gold-color);
    // The receipt draws after the journey nodes appear; one soft glow ends by 2.8 s.
    --lp-draw-delay: 1s;
    animation: s-launch-plan-glow 1.2s 1.6s ease-in-out;
    .s-launch-plan__check {
      inset-inline-end: -3px;
      bottom: -3px;
      border-color: $lp-dark;
    }
  }

  /* ─── Next up: compact dark fast track, natural height ─── */
  &__next {
    flex: 1 1 300px;
    min-width: 0;
    align-self: flex-start;
    display: flex;
    flex-direction: column;
    gap: 14px;
    box-sizing: border-box;
    padding: 16px;
    border-radius: 20px;
    background: $lp-dark;
    color: #fff;
    --lp-next-muted: rgba(255, 255, 255, 0.64);
    &--done {
      gap: 12px;
      > strong {
        font-size: 15px;
        font-weight: 600;
        line-height: 1.4;
      }
    }
    :is(button, a):focus-visible {
      outline-color: #fff;
    }
    // Same 40 px row as the icon copy button (44 px on phones).
    .s-launch-plan__next-primary {
      height: var(--lp-next-control, 40px);
      min-height: 0;
      padding-block: 0;
    }
  }
  &__tile--next {
    width: 44px;
    height: 44px;
    border-radius: 13px;
    background: color-mix(in srgb, var(--lp-accent) 26%, transparent);
  }
  &__next-eyebrow {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--lp-next-muted);
    i {
      flex: none;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--lp-accent, var(--lp-gold-color));
    }
  }
  &__next-title {
    display: flex;
    align-items: center;
    gap: 12px;
    > div {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    strong {
      font-size: 15px;
      font-weight: 600;
      line-height: 1.3;
    }
    > div > span {
      font-size: 12.5px;
      color: var(--lp-next-muted);
    }
  }
  &__next-primary {
    background: #fff;
    color: $lp-dark;
    font-weight: 600;
  }
  &__next-actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    margin-top: -4px;
  }
  &__next-link,
  &__next-copy {
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 11px;
    cursor: pointer;
    &:hover {
      background: rgba(255, 255, 255, 0.07);
    }
  }
  &__next-link {
    flex: 1;
    gap: 6px;
    min-height: 40px;
    color: var(--lp-next-muted);
    font-size: 13px;
    font-weight: 500;
    text-decoration: none;
    &:hover {
      color: #fff;
    }
  }
  // Icon only, so copying never changes the card's size.
  &__next-copy {
    flex: none;
    width: 40px;
    height: 40px;
    padding: 0;
    border: 1px solid rgba(255, 255, 255, 0.22);
    background: transparent;
    color: #fff;
    --lp-accent: rgb(205, 165, 240);
    &.is-copied {
      color: rgb(61, 214, 140);
      border-color: rgba(61, 214, 140, 0.5);
    }
  }

  /* ─── Workspace ─── */
  &__workspace {
    display: flex;
    flex-wrap: wrap;
    padding: 0 !important;
    overflow: hidden;
  }
  &__rail {
    flex: 1 1 280px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 10px 12px 18px;
    background: var(--lp-soft);
    border-inline-end: 1px solid var(--lp-border);
  }
  &__rail-stage {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 10px 6px;
    font-size: 12px;
    color: var(--lp-muted);
    span:first-child {
      display: flex;
      align-items: center;
      gap: 8px;
      font-weight: 600;
      color: var(--lp-ink);
    }
    i {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--lp-accent);
    }
  }
  &__row {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 46px;
    padding: 6px 10px;
    border: 0;
    border-radius: 12px;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
    &.is-selected {
      background: color-mix(in srgb, var(--lp-primary) 8%, transparent);
      box-shadow: inset 0 0 0 1px
        color-mix(in srgb, var(--lp-primary) 25%, transparent);
    }
    .s-launch-plan__tile {
      width: 32px;
      height: 32px;
      border-radius: 10px;
    }
  }
  &__row-copy {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 1px;
    line-height: 1.35;
  }
  &__row-title {
    font-size: 13.5px;
    font-weight: 500;
  }
  &__row-meta {
    font-size: 12px;
    color: var(--lp-muted);
    &.is-done {
      color: color-mix(in srgb, var(--lp-paid) 75%, #000);
    }
    &.is-next {
      color: rgb(var(--v-theme-primary));
    }
  }
  &__row-number {
    font-size: 11px;
    color: var(--lp-muted);
  }
  &__rail-extras {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 14px 4px 0;
    padding-top: 12px;
    border-top: 1px solid var(--lp-border);
  }
  &__extra {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 40px;
    padding: 0 8px;
    border: 0;
    border-radius: 10px;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
    --lp-accent: rgb(var(--v-theme-primary));
    &:hover,
    &.is-selected {
      background: rgba(var(--v-theme-on-surface), 0.05);
    }
  }

  /* ─── Detail ─── */
  &__detail {
    flex: 999 1 560px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding: 30px 32px 28px;
    // Room above the step when a `#step` link scrolls to it.
    scroll-margin-top: 16px;
  }
  &__detail-header {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 18px;
  }
  &__detail-copy {
    flex: 1 1 320px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
    h3 {
      font-size: 23px;
      font-weight: 600;
      line-height: 1.25;
      letter-spacing: -0.01em;
    }
  }
  &__extra-title {
    font-size: 21px !important;
    font-weight: 600 !important;
  }
  // Plain text facts, never pills that read as buttons.
  &__chips {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 18px;
    margin-top: 2px;
  }
  &__chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12.5px;
    color: var(--lp-muted);
    .v-icon {
      opacity: 0.8;
    }
    &--done .v-icon {
      color: var(--lp-paid);
      opacity: 1;
    }
    &--tag {
      color: color-mix(in srgb, var(--lp-catalog) 60%, #000);
      font-weight: 600;
    }
  }

  /* ─── A step reads top to bottom: today, the AI prompt, then the editor ─── */
  &__mark {
    display: inline-flex;
    align-items: center;
    min-height: 28px;
    margin-inline-start: -8px;
    padding: 0 8px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: rgb(var(--v-theme-primary));
    font: inherit;
    font-size: 12.5px;
    font-weight: 600;
    cursor: pointer;
    &:hover {
      background: var(--lp-soft);
    }
  }
  &__expert {
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 36px;
    padding: 0 10px;
    border-radius: 10px;
    color: var(--lp-muted);
    font-size: 13px;
    font-weight: 500;
    text-decoration: none;
    white-space: nowrap;
    &:hover {
      background: var(--lp-soft);
      color: var(--lp-ink);
    }
    &--narrow {
      display: none;
    }
  }
  // Today: the picture beside one plain sentence, on the page's own white.
  &__today {
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    border: 1px solid var(--lp-border);
    border-radius: 20px;
    background: rgb(var(--v-theme-surface));
    overflow: hidden;
  }
  &__today-picture {
    display: grid;
    place-items: center;
    min-height: 200px;
    box-sizing: border-box;
    padding: 24px;
    border-inline-end: 1px solid var(--lp-border);
  }
  &__today-words {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 8px;
    padding: 24px 26px;
    h4 {
      font-size: 18px;
      font-weight: 600;
      line-height: 1.35;
      overflow-wrap: anywhere;
    }
    > p:last-child {
      font-size: 14px;
      line-height: 1.6;
      color: var(--lp-muted);
    }
  }
  &__today-label {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--lp-muted);
    i {
      flex: none;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--lp-accent);
    }
  }

  // The path to done: points joined by one line, the AI agent as the last branch.
  &__path {
    display: flex;
    flex-direction: column;
    gap: 14px;
    ol {
      margin: 0;
      padding: 0;
      list-style: none;
    }
  }
  &__path-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    h4 {
      font-size: 16px;
      font-weight: 600;
    }
    span {
      font-size: 12.5px;
      color: var(--lp-muted);
    }
  }
  &__point {
    --point-line: rgba(var(--v-theme-on-surface), 0.12);
    position: relative;
    display: grid;
    grid-template-columns: 30px minmax(0, 1fr) auto;
    align-items: start;
    column-gap: 16px;
    padding-bottom: 22px;
    // The connecting line runs from this point to the next.
    &:not(:last-child)::before {
      content: "";
      position: absolute;
      inset-inline-start: 14px;
      top: 32px;
      bottom: 2px;
      width: 2px;
      border-radius: 1px;
      background: var(--point-line);
    }
    &.is-done {
      --point-line: color-mix(in srgb, var(--lp-paid) 45%, transparent);
    }
    &--ai {
      grid-template-columns: 30px minmax(0, 1fr);
      padding-bottom: 0;
    }
    > .s-launch-plan__link {
      margin-top: -2px;
      white-space: nowrap;
    }
  }
  &__point-mark {
    position: relative;
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: rgb(var(--v-theme-surface));
    box-shadow: inset 0 0 0 1.5px rgba(var(--v-theme-on-surface), 0.45);
    font-size: 12px;
    font-weight: 600;
    color: var(--lp-ink);
    path {
      fill: none;
      stroke: #fff;
      stroke-width: 3;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .is-done > & {
      background: var(--lp-paid);
      box-shadow: none;
    }
    .is-optional:not(.is-done) > & {
      box-shadow: inset 0 0 0 1.5px rgba(var(--v-theme-on-surface), 0.2);
      color: var(--lp-muted);
    }
    .s-launch-plan__point--ai > & {
      background: color-mix(in srgb, var(--lp-ai-color) 12%, transparent);
      box-shadow: none;
      --lp-accent: var(--lp-ai-color);
    }
  }
  &__point-copy {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
    padding-top: 4px;
    > strong {
      font-size: 14.5px;
      font-weight: 600;
    }
    > span {
      font-size: 13.5px;
      line-height: 1.5;
      color: var(--lp-muted);
      overflow-wrap: anywhere;
    }
    .s-launch-plan__point--ai & {
      gap: 10px;
    }
  }
  &__point-tag {
    margin-inline-start: 8px;
    font-size: 12px;
    font-weight: 600;
    color: color-mix(in srgb, var(--lp-catalog) 60%, #000);
  }
  &__ai-head {
    display: flex;
    align-items: center;
    gap: 8px;
    strong {
      font-size: 14.5px;
      font-weight: 600;
    }
  }
  &__badge {
    color: color-mix(in srgb, var(--lp-ai-color) 80%, #000);
    font-size: 12px;
    font-weight: 600;
    white-space: nowrap;
  }
  // The prompt with its copy icon in the corner.
  &__prompt-box {
    position: relative;
  }
  &__copy {
    position: absolute !important;
    top: 6px;
    inset-inline-end: 6px;
    color: color-mix(in srgb, var(--lp-ai-color) 80%, #000) !important;
    &.is-copied {
      color: var(--lp-paid) !important;
    }
  }
  &__prompt {
    padding: 12px 14px;
    padding-inline-end: 52px;
    border-radius: 14px;
    border: 1px solid color-mix(in srgb, var(--lp-ai-color) 22%, transparent);
    background: color-mix(
      in srgb,
      var(--lp-ai-color) 4%,
      rgb(var(--v-theme-surface))
    );
    font-size: 13.5px;
    line-height: 1.65;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    user-select: text;
  }
  &__ai-status {
    display: flex;
    align-items: flex-start;
    gap: 7px;
    font-size: 12px;
    color: var(--lp-muted);
    i {
      flex: none;
      width: 7px;
      height: 7px;
      margin-top: 6px;
      border-radius: 50%;
      background: rgba(var(--v-theme-on-surface), 0.3);
      &.is-on {
        background: var(--lp-paid);
      }
    }
  }
  // Vuetify block buttons grow inside flex columns; keep their natural height.
  .v-btn--block {
    flex: 0 0 auto;
  }
  &__note {
    font-size: 12.5px;
    color: var(--lp-muted);
  }
  &__pager {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding-top: 16px;
    border-top: 1px solid var(--lp-border);
  }
  &__pager-link {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    padding: 0 10px;
    border: 0;
    border-radius: 12px;
    background: transparent;
    color: var(--lp-muted);
    font: inherit;
    text-align: start;
    cursor: pointer;
    &:hover {
      background: var(--lp-soft);
      color: var(--lp-ink);
    }
  }
  &__pager-short,
  &__pager-position {
    display: none;
  }
  &__pager-position {
    font-size: 12px;
    color: var(--lp-muted);
    font-variant-numeric: tabular-nums;
  }

  @media (max-width: 700px) {
    &__hero,
    &__detail {
      padding: 20px 16px;
    }
    &__heading h2 {
      font-size: 22px;
    }
    &__track {
      gap: 14px;
    }
    &__next {
      --lp-next-control: 44px;
    }
    &__next-copy {
      width: 44px;
      height: 44px;
    }
    &__next-link {
      min-height: 44px;
    }
    // The hero's step circles switch steps here, so the rail keeps only its extras, below.
    &__rail {
      order: 2;
      flex-basis: 100%;
      padding-top: 4px;
      border-inline-end: 0;
      border-top: 1px solid var(--lp-border);
    }
    &__rail-stage,
    &__row {
      display: none;
    }
    &__rail-extras {
      margin-top: 0;
      padding-top: 4px;
      border-top: 0;
    }
    &__detail-copy {
      flex-basis: 200px;
    }
    // The picture sits above its sentence; a point's link goes under its text.
    &__today {
      grid-template-columns: minmax(0, 1fr);
    }
    &__today-picture {
      min-height: 0;
      padding: 18px 16px;
      border-inline-end: 0;
      border-bottom: 1px solid var(--lp-border);
    }
    &__today-words {
      padding: 16px;
    }
    &__point {
      grid-template-columns: 28px minmax(0, 1fr);
      column-gap: 14px;
      > .s-launch-plan__link {
        grid-column: 2;
        justify-self: start;
        margin: 2px 0 0;
        margin-inline-start: -6px;
      }
    }
    &__copy {
      width: 44px !important;
      height: 44px !important;
      top: 2px;
      inset-inline-end: 2px;
    }
    &__expert--wide {
      display: none;
    }
    &__expert--narrow {
      display: inline-flex;
      justify-content: center;
      min-height: 44px;
      margin-top: -8px;
    }
    &__pager-full {
      display: none;
    }
    &__pager-short,
    &__pager-position {
      display: inline;
    }
    &__link,
    &__extra {
      min-height: 44px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    &__stage-bar i,
    &__node,
    &__node.is-next::after,
    &__check path,
    &__goal-icon {
      animation: none !important;
    }
  }
}
.v-locale--is-rtl .s-launch-plan__stage-bar i {
  transform-origin: right center;
}
// Pre-inverted palette: the dashboard's inverted dark window shows the same hues.
.smart-invert .s-launch-plan {
  --lp-build: rgb(167, 154, 13);
  --lp-design: rgb(108, 189, 62);
  --lp-catalog: rgb(23, 108, 243);
  --lp-paid: rgb(232, 95, 162);
  --lp-launch: rgb(15, 169, 148);
  --lp-ai-color: rgb(108, 189, 62);
  --lp-gold-color: rgb(10, 71, 194);
  --lp-primary: rgb(255, 158, 31);
}
// The dark cards are already dark: counter-invert them and keep their real colors.
.smart-invert .s-launch-plan__next,
.smart-invert .s-launch-plan__goal-pill {
  filter: invert(1);
  // A faint ring keeps them apart from the dark window.
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.14);
  @include lp-palette;
}
.smart-invert .s-launch-plan__link,
.smart-invert .s-launch-plan__mark,
.smart-invert .s-launch-plan__row-meta.is-next {
  filter: invert(1);
  color: color-mix(
    in srgb,
    rgb(var(--v-theme-primary)) 70%,
    rgb(var(--v-theme-surface))
  );
}
@keyframes s-launch-plan-draw {
  from {
    stroke-dashoffset: 1;
  }
  to {
    stroke-dashoffset: 0;
  }
}
@keyframes s-launch-plan-pop {
  from {
    opacity: 0;
    transform: scale(0.4);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
@keyframes s-launch-plan-fill {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}
@keyframes s-launch-plan-ring {
  from {
    opacity: 0.8;
    transform: scale(0.9);
  }
  to {
    opacity: 0;
    transform: scale(1.35);
  }
}
@keyframes s-launch-plan-glow {
  0%,
  100% {
    background-color: rgba(255, 255, 255, 0.12);
  }
  45% {
    background-color: rgba(245, 184, 61, 0.32);
  }
}
</style>
