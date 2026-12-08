# Category spreadsheet preview

`BSpreadsheetCategories` reads category CSV or Excel files into the existing
editable `BSpreadsheet`. `modern` is opt-in and defaults to false. Parsing a file
does not import categories.

The modern picker matches the categories importer canvas and the vendor
spreadsheet. One hidden native input (CSV/XLS/XLSX) is opened by the drop zone's
**Select file** button or the file row's **Replace file**. The file row shows the
spreadsheet artwork from `BSpreadsheetVendorsFileArt` (green check when ready, a
local red badge for files that cannot be imported), the file name the merchant
chose, and either "size · converted from Excel · N categories" or the reason the
file cannot be used. That reason stays ink-colored with `role="alert"`. **Remove**
returns to the drop zone. All three actions follow `canSelectFile`.

`openFile(file)` is the entry point for the picker and for files the importer
page receives by drop. It runs the mixin's `selectFile`, so Excel goes through the
same server conversion. The chosen file is kept as `source_file` for its name and
size, because conversion replaces `file` with CSV text. The component emits
`update:fileName` with that name (or the handed-over / generated CSV name).

The preview uses the vendor importer's framed table: 34px headers, 36px rows and
18px image thumbnails. The legacy outlined `v-file-input` keeps its label, clear
control, size and spreadsheet icon.

CSV text from conversion or temporary route data is normalized locally to a real
CSV `File` before parsing. The selected workbook's name becomes `.csv` when
available, otherwise the generated CSV uses `categories.csv`. Existing named files
keep their identity. The shared converter and TemporaryData contract stay unchanged.
Excel selection uses the original backend converter before the same editable CSV
preview and batch generator. Selection invalidates previous rows immediately;
late conversion responses after replacement, clearing or unmounting are ignored.
Conversion failures keep the preview invalid and use the existing upload error
notice, so an old dataset cannot be submitted as the newly selected workbook.

The shared modern data preview keeps ten-row pagination and edits the original
CSV rows through the existing typed cell editor. Row numbers and the visible
range reflect the current page. Click a cell, or focus it and press Enter/Space,
to edit it; invalid values stay readable while being corrected. A modern Parent
that is not a Name or Title in the file shows a quiet “Not in this file” note
instead of “Invalid value”, because the server finds that parent in the shop or
creates it empty. Legacy mode still marks it invalid. “Show all columns” reveals
extra CSV columns without rendering every row at once. Legacy spreadsheet callers
keep their existing grid and controls.

New files and clearing immediately invalidate the old preview. Blank records are
ignored; missing headers, parser failures and header-only files cannot become
valid imports. Category-local reset handles the shared TemporaryData lifecycle
without changing the TemporaryData contract. Parse versions ignore a previous file's late
completion/error callbacks, including after clearing or unmounting.

Product CSV files keep their original product-import destination and pass the
same local file through TemporaryData. The local handoff guard prevents the
reactive temporary-data watcher from repeatedly routing before unmount.

`generateCategoriesJson(callback, chunk_size = 100, delay = 3000, onError)` retains
its public signature and sequential batch order. Each batch starts with the
original CSV headers and contains the current edited row values. Progress and
final-batch flags remain unchanged. Invalid/empty previews call `onError` instead
of generating a batch. No conversion provider, upload endpoint or storage policy
is changed here.

Run the isolated Vue-renderer/Papa Parse checks from the main workspace root:

```sh
node --test "@selldone/components-vue/backoffice/spreadsheet/categories/BSpreadsheetCategories.test.mjs"
```

Tests use synthetic CSV data and the real format validators/parser, defer reads
to check races, and verify edited sequential batches without live uploads/imports.
