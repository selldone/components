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
2. **Today:** a white card with a small picture of the step's real state and one plain sentence that says what it means, for example who sells to whom under the business model, the store's top bar with its logo and colors, the checkout options customers see, or the route from the warehouse to customers. `SLaunchPlanScene.vue` draws the pictures (inert HTML/SVG, hidden from screen readers because the sentence says the same). Every value comes from the shop or the dashboard's time series; missing data says so instead of being invented.
3. **How to finish this step:** the step's points joined by one line, each marked done, to do or optional, with its current value and at most one link per destination page (new tab). The last point, _Or let your AI agent do all of it_, holds the step's prompt and a small icon button that copies it (clipboard fallback selects the text). Prompts name the shop, ask the user for missing facts and wait for approval before saving.

The plan adds no filled button of its own. Step 1 (_Connect your AI agent_) follows the same pattern: its today picture shows the AI agent reaching the store through Selldone MCP (the request is typed, the link draws, a packet travels, each store tool lights up and the real connection status settles, all within four seconds), and its path is the embedded AI connection guide: copy the MCP address, add Selldone to your AI app, sign in and approve (status, Check connection and Manage live here), then send your first prompt. The first three points turn done once an agent is connected; the guide's Copy URL and first-prompt Copy are the step's only filled buttons. The first prompt asks the agent to build a custom layout from the official storefront, deploy it, assign it to the store and connect the store's own domain. The other steps no longer embed the old onboarding editors; their links open the real settings pages.

Each step has its own link: the URL hash names the open step (`?dashboard=setup#payments`, `#migration` and `#learning` for the extras). Opening a step from the rail, the hero or the pager replaces the hash, so Back still leaves the dashboard. A link with a step's hash opens that step and scrolls to it, an edited hash switches steps, and an unknown or missing hash shows the next step.

Previous and Next are the same quiet text links at the bottom of a step. On phones they shorten to _Previous · 7 of 12 · Next_, the step list in the rail is hidden because the hero's step circles switch steps, and the rail keeps _Move from another platform_ and _Guides and videos_ below the step.

## Hero

The heading shows the required progress beside the First sale goal. Below, the five stages sit in equal columns with their own label, count, bar and step group. When the hero is narrower than about 760 px (container query), each stage becomes one row and the step groups share one width. _Next up_ is a compact dark card with the step, stage and time, one white button, a text link to setup packages and an icon button that copies the AI prompt. It wraps below the stages on narrow screens.

## Done signals

The product step uses current catalog counts from the shop snapshot, including drafts and excluding identified samples and deleted products. Category counts also come from the current catalog. The dashboard refreshes its shop snapshot when the merchant returns to a visible Setup tab.

Payment completion requires an enabled live online gateway for a shop currency. Enabled offline methods are optional and POS cash stays outside the checkout preview. Shipping uses the warehouse address and an enabled delivery method when products need shipping. A connected custom domain must be enabled and verified, with valid HTTPS for Selldone hosting.

Checkout totals describe activity in the selected period. The merchant confirms their test order after finding it in Orders. Sharing can be confirmed once the shop is active and public. Custom layout, catalog and policies also support manual confirmation. Manual confirmations stay in this browser (`localStorage`, key `shop:{id}-launch-plan`).

## Visuals

`SLaunchPlanIcon.vue` holds the outline glyphs: a 24 px grid, 1.75 px strokes with round caps and joins, soft corners, and one accent element per glyph in the stage color through `--lp-accent`. Motion is finite and ends within four seconds: the step 1 picture plays its connection story once, each stage bar fills, journey nodes and checks appear, the next node pulses twice, the selected step's icon draws itself, and inside the goal's circle the receipt draws, its gold spark pops and the circle glows once. `prefers-reduced-motion` shows the final state.

Stage colors are CSS variables (`--lp-build`, `--lp-design`, `--lp-catalog`, `--lp-paid`, `--lp-launch`) with pre-inverted values for the Backoffice Smart-invert dark mode. The dark Next up card and goal pill are counter-inverted there and keep their real palette.

## Tests

`node --test backoffice/onboarding/launch/SShopLaunchPlan.test.cjs` (run from the repository root with dependencies installed) covers rendering every step and its picture in English and Persian, each step's picture, sentence and path from real data, the five stages and numbering, required versus optional counting, each step's state panel, done signals, the next-step behavior, manual marks, prompt copy and its fallback, link targets, the goal pill, the dark card and animation limits.
