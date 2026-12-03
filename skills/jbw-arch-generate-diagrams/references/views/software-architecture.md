# View: software architecture

**Question answered**: how is the component organized inside, and which part depends on which?

## Evidence to read

- Build files: modules, sub-projects, packages and their declared dependencies.
- Source tree: top-level packages or folders, layer names (controller, application, domain, infrastructure, adapter, port).
- Wiring: dependency injection configuration, module registration, factories.
- Import graph between top-level packages (sample the real imports, do not guess from names).
- Architecture tests or lint rules that enforce layers, if any.

## What to draw

- Building blocks at module or package level, never at class level: entry points, application services, domain, adapters, shared libraries.
- The real organization: layers (top to bottom), hexagonal (domain in the center, adapters around), or modules side by side.
- Arrows mean "depends on" and point from the user to the used part. Say it in the legend.
- External systems as small cards at the edge, linked to the adapter that talks to them.
- A dependency that breaks the intended layering (for example domain importing infrastructure) as an orange warning, only with evidence (file and import).

## What to leave out

- Classes, methods and fields (class diagrams are out of scope).
- Runtime deployment (infrastructure view) and call order (sequence view).

## Template

`templates/software-architecture-template.svg`
