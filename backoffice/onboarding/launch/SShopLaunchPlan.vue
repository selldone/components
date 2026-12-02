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

          <!-- The free-layout offer lives with the custom layout step. -->
          <section
            v-if="selected_step.id === 'layout'"
            class="s-launch-plan__offer"
            :aria-labelledby="detail_id + '-offer'"
          >
            <div class="s-launch-plan__offer-art" aria-hidden="true">
              <div class="s-launch-plan__offer-window">
                <span class="s-launch-plan__offer-dots"><i /><i /><i /></span>
                <span class="s-launch-plan__offer-hero" />
                <span class="s-launch-plan__offer-grid"><i /><i /><i /></span>
              </div>
              <span class="s-launch-plan__offer-badge">{{
                $t("onboarding.modern.ai.offer_badge")
              }}</span>
              <span class="s-launch-plan__offer-stores"
                ><i v-for="n in 3" :key="n"
                  ><s-launch-plan-icon glyph="brand" :size="14" /></i
              ></span>
            </div>
            <div class="s-launch-plan__offer-copy">
              <p class="s-launch-plan__eyebrow s-launch-plan__eyebrow--design">
                {{ $t("onboarding.modern.ai.offer_eyebrow") }}
              </p>
              <h4 :id="detail_id + '-offer'">
                {{ $t("onboarding.modern.ai.offer_title") }}
              </h4>
              <p>{{ $t("onboarding.modern.ai.offer_body") }}</p>
              <ul class="s-launch-plan__offer-facts">
                <li v-for="fact in offer_facts" :key="fact">
                  <v-icon size="15" aria-hidden="true">check</v-icon
                  >{{ $t("onboarding.modern.ai." + fact) }}
                </li>
              </ul>
              <p class="s-launch-plan__offer-more">
                {{ $t("onboarding.modern.ai.offer_more") }}
                <a
                  class="s-launch-plan__link"
                  href="/premium"
                  target="_blank"
                  rel="noopener noreferrer"
                  >{{ $t("onboarding.modern.ai.offer_premium")
                  }}<v-icon size="14" aria-hidden="true">north_east</v-icon></a
                >
              </p>
            </div>
          </section>

          <!-- Today: the step's real state, with the links that change it. Connecting the agent has no state panel: the step is the guide below. -->
          <section
            v-if="!selected_step.prompt_only"
            class="s-launch-plan__today"
            :aria-label="stepText(selected_step, 'now')"
          >
            <p class="s-launch-plan__today-label">
              {{ stepText(selected_step, "now") }}
            </p>
            <div
              v-if="selected_step.id === 'brand'"
              class="s-launch-plan__identity"
            >
              <img
                v-if="shop.icon"
                class="s-launch-plan__thumb"
                :src="getShopImagePath(shop.icon, 128)"
                alt=""
                width="48"
                height="48"
              />
              <span class="s-launch-plan__identity-copy"
                ><strong dir="auto">{{ shop.title || shop.name }}</strong
                ><span v-if="shop.description" dir="auto">{{
                  shop.description
                }}</span></span
              >
            </div>
            <div
              v-else-if="selected_step.id === 'layout' && layout_summary"
              class="s-launch-plan__identity"
            >
              <img
                v-if="layout_summary.image_url"
                class="s-launch-plan__thumb"
                :src="layout_summary.image_url"
                alt=""
                width="48"
                height="48"
              />
              <span
                v-else
                class="s-launch-plan__tile"
                :style="{ '--lp-accent': stageColor('design') }"
                ><s-launch-plan-icon glyph="layout" :size="20"
              /></span>
              <span class="s-launch-plan__identity-copy"
                ><strong dir="auto">{{ layout_summary.name }}</strong
                ><span>{{ layout_summary.label }}</span></span
              >
            </div>
            <dl v-if="now_facts.length" class="s-launch-plan__facts">
              <div v-for="fact in now_facts" :key="fact.label">
                <dt>{{ fact.label }}</dt>
                <dd :dir="fact.ltr ? 'ltr' : 'auto'">
                  <span
                    v-if="fact.colors"
                    class="s-launch-plan__swatches"
                    aria-hidden="true"
                    ><i
                      v-for="color in fact.colors"
                      :key="color"
                      :style="{ background: color }"
                      :title="color"
                  /></span>
                  <span v-if="fact.logos" class="s-launch-plan__logos"
                    ><img
                      v-for="gateway in fact.logos.slice(0, 5)"
                      :key="gateway.icon"
                      :src="getShopImagePath(gateway.icon)"
                      :alt="gateway.name"
                      :title="gateway.name"
                      width="24"
                      height="24" /></span
                  >{{ fact.value }}
                </dd>
              </div>
            </dl>
            <div class="s-launch-plan__today-links">
              <a
                v-for="link in selected_step.links"
                :key="link.key"
                class="s-launch-plan__link"
                v-bind="linkTarget(link)"
                >{{ $t("onboarding.modern.plan.links." + link.key)
                }}<v-icon size="15" aria-hidden="true">north_east</v-icon></a
              >
            </div>
          </section>

          <!-- The AI prompt: copied by a small icon button, so it adds no filled action. -->
          <section
            class="s-launch-plan__ai"
            :aria-label="$t('onboarding.modern.plan.ai')"
          >
            <div class="s-launch-plan__ai-head">
              <span class="s-launch-plan__ai-icon"
                ><s-launch-plan-icon glyph="prompt" :size="18"
              /></span>
              <strong>{{ $t("onboarding.modern.plan.ai") }}</strong>
              <span class="s-launch-plan__badge">{{
                $t("onboarding.modern.plan.fastest")
              }}</span>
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
                  copied("detail", selected_step) ? "check" : "content_copy"
                }}</v-icon
                ><v-tooltip
                  activator="parent"
                  location="top"
                  content-class="sd-modern-tooltip"
                  >{{ copyLabel(selected_step) }}</v-tooltip
                ></v-btn
              >
            </div>
            <p ref="promptText" class="s-launch-plan__prompt" dir="auto">
              {{ promptOf(selected_step) }}
            </p>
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
          </section>
          <p v-if="stepHas(selected_step, 'note')" class="s-launch-plan__note">
            {{ stepText(selected_step, "note") }}
          </p>

          <section
            v-if="selected_step.editor"
            ref="native"
            class="s-launch-plan__native"
            :aria-label="$t('onboarding.modern.plan.set_up_here')"
          >
            <h4>{{ $t("onboarding.modern.plan.set_up_here") }}</h4>
            <shop-onboarding-ai-tab
              v-if="selected_step.editor === 'ai'"
              :shop="shop"
              :connection="aiConnection"
              :loading="aiLoading"
              :error="aiError"
              @refresh="$emit('refresh-ai')"
            />
            <s-shop-onboarding-customization
              v-else-if="selected_step.editor === 'customization'"
              :shop="shop"
              :time-series="timeSeries"
              modern
              @ai-build="(path, event) => $emit('ai-build', path, event)"
            />
            <shop-onboarding-setup-business-tab
              v-else-if="selected_step.editor === 'business'"
              :shop="shop"
              :time-series="timeSeries"
              modern
            />
            <shop-onboarding-product-tab
              v-else-if="selected_step.editor === 'products'"
              :shop="shop"
              :time-series="timeSeries"
              modern
            />
            <shop-onboarding-shipping-tab
              v-else-if="selected_step.editor === 'shipping'"
              :shop="shop"
              :time-series="timeSeries"
              modern
            />
            <shop-onboarding-domain-tab
              v-else-if="selected_step.editor === 'domain'"
              :shop="shop"
              :time-series="timeSeries"
              modern
            />
            <shop-onboarding-payment-tab
              v-else-if="selected_step.editor === 'payments'"
              :shop="shop"
              :time-series="timeSeries"
              modern
            />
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
import ShopOnboardingAiTab from "../tabs/ShopOnboardingAiTab.vue";
import SShopOnboardingCustomization from "../customization/SShopOnboardingCustomization.vue";
import ShopOnboardingSetupBusinessTab from "../tabs/ShopOnboardingSetupBusinessTab.vue";
import ShopOnboardingProductTab from "../tabs/ShopOnboardingProductTab.vue";
import ShopOnboardingShippingTab from "../tabs/ShopOnboardingShippingTab.vue";
import ShopOnboardingDomainTab from "../tabs/ShopOnboardingDomainTab.vue";
import ShopOnboardingPaymentTab from "../tabs/ShopOnboardingPaymentTab.vue";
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
  emits: ["ai-build", "refresh-ai"],
  components: {
    SLaunchPlanIcon,
    ShopOnboardingAiTab,
    SShopOnboardingCustomization,
    ShopOnboardingSetupBusinessTab,
    ShopOnboardingProductTab,
    ShopOnboardingShippingTab,
    ShopOnboardingDomainTab,
    ShopOnboardingPaymentTab,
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
    offer_facts: ["offer_layout", "offer_stores", "offer_hosting"],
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
      // editor: the existing setup editor embedded under "Set it up here".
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
          editor: "business",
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
          editor: "customization",
          tag: "free_layout",
          links: [
            {
              key: "layout",
              ...to("BPageShopSettingDomain", { tab: "layout" }),
            },
          ],
        },
        products: {
          editor: "products",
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
          editor: "payments",
          links: [
            { key: "gateways", ...to("BPageShopFinanceGateways") },
            { key: "currencies", ...to("BPageShopFinanceExchange") },
          ],
        },
        shipping: {
          editor: "shipping",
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
          editor: "domain",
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
    /** The selected step's current state, read from the shop and the time series. */
    now_facts() {
      const step = this.selected_step;
      if (!step) return [];
      const shop = this.shop;
      const counts = this.counts;
      const t = (key: string, values = {}) =>
        this.$t("onboarding.modern.plan.now." + key, values);
      const num = (value: number) => value.toLocaleString(this.$i18n?.locale);
      const fact = (key: string, value, extra = {}) => ({
        label: t(key),
        value:
          value === "" || value == null
            ? t("not_set")
            : typeof value === "number"
              ? num(value)
              : String(value),
        ...extra,
      });
      const list = (values: string[], max = 5) =>
        values.slice(0, max).join(", ") +
        (values.length > max ? " +" + (values.length - max) : "");
      const option = (code: string) =>
        (shop.options || []).find((item) => item.code === code)?.value;
      const kindName = (kind: string) =>
        this.$t("global.product_types." + kind);

      switch (step.id) {
        case "ai": {
          const count = this.aiConnection?.active_connections;
          return [
            fact(
              "connections",
              Number.isInteger(count) && count >= 0 ? count : t("not_checked"),
            ),
          ];
        }
        case "model": {
          const types = (option("types") || [])
            .map((type) => String(type).toLowerCase())
            .filter((kind) => PRODUCT_KINDS.includes(kind));
          return [
            fact(
              "model",
              shop.model
                ? this.$t(`business_model.modern.models.${shop.model}.title`)
                : "",
            ),
            fact("types", list(types.map(kindName))),
          ];
        }
        case "brand": {
          const colors = ["color_light", "color_dark", "color_deep_dark"]
            .map((key) => shop.theme?.[key])
            .filter(Boolean);
          return [
            {
              label: t("colors"),
              colors,
              value: colors.length ? "" : t("not_set"),
              ltr: true,
            },
          ];
        }
        case "layout":
          return [];
        case "products":
          return [
            fact("products", counts.products),
            fact(
              "by_type",
              PRODUCT_KINDS.filter((kind) => counts.by_kind[kind] > 0)
                .map((kind) => kindName(kind) + " " + counts.by_kind[kind])
                .join(" · ") || t("none"),
            ),
          ];
        case "catalog":
          return [
            fact("to_organize", counts.products),
            fact("categories_added", counts.categories_added),
          ];
        case "payments":
          return [
            fact("online", this.online_gateways.length, {
              logos: this.gateway_icons,
            }),
            fact(
              "offline",
              (shop.shop_gateways || []).length - this.online_gateways.length,
            ),
            fact("currencies", list(shop.currencies || []), { ltr: true }),
          ];
        case "shipping": {
          const warehouse = shop.warehouse;
          return [
            fact(
              "warehouse",
              warehouse?.location
                ? [
                    warehouse.city,
                    warehouse.state_code || warehouse.state,
                    warehouse.country,
                  ]
                    .filter(Boolean)
                    .join(", ")
                : "",
            ),
            fact(
              "delivery",
              (shop.transportations || []).filter((item) => item.enable).length,
            ),
          ];
        }
        case "policies": {
          const refund = option("refund_policy");
          return [
            fact(
              "returns",
              refund?.enable
                ? refund.days
                  ? t("returns_days", { days: num(Number(refund.days)) })
                  : t("on")
                : t("off"),
            ),
            fact("gdpr", option("gdpr") ? t("on") : t("off")),
          ];
        }
        case "domain": {
          const domains = shop.domains || [];
          return [
            fact("address", this.store_url, { ltr: true }),
            fact(
              "domains",
              domains.length
                ? t("domains_count", {
                    enabled: num(
                      domains.filter((domain) => domain.enable).length,
                    ),
                    total: num(domains.length),
                  })
                : t("none"),
            ),
          ];
        }
        case "test":
          return [fact("checkouts", counts.checkouts)];
        case "launch":
          return [
            fact(
              "visibility",
              shop.restriction
                ? this.$t("shop_privacy.nav." + shop.restriction.toLowerCase())
                : "",
            ),
            fact("sold", counts.sold),
          ];
      }
      return [];
    },
  },
  watch: {
    "shop.id": {
      handler() {
        this.loadMarks();
        this.resetCopy();
        this.follow_next = true;
        this.tab = this.next_step?.id || "ai";
      },
    },
    "next_step.id"(id) {
      if (this.follow_next && id) this.tab = id;
    },
  },
  created() {
    this.loadMarks();
    this.tab = this.next_step?.id || "ai";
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
    openStep(id: string) {
      this.follow_next = false;
      this.tab = id;
      this.resetCopy();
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

  /* Free-layout offer (custom layout step). */
  &__offer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 22px;
    padding: 20px 22px;
    border-radius: 20px;
    border: 1px solid color-mix(in srgb, var(--lp-design) 20%, transparent);
    background: color-mix(
      in srgb,
      var(--lp-design) 5%,
      rgb(var(--v-theme-surface))
    );
    --lp-accent: var(--lp-design);
  }
  &__offer-copy {
    flex: 1 1 260px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    h4 {
      font-size: 17px;
      font-weight: 600;
      line-height: 1.3;
    }
    > p:not(.s-launch-plan__eyebrow) {
      color: var(--lp-muted);
    }
  }
  &__offer-facts {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 16px;
    margin: 2px 0 0;
    padding: 0;
    list-style: none;
    font-size: 12.5px;
    font-weight: 500;
    li {
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .v-icon {
      color: var(--lp-design);
    }
  }
  &__offer-more {
    font-size: 12.5px;
    .s-launch-plan__link {
      min-height: 32px;
      font-size: 12.5px;
    }
  }
  &__offer-art {
    position: relative;
    flex: none;
    width: 132px;
    height: 96px;
  }
  &__offer-window {
    position: absolute;
    inset-inline-start: 0;
    top: 10px;
    display: flex;
    flex-direction: column;
    gap: 5px;
    box-sizing: border-box;
    width: 92px;
    height: 74px;
    padding: 8px;
    border-radius: 12px;
    border: 1px solid color-mix(in srgb, var(--lp-design) 20%, transparent);
    background: rgb(var(--v-theme-surface));
    box-shadow: 0 6px 18px color-mix(in srgb, var(--lp-design) 12%, transparent);
  }
  &__offer-dots {
    display: flex;
    gap: 3px;
    i {
      width: 4px;
      height: 4px;
      border-radius: 50%;
      background: rgba(var(--v-theme-on-surface), 0.16);
    }
  }
  &__offer-hero {
    height: 20px;
    border-radius: 5px;
    background: color-mix(
      in srgb,
      var(--lp-design) 45%,
      rgb(var(--v-theme-surface))
    );
  }
  &__offer-grid {
    display: flex;
    gap: 4px;
    i {
      flex: 1;
      height: 16px;
      border-radius: 4px;
      background: color-mix(in srgb, var(--lp-design) 12%, transparent);
    }
  }
  &__offer-badge {
    position: absolute;
    inset-inline-start: 62px;
    top: 0;
    padding: 1px 8px;
    border-radius: 999px;
    background: var(--lp-launch);
    color: #fff;
    font-size: 11px;
    font-weight: 600;
    line-height: 18px;
  }
  &__offer-stores {
    position: absolute;
    inset-inline-end: 0;
    top: 12px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    color: var(--lp-design);
    i {
      display: grid;
      place-items: center;
      width: 30px;
      height: 22px;
      border-radius: 7px;
      border: 1px solid color-mix(in srgb, var(--lp-design) 20%, transparent);
      background: rgb(var(--v-theme-surface));
      animation: s-launch-plan-pop 0.35s ease-out both;
      &:nth-child(2) {
        animation-delay: 0.12s;
      }
      &:nth-child(3) {
        animation-delay: 0.24s;
      }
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
  &__today {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 18px 20px 10px;
    border-radius: 18px;
    background: var(--lp-soft);
  }
  &__today-label {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--lp-muted);
  }
  &__today-links {
    display: flex;
    flex-wrap: wrap;
    gap: 0 12px;
    margin-inline-start: -6px;
  }
  &__identity {
    display: flex;
    align-items: center;
    gap: 14px;
    min-width: 0;
  }
  &__thumb {
    flex: none;
    width: 48px;
    height: 48px;
    border-radius: 14px;
    object-fit: cover;
    background: rgb(var(--v-theme-surface));
    box-shadow: 0 0 0 1px var(--lp-border);
  }
  &__identity-copy {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
    strong {
      font-size: 15px;
      font-weight: 600;
      overflow-wrap: anywhere;
    }
    span {
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      overflow: hidden;
      font-size: 13px;
      color: var(--lp-muted);
    }
  }
  // Each fact is a small tile: the value first, its name under it.
  &__facts {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 12px;
    margin: 0;
    > div {
      min-width: 0;
      display: flex;
      flex-direction: column-reverse;
      justify-content: flex-end;
      gap: 4px;
      padding: 12px 14px;
      border-radius: 14px;
      background: rgb(var(--v-theme-surface));
    }
    dt {
      font-size: 12px;
      color: var(--lp-muted);
    }
    dd {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      min-height: 26px;
      margin: 0;
      font-size: 15px;
      font-weight: 600;
      overflow-wrap: anywhere;
    }
  }
  &__logos {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    img {
      box-sizing: border-box;
      width: 24px;
      height: 24px;
      padding: 2px;
      border-radius: 7px;
      object-fit: contain;
      background: #fff;
      box-shadow: 0 0 0 1px var(--lp-border);
    }
  }
  &__swatches {
    display: inline-flex;
    gap: 6px;
    i {
      width: 22px;
      height: 22px;
      border-radius: 50%;
      box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.12);
    }
  }
  &__ai {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px 14px 12px 16px;
    padding-inline: 16px 12px;
    border-radius: 18px;
    border: 1px solid color-mix(in srgb, var(--lp-ai-color) 22%, transparent);
    background: color-mix(
      in srgb,
      var(--lp-ai-color) 4%,
      rgb(var(--v-theme-surface))
    );
  }
  &__ai-head {
    display: flex;
    align-items: center;
    gap: 8px;
    strong {
      font-size: 14px;
      font-weight: 600;
      white-space: nowrap;
    }
  }
  &__ai-icon {
    flex: none;
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--lp-ai-color) 12%, transparent);
    --lp-accent: var(--lp-ai-color);
  }
  &__badge {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: color-mix(in srgb, var(--lp-ai-color) 80%, #000);
    font-size: 12px;
    font-weight: 600;
  }
  &__copy {
    flex: none;
    color: color-mix(in srgb, var(--lp-ai-color) 80%, #000) !important;
    &.is-copied {
      color: var(--lp-paid) !important;
    }
  }
  &__prompt {
    padding: 12px 14px;
    border-radius: 12px;
    border: 1px solid color-mix(in srgb, var(--lp-ai-color) 16%, transparent);
    background: rgb(var(--v-theme-surface));
    font-size: 14px;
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
    margin-top: -12px;
    font-size: 12.5px;
    color: var(--lp-muted);
  }
  &__native {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding-top: 22px;
    border-top: 1px solid var(--lp-border);
    scroll-margin-top: 80px;
    h4 {
      font-size: 16px;
      font-weight: 600;
    }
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
    &__offer {
      padding: 18px;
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
    &__today {
      padding: 16px 14px 6px;
    }
    &__facts {
      grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
      gap: 10px;
    }
    &__ai .s-launch-plan__copy {
      width: 44px;
      height: 44px;
    }
    // The title names the card; the icon tile would push "Fastest" out of the row.
    &__ai-icon {
      display: none;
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
    &__goal-icon,
    &__offer-stores i {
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
// Photos and real colors keep their look in the inverted window.
.smart-invert .s-launch-plan__thumb,
.smart-invert .s-launch-plan__logos img,
.smart-invert .s-launch-plan__swatches i {
  filter: invert(1);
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
