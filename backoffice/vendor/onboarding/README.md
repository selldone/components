# Vendor application

`BVendorOnboarding` is the vendor application wizard (vendor panel) and the administrator review. With `modern` and
`adminMode` together it renders `BVendorRequestReview`, the Marketplace › Requests review; every other caller keeps the
legacy wizard, submission, upload, removal and embedded-form flows.

## Required documents

`requirementsOf(marketplace.documents)` in `vendorRequests.ts` lists what an applicant is asked for: every Embed and
Link requirement (each one is a different form or link), and each upload type once. Earlier code de-duplicated every
type, so only the first Embed and the first Link appeared. The same list drives the wizard, the review checklist and the
list's "2 of 3" column. Missing uploads are counted like `App\Storefront\Vendors\VendorRequestStates`: Embed and Link
store no file, so they never count as missing.

## Modern review

- `BVendorRequestReview.vue`: fullscreen review with a 208px section rail (a section select at 720px and below), a
  summary box, the Company, Person, Merchandise and Payout details, the documents checklist and the decision step.
  Props: `shop`, `modelValue`, `readOnly`, `section` (where it opens) and `decision` (`accept`/`reject`, preselected
  from the row menu; ignored when read only). Emits `update`, `updated(request, createdVendor | null)` and `close`.
- `BVendorRequestDecision.vue`: the two choices and what each does, from the controller: accepting creates a vendor
  only when the applicant has none (on, with vendor-panel access, details and bank copied, every attachment copied, no
  pricing plan, no email, one vendor from the daily limit); rejecting only sets the decision date and never changes an
  existing vendor. Read only shows the choices disabled with a view-only notice.
- `BVendorRequestDocsBar.vue`: the small required-files bar. `BVendorRequestAvatar.vue`: the applicant's avatar, or
  initials on a name-hash color.
- `vendorRequests.ts`: requirement, progress, checklist, status and date helpers shared with the Requests page.

A decision is sent only from the Decision section, with edit access and an explicit choice, as `{ accept: boolean }`.
The reply is merged into the request (relations kept); a created vendor is attached as `request.vendor`. Only a request
that was awaiting a decision decrements the waiting badge. Replies for an older request or shop are ignored.

## Checks

From the components repository:

```powershell
node --test "backoffice/vendor/onboarding/BVendorOnboarding.test.mjs" "backoffice/vendor/onboarding/BVendorRequestReview.test.mjs"
```

The tests compile the real SFCs, render them with Vue and use inert request fixtures. They never open attachments, run
configured scripts or send a live decision.
