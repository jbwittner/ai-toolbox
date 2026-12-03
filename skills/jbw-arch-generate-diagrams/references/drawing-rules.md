# Drawing rules

Shared rules for every view: cards, arrows, batch order and SVG production. Apply them while composing and drawing the diagrams; the view files in `references/views/` say what each view contains.

## Name every source and every destination

- When a view reads or writes several systems, use one separate card per real source and per real destination, each with its name. Do not merge different APIs or tables into one generic card ("local data and API", "reference data", "results").
- For each API card: exact service name, HTTP method and path used by the code, plus the data requested or returned. If the path is not established, give the operation name and say the path is unknown; never invent one.
- For each database card: exact table name and the data read or changed. Separate the table read from the query content; place each write next to its real table.
- If an operation uses several sources or produces several results, use separate cards, each linked to the action it concerns. Group several operations under one system card only if it stays clear which endpoint or table provides or receives each data family.
- Show in-memory results as such, linked to the operation that produced them; do not present them as API calls or tables.
- When a service uses several endpoints or a step touches several tables, keep meaningful differences in separate cards or sub-lines.

## Respect batch order and parallelism

- For a batch, a job, a workflow or any orchestrated processing, read the job or flow configuration and draw the implemented execution order. Do not present ordered steps as independent rows.
- Number steps only by their real order. Keep the internal order of each flow and the order of the flows chained by the job.
- If flows or steps run in parallel, show them as side-by-side lanes inside one shared parallel group, each with its ordered, linked steps; imply no order between lanes.
- Show the join point before the next sequential step. If the parallelism or a flow depends on configuration, label that condition.
- Separate job-level sequencing from the internal sequence of a child flow. Do not infer dependencies just because flows are listed together.

## Unambiguous arrows

- Functional view: prefer straight left-to-right connectors that stay inside their row. Show storage updates as explicit results instead of looping back to a shared storage box.
- Context and infrastructure views: opposite arrows between the same systems are fine, each in its own lane with its own label.
- Software architecture view: arrows mean "depends on"; keep them vertical between layers where possible.
- Sequence view: horizontal messages only, top to bottom in call order; returns as dashed arrows.
- In every view, avoid shared routing buses, crossings and long loops around the edge.
- Anchor each connector on the edges of the source and destination cards, leave room for arrowheads, and never cross text or an unrelated card.
- Label an arrow only if its direction is not obvious. Put the label in a truly empty lane: its full bounding box (descenders included) stays clear of every card and every other label. Shorten, split, widen the lane or reroute the connector if needed; a card must never hide a label.
- SVG drawing order: group and boundary backgrounds (layers, clusters, frames), then connectors, then cards, then connector labels. Keep labels away from arrowheads and lines.
- Size markers in explicit user units (`markerUnits="userSpaceOnUse"`) to avoid giant arrowheads.
- Use dashed lines only for a distinct and essential dependency relation. Keep the legend to the conventions actually used.

Keep the distinctions that matter: received or computed values; current or historical data; eligible, sent or consumed; the exact failing step. These details go in the functional view, not in the context view.

## Produce the SVG files

- Sober, consistent palette: blue for inputs, indigo for the component's actions, teal for storage effects, green for responses and outputs, orange for essential warnings. Write the role as text too: color alone is not enough.
- Fit the canvas and card heights to the content. Never force a long identifier into a card that is too small.
- Explicit `viewBox`, `width` and `height`; `<title>` and `<desc>` in the diagram language, referenced by `aria-labelledby`; `xml:lang` matching the diagram language; `role="img"` on the root.
- Readable type at normal size: shorten, split into several text elements or enlarge cards rather than shrinking the text.
- Aim for a landscape canvas 1,400 to 1,600 px wide, titles of 22 to 26 px, body text of 18 to 20 px. Check readability at a common screen width, not only when zoomed in.
- Leave space around arrows, titles, card edges and the footer. No label sitting on a connector.
- Escape XML characters, especially `&` and `<`.
- Standalone files: no external fonts, no remote resources, no scripts, no online rendering service. Never send repository content to an external system.
- Add a short scope note when upstream producers, downstream behavior or retention are outside the known evidence.
