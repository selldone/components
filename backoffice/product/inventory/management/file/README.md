# Product file inventory

`BProductInventoryManagementFile` keeps the protected shop/vendor endpoints and
subscription-content ownership. The approved Files first
layout is opt-in through `modern`. Backoffice enables it for FILE products in
both the standalone Files tab and Edit Product → Files for sale. Both entry
points read and update the same product files. In Edit, the file manager stays
mounted when switching sections, so the active upload queue and file controls
retain their state. The creation wizard, Studio, vendor inventory and membership
content retain their existing presentation.

The Files first view shows a compact upload strip above the file list. The shop's digital files storage
and this product's format breakdown sit in two separate widgets at the list's
logical end on desktop and below it on narrow screens. Each row retains the canonical file icon, name, creation and
last-download dates, download count, size, paid/sample access and native download
and confirmed deletion. Rename keeps the original extension. Drag ordering and
the keyboard-accessible Move up/down menu persist the same ordered file IDs.
Legacy contexts retain FilePond and the original staff-only transport options.
The modern view uses `BProductFileUploader` and its feature-local
`ProductFileUploadQueue`: native multiple selection/drop, two concurrent transfers,
compact progress rows, observed byte speed/volume/ETA, inline errors, real abort,
retry and expandable per-file attempt charts. All active and actionable records
remain visible; confirmed uploads have compact pagination with three per page,
starting with the latest uploads. Clearing
completed uploads removes client history only. File objects and signed descriptors
stay private in memory and are released on completion, dismissal or scope disposal.
Each of the last five attempts retains at most 120 weighted samples spanning the
whole attempt, with no full-file reads, image decoding or binary persistence.

Column and toolbar sorting by filename, access, downloads or size changes only the
local view; Manual order restores saved ordering and enables drag/keyboard reordering.

The existing authorization response controls method, URL, headers, form fields,
raw-File versus form upload and credentials. Signed direct PUTs retain their exact
headers; form fields precede the File. Cookie-authenticated same-origin uploads
also retain the application CSRF header, which is never forwarded to remote signed
storage. Descriptor creation has a 60-second network timeout; large binary requests
have no artificial time limit. HTTP success is followed by a fresh authorized list
read; only a confirmed stored file turns green. Confirmation retry never resends
bytes. Upload IDs/progress still feed the existing global keeper and mutation locks.

Every failed row has a labeled Retry action. Before retrying an accepted File, a
fresh protected list read checks its existing reservation: completed files need
confirmation only, a valid pending descriptor can resend bytes, and a missing
reservation can be authorized again. Expired or unsupported pending reservations
offer Remove incomplete file through the native deletion confirmation. A second
fresh read after confirmation protects files completed in the meantime; successful
removal retries the retained original File. Validation failures instead reopen the
picker for reselection. The current backend has no chunk/resume/renewal contract,
so transfer retry starts from zero. The 120-minute signing contract is retried
conservatively for 110 minutes. These checks prevent duplicate reservations.
Cancelling during authorization prevents any transfer but allows the metadata
response to settle so its reservation can be retried or removed. Scope disposal
aborts requests and ignores late callbacks. Active records cannot be deleted; a
deleted inactive reservation cannot be retried through a stale descriptor.
Deletion locks uploader actions until its response settles; only a successful
same-scope response can release the lock and continue the requested retry.

The first card of the rail, `BDigitalFilesStorageCard`, shows the shop's digital files storage: `digital_files`
of the files response (`App\Storefront\File\Billing`). It is apart from the shop storage of the plan. The card
says what is free, what an upload adds to the cost, and why uploads are stopped (unpaid bill, above the free
amount, or at the shop's own limit). In these three states "Select files" is disabled. Vendors don't get these
numbers or the card; the server checks every upload and its codes 21041 and 21042 have their own text in the queue.
The license supplies the size of one upload; the existing product limit is 20 files and free samples may not exceed 50 MB.
Subscription content continues to use `content.files` and `content_id`, without
paid/sample controls or guest-checkout guidance. No storage/API contract changes
are introduced by this presentation.

The product file widget shows this product's completed file bytes, grouped by
case-insensitive filename extension. Files without an extension remain in Unknown
format. Up to six format groups keep their own identity regardless of size;
larger mixtures show the five largest and Other formats. Labeled horizontal bars
show each format's share of stored bytes and its exact formatted size. Hover,
keyboard focus and tap reveal at most five file names/sizes per format plus the remaining count, inside the shared bounded
tooltip. These totals use the same `size * 1000` byte convention as the file rows;
they do not use the shop-wide capacity as their denominator. Invalid, zero-sized
and uploading entries are excluded without changing the source file list.

Reference geometry: 1040px shared content width, 14px gaps, 18px widget corners,
23/31px page title, 15/22px section titles, 13/22px file names, 11/15px dates,
and 8px between operational actions. The storage rail moves under the list at
865px of available content width, and its cards stack at 415px. The list
reflows into labeled rows below 590px of inner width. Touch controls retain
44px targets. Dates can wrap and retain exact timestamp titles.
Logical placement supports RTL; the application owns the font and appearance conversion.
Uploader actions remain inline in cards up to 600px wide, with an accessible icon
Retry replacing its wider text button. Expanded attempt histories use a full-width
64px vector plot and separate, unscaled HTML axis labels.
The uploader shows its drop target and actual limits while the queue is empty.
Completed-page changes reserve three row slots, and queue height changes animate
from their current rendered size. Reduced-motion preferences disable transitions.

Verification: `node --test @selldone/components-vue/backoffice/product/inventory/management/file/BProductInventoryManagementFile.test.mjs`
and `node --test @selldone/components-vue/backoffice/product/inventory/management/file/BProductFileStorageChart.test.mjs`,
plus `node --test @selldone/components-vue/backoffice/product/inventory/management/file/ProductFileUploadQueue.test.mjs`,
`node --test @selldone/components-vue/backoffice/product/inventory/management/file/BProductFileUploader.test.mjs`.
These use isolated requests and real Vue/SFC/style compilation, without uploading
or deleting application files. GB tests pass native File bodies without allocating
GB buffers. Real multi-GB cloud transfer must be checked by a human in a named test
environment; localhost's upload handler separately enforces 25 MiB. No backend
changes or live storage writes are part of this implementation.
