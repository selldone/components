/*
 * Copyright (c) 2026. Selldone® Business OS™
 *
 * Author: M.Pajuhaan
 * Web: https://selldone.com
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 *
 * All rights reserved. In the weave of time, where traditions and innovations intermingle, this content was crafted.
 * From the essence of thought, through the corridors of creativity, each word, and sentiment has been molded.
 * Not just to exist, but to inspire. Like an artist's stroke or a sculptor's chisel, every nuance is deliberate.
 * Our journey is not just about reaching a destination, but about creating a masterpiece.
 * Tread carefully, for you're treading on dreams.
 */

// Pure rules shared by the virtual items importer, its spreadsheet and the legacy bulk mode.
// They mirror the checks of the bulk add request (window.API.POST_VIRTUAL_ITEM_BULK). Item values can be secrets
// (license keys), so nothing here logs or keeps them.

export type OutputField = {
  name?: string | null;
  title?: string | null;
  type?: string | null;
  selects?: string[] | null;
};

// Rows per request. The server imports each request on its own and numbers its rows from 1.
export const BATCH_SIZE = 20;

/** The server refuses the whole file when the product has no output fields or a field has no name. */
export function outputFormProblem(
  outputs: OutputField[] | null | undefined,
): "empty" | "nameless" | null {
  if (!outputs?.length) return "empty";
  return outputs.some((field) => !field?.name) ? "nameless" : null;
}

/** Every output field is looked up by its exact header name, notes included. */
export function requiredColumns(outputs: OutputField[] | null | undefined): string[] {
  return (outputs ?? []).map((field) => field?.name).filter(Boolean) as string[];
}

export function missingColumns(
  outputs: OutputField[] | null | undefined,
  headers: unknown[] | null | undefined,
): string[] {
  const found = new Set((headers ?? []).map((header) => String(header ?? "")));
  return requiredColumns(outputs).filter((name) => !found.has(name));
}

/** No text in any cell: importing it would add an empty item that could be sold. */
export function isBlankRow(row: unknown): boolean {
  return !Array.isArray(row) || row.every((cell) => String(cell ?? "").trim() === "");
}

const csvCell = (value: string) =>
  /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

const sampleValue = (field: OutputField) =>
  field?.type === "select" && field.selects?.length ? String(field.selects[0]) : "sample_value";

/** Header row with every column the import checks, then three sample rows. */
export function templateCsv(outputs: OutputField[] | null | undefined): string {
  const fields = outputs ?? [];
  const header = fields.map((field) => csvCell(String(field?.name ?? "")));
  const sample = fields.map((field) => csvCell(sampleValue(field)));
  return [header, sample, sample, sample].map((row) => row.join(",")).join("\n");
}

export type RowError = { row: number | null; message: string; short_row: boolean };

/**
 * Server rows read "3 | Product ID:- | Variant ID:- | Error:message", numbered from 1 in
 * every request. `offset` (rows sent before this request) gives the row in the whole file.
 */
export function parseRowError(error: unknown, offset = 0): RowError {
  const text = String(error ?? "");
  const match = text.match(/^(\d+) \|.*?\| Error:\s*([\s\S]*)$/);
  if (!match) return { row: null, message: text, short_row: false };
  const message = match[2].trim();
  // PHP's "Undefined array key 2": the row has fewer cells than the header row.
  return { row: Number(match[1]) + offset, message, short_row: /^Undefined (array key|offset)\b/i.test(message) };
}
