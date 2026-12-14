# Official article flowcharts

Selldone Help (`help`) and the official Selldone Blog (`blog`) can insert and edit bounded flow definitions. Shop Blog (`shop-blog`) and other article types are excluded by both the editor integration and the server boundary.

`SArticleFlow.vue` and `flow-content.ts` contain the existing API Docs renderer and geometry. API Docs keeps its mixed content/video normalizer and delegates flow figures to this same renderer. Articles validate through `parseArticleFlowchart`, so a malformed node, unknown field or connection is rejected rather than silently dropped.

The editor dialog provides a JSON definition editor, a live preview and a copyable AI prompt with the complete schema and a branching example. Apply changes only the current local article draft. The owning editor must recheck its live authorization and DOM context before accepting Apply or opening the dialog.

Persist only this empty marker with HTML-escaped canonical JSON:

```html
<article-flowchart data-version="1" data-flow="{...}"></article-flowchart>
```

Rendered SVG, toolbars, runtime attributes and editor controls never belong in the saved article body. `parseArticleFlowchartElement` reads the definition from the marker; `serializeArticleFlowchart` reconstructs the empty marker. The server independently enforces the same schema, eligible parent types, eight-diagram limit and 64 KiB JSON limit.

All labels are plain text. The format has no executable HTML/SVG or URL, style, action or script fields. Node icons are Material ligature names.

Two optional fields describe the arrangement and the role of each node. Their defaults are omitted from the canonical JSON, so definitions saved before they existed serialize byte for byte as before, and the marker stays `data-version="1"`:

- `layout` on the flow: `auto` (default), `rail`, `columns` or `tree`. Auto keeps a rail for steps in sequence, depth columns for branches up to four levels and a top-down **tree** for deeper branching. A tree runs the longest path down the first column; a branch that rejoins later sits beside the next step, and a branch that ends on its own leaves sideways from the step that decides it, like the exits of a classic flowchart. Links between neighbours are drawn directly; a skip inside one row runs under the row and any other link runs through a lane at the inline end. Cycles keep their authored rail unless the author sets `tree`.
- `kind` on a node: `step` (default), `decision` (a question with a diamond icon badge), `start` or `end`. All four roles use the same rectangular card with 12 px corners. Short, single-line connector labels can use a pill.

Tile labels, captions and outcomes wrap in full; the tile grows with its text instead of cutting it with an ellipsis. Compact product rails keep their two-line labels. New arrangements or node kinds are added as further values of these two fields, keeping older definitions valid. Curved connectors, node help, outcome markers, RTL, responsive layouts, the text version and finite reduced-motion-safe animation remain owned by the shared API Docs renderer. Connector strokes and arrowheads share an opaque theme-aware color, so overlapping paths do not accumulate transparency.

Product workspaces also reuse `SArticleFlow` with trusted runtime data. The optional `interactive` prop emits `select(nodeId)` from a tile instead of opening tap-help; the caller owns navigation and permissions. The `caption` and `node-icon` slots support an existing section heading and canonical resource artwork. These runtime hooks never enter the serialized article format; article callers retain their default captions, icons and tap-help.

The optional `stage-decoration` slot receives measured node `boxes`, stage `size` and the current `layout`. Product callers can draw local ownership groups using the same geometry as the shared arrows; native tiles expose `data-node-id` for scoped presentation. The default slot is empty and adds no saved fields, actions, group schema or editor options.

Resize-observer measurements are coalesced into an animation frame and cancelled on unmount, keeping geometry writes outside observer delivery. Explicit/intersection measurements and the finite story remain unchanged. Outcome markers and product action-border layers use the existing Smart invert protection without counter-inverting neutral tile surfaces.

The visible “Text version of the diagram” disclosure is opt-in through the runtime `showTextVersion` prop, enabled by Help/official Blog, their editor preview and API Docs. Product and dashboard flows omit that disclosure by default while retaining node descriptions and connection lists for screen readers. The prop affects rendering only.

The optional runtime `railColumns` prop lets a linear workspace flow use more columns when its container has enough room. Domain Overview requests its current node count; measured narrow-width routing and the default article rail and branching layout remain unchanged. This is not a stored article field.

The optional runtime `compact` prop is for dense product workspaces such as the product dashboard purchase flow. Tiles stack the icon over a two-line label with the step number in a corner, and the measured stage fits as many 84px tiles with 20px gaps as possible (`compactRailColumns`), capped by `railColumns`. When they don't all fit, the tiles spread evenly over the fewest rows. Below 480px the flow still stacks into one column, using shorter tiles and 24px gaps. Article callers never set it; it is not a stored field.

The optional runtime `variant="card"` is for product flows placed inside a card, and it takes the place of `compact`. The figure adds no surface of its own. Each tile puts its icon square at the inline start, with the label and caption beside it and no step number. Tiles hug their text between 150px and 240px and keep the diagram at the inline start. Wires are orthogonal, with small rounded elbows. Inputs into one tile share a bus in the gap before it, a return edge runs around the outside of the diagram, and labels sit as plain text on a straight segment. `layoutFlow(..., card)` keeps the usual `columns`, `tree` or `rail` choice. Depth columns line each tile up with its inputs. Every edge gets a route, and every gap is sized for its lanes and labels (`ApiDocFlowCardRoute`). `connectorPath` draws those routes against the measured tiles and mirrors them for RTL. When the columns' minimum doesn't fit (or below 660px), the flow stacks into one column, with side branches indented right after their parent. The same threshold applies in both directions, and the stage is measured in layout pixels, so a dialog that is scaling open or being resized lands on the layout its width allows. A pinned flow stacks lane by lane: each tile follows its predecessors, the sources of one tile come right before it, and siblings go by pinned row, then column, then authored order. Neighbours in the same row or column are joined by one straight arrow, whichever way it points. Trusted runtime blocks passed straight to the renderer may also set these fields:
- `action: true` on a node, for a step the reader takes, drawn with a primary border.
- `column` and `row` on a node: `column` alone moves the tile, and both pin it.
- `dashed: true` and `tone` (`success`, `error` or `warning`) on an edge.

None of these fields is stored: `normalizeDocFlow` drops them, and articles render as before.

Run the flowchart regression suite from the component repository root:

```powershell
node --test article/add-on/flowchart/article-flowchart.test.mjs
```
