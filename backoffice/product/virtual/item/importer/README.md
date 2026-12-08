# Virtual items importer

`BProductVirtualItemsImporter` adds many virtual items (license keys, codes, download links…) to one
product from a CSV, XLS or XLSX file. It is the modern **Bulk import** mode of
`BProductVirtualItemAdd`: choosing Bulk import in the add sheet opens it full screen, and **One item**
returns to the compact sheet with the sheet size it had before.

## Flow

1. **Select & review**: drop or pick a file. The spreadsheet (`BSpreadsheetVirtualItems`, modern
   mode) converts Excel to CSV, reads the header row and shows the editable preview. Blank rows are
   skipped and counted. The column guide lists every output field of the product's output form and,
   once a file is read, whether each header was found. **Edit output form** opens in a new tab.
2. **Check & import**: summary (file, items, batches), destination product and, when the product has
   variants, the variant every row goes to (required). Rows are sent in batches of 20.
3. **Results**: added, not imported and items in stock now; server row errors with their row in the
   whole file; batches the server refused or did not answer are listed as **unconfirmed**, never as
   success.

While rows are being sent, Close, Back, the mode switch and the variant are locked, and the component
emits `update:busy` so the host keeps its sheet open (`persistent`).

## Request contract

The importer keeps the legacy bulk request unchanged:

```js
axios.post(window.API.POST_VIRTUAL_ITEM_BULK(shop_id, product_id), {
  variant_id, // the chosen variant id, or null for a product without variants
  dataset: [headerRow, ...rows], // up to 20 item rows per request
});
```

Each request is answered with `success_count`, `fail_count`, `add`, `errors` and the updated `product`.
Row errors are numbered from 1 in every request; `parseRowError(error, offset)` turns them into rows of
the whole file.

## Rules (`VirtualItemsImport.ts`)

| Helper | Rule |
| --- | --- |
| `outputFormProblem` | The output form needs at least one field, and every field needs a name. Until then no file can be chosen. |
| `requiredColumns` / `missingColumns` | Every named output field (notes included) is a required column, matched by its exact header name. |
| `isBlankRow` | A row with no text in any cell is never sent: it would become an empty item that could be sold. |
| `templateCsv` | The template has every required column and three sample rows. |
| `parseRowError` | Maps a server row error to its row in the whole file and recognizes rows shorter than the header. |

## Privacy

Item values can be secrets. The importer never logs them, and tests and the how-it-works artwork use
synthetic `DEMO-…` values only.

## Tests

Run from the application root:

```bash
node --test @selldone/components-vue/backoffice/product/virtual/item/importer/VirtualItemsImport.test.mjs
node --test @selldone/components-vue/backoffice/product/virtual/item/importer/BProductVirtualItemsImporter.test.mjs
node --test @selldone/components-vue/backoffice/spreadsheet/virtual-items/BSpreadsheetVirtualItems.test.mjs
```

Copy lives in `importer.virtual_items_workspace` of `@selldone/translate/dashboard/{en,fa}.ts`; the
importer test checks every key in both languages with matching placeholders.
