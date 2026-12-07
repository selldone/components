export function normalizeSavedValuationChoice(field: { type?: string | null }, value: unknown): unknown {
  if (field.type !== "switch") return value;
  if (value === "false" || value === 0 || value === "0") return false;
  if (value === "true" || value === 1 || value === "1") return true;
  return value;
}

export function getValuationChoiceImage(
  field: { type?: string | null; option_images?: Record<string, string> },
  choice: unknown,
): string | null {
  const isSelectChoice = field.type === "select" &&
    (typeof choice === "string" || (typeof choice === "number" && Number.isFinite(choice)));
  const isSwitchChoice = field.type === "switch" &&
    (typeof choice === "boolean" || choice === "true" || choice === "false");
  if ((!isSelectChoice && !isSwitchChoice) || !field.option_images) return null;

  const key = String(choice);
  if (!Object.hasOwn(field.option_images, key)) return null;

  const path = field.option_images[key];
  if (
    typeof path !== "string" ||
    !/^shops\/[1-9]\d*\/valuations\/[1-9]\d*\/options\/[a-f0-9]{64}\.webp$/.test(path)
  ) return null;

  return window.CDN.GET_PUBLIC_FILE_PATH(path);
}
