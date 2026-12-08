# Customer importer

`BShopCustomerImporter` imports a shop's customers from a CSV, XLS or XLSX file.
It is built to fill a fullscreen dialog: it renders its own header with Close,
and the host only provides the sheet.

```html
<v-dialog v-model="show" fullscreen scrollable :persistent="busy">
  <v-card class="sd-modern-canvas" rounded="0">
    <b-shop-customer-importer
      :shop="shop"
      @close="show = false"
      @success="reloadCustomers"
      @update:busy="busy = $event"
    />
  </v-card>
</v-dialog>
```

| Event         | When                                                                    |
| ------------- | ----------------------------------------------------------------------- |
| `close`       | Close or "Back to customers" is pressed. Close is disabled while busy.  |
| `success`     | Rows were sent and Results opened; reload the customer list behind it.  |
| `update:busy` | Rows start or stop being sent. Keep the dialog `persistent` while true. |

## Steps

A step rail (a step bar on phones) shows three steps.

1. **Select & review.** `BSpreadsheetCustomers` with `modern` shows a drop zone
   that opens one hidden native picker. After a file is chosen, a file row shows
   the name, size and customer count, with Replace and Remove. Excel files are
   converted to CSV on the server first; the row keeps the original file name.
   The preview shows the everyday columns (Name, Email, Phone, Level, Segments,
   Sex, Currency, Country, City), and "Show all columns" reveals the rest. Cells
   can be edited before import. A column guide lists the required, profile and
   address columns, and "How it works" explains matching with a small diagram.
2. **Check & import.** A summary of the file, rows and batches, the shop's
   customer import quota, and Import. A progress bar counts batches while rows
   are sent.
3. **Results.** Added, Updated and Not imported counts, the rejected rows with
   their reasons, and any request errors. "Import another file" starts over.

A file can also be dropped anywhere on the importer. CSV files load directly,
Excel files convert with their name kept, and other files are refused. The
browser never opens a dropped file.

## Rules kept from the previous importer

- **Required headers.** `Name`, `Email`, `Phone` and `Level` must exist and match
  exactly (`CustomersCsvFormat.CheckValidFile`). An invalid or empty file keeps
  the file row with an alert, hides the preview and blocks Continue.
- **Identity verification.** Continue stays disabled until the shop owner's
  identity is verified; an alert explains why.
- **Import limit.** Import stays disabled when the file has more rows than the
  shop's import limit (`Eligible.getImportQueLimit`). The quota card marks it.
- **Batches.** Rows go in sequential batches of 100 (the header row plus up to
  100 rows) to `POST /shops/{shop_id}/import/customers`, with the same payload as
  before. Row numbers in errors count across batches, so they point at the
  file's real row.
- **Honest results.** A batch that is rejected or fails is reported as
  unconfirmed, and the counts then include confirmed rows only. It is never
  reported as success.
- **Matching.** A row whose email or phone belongs to an existing customer
  updates that customer; other rows become new customers and count toward the
  customer quota. Importing sends customers no email or SMS.

Without `modern`, `BSpreadsheetCustomers` keeps its original file input and full
column set.

## Copy

All text lives in `importer.customer_workspace` in the dashboard packs of
`@selldone/translate` (English and Persian, with the same keys).

## Tests

Run from the folder that contains `@selldone`:

```sh
node --test @selldone/components-vue/backoffice/customer/importer/BShopCustomerImporter.test.mjs
node --test @selldone/components-vue/backoffice/spreadsheet/customers/BSpreadsheetCustomers.test.mjs
```

They cover the step gates, batching and row offsets, the import limit,
unconfirmed batches, file drops, the picker and file row, invalid and empty
files, Excel conversion, the unchanged legacy mode and English/Persian key
parity.
