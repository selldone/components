# Launch plan

`SShopLaunchPlan.vue` is the modern Setup view of the shop dashboard (`SShopOnboarding` with `modern`). It turns store setup into one path to the first sale: twelve steps in five stages, then the First sale goal.

| Stage             | Steps                                                                               |
| ----------------- | ----------------------------------------------------------------------------------- |
| Set up your store | 1 Connect your AI agent · 2 Business model                                          |
| Design your store | 3 Brand & store details · 4 Your custom layout (optional, first custom layout free) |
| Add what you sell | 5 Add your first products · 6 Organize your catalog (optional)                      |
| Get ready to sell | 7 Accept payments · 8 Shipping & delivery · 9 Store policies                        |
| Launch            | 10 Your domain · 11 Place a test order · 12 Go live & share                         |

Progress counts the ten required steps; the two optional steps show in the track and the rail but never in the required total.

## How a step works

A step reads top to bottom, with no side-by-side cards:

1. **Header:** why the step matters, then its estimated time, the rule that marks it done and any tag as plain text (not pills that look like buttons). A step Selldone can't check gets a _Mark as done_ text button right after its rule. A quiet _Let Selldone do it_ link to the setup packages sits at the header's end (on phones it moves above the pager).
2. **Today:** the step's real state as small tiles, read from data the dashboard already has (logo, title and brand colors; business model and product types; the default layout; product counts by type; online gateways with their logos, other methods and currencies; warehouse city and active delivery methods; return policy and GDPR consent; store address and enabled domains; checkouts, items sold and store visibility), with the links that change it (new tab).
3. **Ask your AI agent:** a prompt for an MCP-connected agent, copied with a small icon button (clipboard fallback selects the text). Prompts name the shop, ask the user for missing facts and wait for approval before saving. The payments prompt leaves account keys to the user.
4. **Set it up here:** the step's existing setup editor, when one exists.

The plan adds no filled button of its own to a step; filled buttons come only from the embedded editors. The custom layout step also carries the free-layout offer. Step 1 (_Connect your AI agent_) has no Today panel and no team link, because connecting is the step: the embedded AI connection guide holds its only filled buttons (copy the MCP address, copy the first prompt); its last step, _Send your first prompt_, asks the agent to build a custom layout from the official storefront, deploy it, assign it to the store and connect the store's own domain.

Previous and Next are the same quiet text links at the bottom of a step. On phones they shorten to _Previous · 7 of 12 · Next_, and the step list in the rail is hidden because the hero's step circles switch steps; the rail keeps _Move from another platform_ and _Guides and videos_ below the step.

## Hero

The heading shows the required progress, with the goal beside it: one black pill, a round holder with the sale glyph and its gold accent, then "First sale" (a check appears when the selected period has sales). Below, the five stages sit in equal columns, each with its label and count, its own bar and its step group, so every stage lines up. When the hero is narrower than about 760 px (container query) each stage becomes one row and the step groups share one width. _Next up_ is a compact dark fast track beside the columns, at its natural height: step, stage and time, one white button, a text link to setup packages and an icon button that copies the AI prompt. It wraps below the stages on narrow screens. Approved option B of the canvas's Hero v2 boards.

## Done signals

Automatic checks use data the dashboard already loads: AI connections, business model, theme, the default layout, products, online gateways, warehouse address and enabled domains. Test order and First sale read checkouts and sales in the selected dashboard period. Custom layout, catalog, policies, test order and go live can also be marked done by hand; those marks stay in this browser (`localStorage`, key `shop:{id}-launch-plan`) and never override a server check.

## Visuals

`SLaunchPlanIcon.vue` holds the outline glyphs: a 24 px grid, 1.75 px strokes with round caps and joins, soft corners, and one accent element per glyph in the stage color through `--lp-accent`. Motion is finite and ends within four seconds: each stage bar fills, journey nodes and checks appear, the next node pulses twice, the selected step's icon draws itself, and inside the goal's circle the receipt draws, its gold spark pops and the circle glows once. `prefers-reduced-motion` shows the final state.

Stage colors are CSS variables (`--lp-build`, `--lp-design`, `--lp-catalog`, `--lp-paid`, `--lp-launch`) with pre-inverted values for the Backoffice Smart-invert dark mode. The dark Next up card and goal pill are counter-inverted there and keep their real palette.

## Tests

`node --test backoffice/onboarding/launch/SShopLaunchPlan.test.cjs` (run from the repository root with dependencies installed) covers rendering every step in English and Persian, the five stages and numbering, required versus optional counting, each step's state panel, done signals, the next-step behavior, manual marks, prompt copy and its fallback, link targets, the goal pill, the dark card and animation limits.
