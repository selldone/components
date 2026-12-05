import type { Valuation } from "@selldone/core-js/models/shop/accounting/valuation/valuation.model";

/** Fill unanswered fields in place so the current draft keeps its selections. */
export function withValuationDefaults(
  structure?: Valuation.IDataItem[] | null,
  previous?: Record<string, Valuation.PreferenceValue> | null,
): Record<string, Valuation.PreferenceValue> {
  const values = previous && !Array.isArray(previous) ? previous : {};
  for (const field of structure ?? []) {
    if (values[field.name] !== undefined) continue;
    // Select choices may conflict with another field, so wait for an explicit choice.
    if (field.type === "select") values[field.name] = null;
    else if (field.type === "number") values[field.name] = field.default || 0;
    else if (field.default !== undefined) values[field.name] = field.default;
  }
  return values;
}
