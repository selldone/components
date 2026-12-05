<template>
  <aside class="sd-modern-widget add-ons-tree" :aria-labelledby="`add-ons-structure-${$.uid}`">
    <details open>
      <summary class="add-ons-tree__header">
        <h3 :id="`add-ons-structure-${$.uid}`">{{ $t('b_product_inventory.add_ons.structure_title') }}</h3>
        <small>{{ $t('valuation_add.modern.fields_count', { count: $n(branches.length) }) }}</small>
        <v-icon class="add-ons-tree__arrow" size="15" aria-hidden="true">expand_more</v-icon>
      </summary>
      <div :id="`add-ons-fields-${$.uid}`" class="add-ons-tree__branches">
        <details
          v-for="(branch, index) in visibleBranches"
          :key="branch.field.name"
          class="add-ons-tree__branch"
          open
        >
          <summary>
            <v-icon size="16" aria-hidden="true">{{ branch.icon }}</v-icon>
            <span>{{ branch.field.title || branch.field.name }}</span>
            <v-icon class="add-ons-tree__arrow" size="15" aria-hidden="true">expand_more</v-icon>
          </summary>
          <ul v-if="branch.choices.length" :id="`add-ons-choices-${$.uid}-${index}`" class="add-ons-tree__choices">
            <li v-for="choice in (expandedChoices.has(branch.field.name) ? branch.choices : branch.choices.slice(0, previewLimit))" :key="choice.key">
              <img v-if="choice.image" :src="choice.image" loading="lazy" alt="" width="20" height="20" />
              <span class="add-ons-tree__label">{{ choice.label }}</span>
              <small v-if="choice.amount == null">{{ $t('b_product_inventory.add_ons.included') }}</small>
              <small v-else-if="choice.multiply"><bdi>×{{ $n(choice.amount) }}</bdi></small>
              <small v-else><bdi><span v-if="choice.amount > 0">+</span><u-price :amount="choice.amount" :currency="currency" /></bdi></small>
            </li>
          </ul>
          <p v-else class="sd-modern-subtitle">{{ $t('b_product_inventory.add_ons.no_choices') }}</p>
          <button
            v-if="branch.choices.length > previewLimit"
            type="button"
            class="add-ons-tree__more"
            :aria-controls="`add-ons-choices-${$.uid}-${index}`"
            :aria-expanded="expandedChoices.has(branch.field.name)"
            @click="toggleChoices(branch.field.name)"
          >
            {{ expandedChoices.has(branch.field.name) ? $t('b_product_inventory.add_ons.show_less') : $t('b_product_inventory.add_ons.show_more', { count: $n(branch.choices.length - previewLimit) }) }}
          </button>
        </details>
      </div>
      <button
        v-if="branches.length > previewLimit"
        type="button"
        class="add-ons-tree__more"
        :aria-controls="`add-ons-fields-${$.uid}`"
        :aria-expanded="allFields"
        @click="allFields = !allFields"
      >
        {{ allFields ? $t('b_product_inventory.add_ons.show_less') : $t('b_product_inventory.add_ons.show_more', { count: $n(branches.length - previewLimit) }) }}
      </button>
    </details>
  </aside>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { Valuation } from '@selldone/core-js/models/shop/accounting/valuation/valuation.model';
import { getValuationChoiceImage } from '../../../../../storefront/product/section/valuation/getValuationChoiceImage';

const props = defineProps<{ form: Valuation; currency: string }>();
const { t } = useI18n({ useScope: 'global' });
const previewLimit = 3;
const allFields = ref(false);
const expandedChoices = reactive(new Set<string>());

const branches = computed(() => (props.form.structure ?? []).map(field => {
  const choice = (label: string, key?: string | boolean) => {
    const lookup = field.lookup;
    const value = field.type === 'number' ? field.factor
      : lookup && key !== undefined && Object.hasOwn(lookup, String(key)) ? lookup[String(key)] : null;
    const multiply = field.type !== 'number' && field.sum === false;
    const amount = field.pricing && (field.type === 'number' || field.sum != null) &&
      Number.isFinite(value) && value !== 0 && !(multiply && value === 1) ? value : null;
    return { key: String(key ?? label), label, amount, multiply, image: getValuationChoiceImage(field, key) };
  };
  switch (field.type) {
    case 'select':
      return { field, icon: 'list_alt', choices: (field.selects ?? []).map(option => choice(String(option), option)) };
    case 'switch':
      return { field, icon: 'toggle_on', choices: [
        choice(field.true_title || t('global.actions.yes'), true),
        choice(field.false_title || t('global.actions.no'), false),
      ] };
    case 'number':
      return { field, icon: 'tag', choices: [choice(t('valuation_add.modern.field_amount_per_unit'))] };
    default:
      return { field, icon: field.type === 'file' ? 'attach_file' : 'notes',
        choices: [choice(t(field.type === 'file' ? 'global.commons.file' : 'global.form_builder.types.simple'))] };
  }
}));
const visibleBranches = computed(() => allFields.value ? branches.value : branches.value.slice(0, previewLimit));

function toggleChoices(name: string) {
  if (expandedChoices.has(name)) expandedChoices.delete(name);
  else expandedChoices.add(name);
}
</script>

<style lang="scss" scoped>
.add-ons-tree.sd-modern-widget {
  min-width: 0;
  padding: 11px 15px;
  border-radius: 14px;
}
.add-ons-tree {
  summary { display: flex; align-items: center; gap: 8px; list-style: none; cursor: pointer; }
  summary::-webkit-details-marker { display: none; }
  summary:focus-visible, &__more:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 2px; }
  &__header { min-height: 36px; }
  &__header h3 { margin: 0; font-size: 14px; line-height: 20px; font-weight: 600; }
  small { font-size: 12px; line-height: 17px; color: var(--sd-modern-muted); }
  &__header small, &__branch .add-ons-tree__arrow { margin-inline-start: auto; }
  &__arrow { color: var(--sd-modern-muted); flex-shrink: 0; transform: rotate(-90deg); }
  :dir(rtl) &__arrow { transform: rotate(90deg); }
  details[open] > summary > &__arrow { transform: none; }
  &__branches { border-block-start: 1px solid var(--sd-modern-border); margin-block-start: 7px; padding-block-start: 4px; }
  &__branch > summary { min-height: 41px; padding-inline: 5px; border-radius: 7px; font-size: 13px; font-weight: 500; overflow-wrap: anywhere; }
  &__branch > summary:hover { background: var(--sd-modern-inset); }
  &__branch > summary > .v-icon { color: var(--sd-modern-muted); }
  &__choices { list-style: none; margin-block: 0 5px; margin-inline: 12px 0; padding: 0; padding-inline-start: 10px; border-inline-start: 1px solid var(--sd-modern-border); }
  &__choices li { display: flex; align-items: center; position: relative; gap: 6px; min-height: 31px; font-size: 12px; line-height: 17px; }
  &__choices li::before { content: ''; position: absolute; inset-inline-start: -10px; width: 7px; border-block-start: 1px solid var(--sd-modern-border); }
  &__choices img { border-radius: 5px; object-fit: cover; flex-shrink: 0; }
  &__label { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  &__choices small { font-size: 11px; font-variant-numeric: tabular-nums; }
  &__choices bdi { display: inline-flex; gap: 1px; align-items: baseline; white-space: nowrap; }
  &__more { min-height: 32px; padding-inline: 8px; border-radius: 6px; color: rgb(var(--v-theme-primary)); font-size: 12px; font-weight: 500; }
  &__more:hover { background: var(--sd-modern-inset); }
  &__branch &__more { margin-inline-start: 16px; }
  @media (pointer: coarse) { summary, &__more { min-height: 44px; } }
}
</style>
