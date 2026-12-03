---
name: jbw-arch-generate-diagrams
description: Generates editable SVG architecture diagrams of a component from the code of the current branch, backed by evidence and written in the project's language, with five views (system context, functional flow, software architecture, infrastructure, sequence of one scenario). Use when the user asks for a context, functional, architecture, infrastructure, deployment or sequence diagram of a service or module, wants a picture of what a component talks to, how it is built or where it runs, or asks to regenerate existing diagrams under docs/ after code changes.
metadata:
  author: jbwittner
  version: "0.1.0"
  depends-on: "jbw-git-apply-conventions"
---

# Architecture diagrams from code

Produces standalone SVG diagrams of one component, built only from what the code and configuration of the current branch prove. One shared method (evidence, drawing rules, checks) serves several views; each view has its own reference file and template. All paths cited are relative to the root of this skill.

## Views

| View | Question answered | Reference | Template | File suffix (en / fr) |
|---|---|---|---|---|
| Context | What is the component connected to, and what crosses its boundary? | `references/views/context.md` | `templates/context-template.svg` | `-context` / `-contexte` |
| Functional flow | What does each operation receive, do and produce, and which storage changes? | `references/views/functional-flow.md` | `templates/functional-flow-template.svg` | `-functional-flow` / `-flux-fonctionnel` |
| Software architecture | How is the component organized inside, and what depends on what? | `references/views/software-architecture.md` | `templates/software-architecture-template.svg` | `-software-architecture` / `-architecture-logicielle` |
| Infrastructure | Where does it run, what does it need at run time, how do requests reach it? | `references/views/infrastructure.md` | `templates/infrastructure-template.svg` | `-infrastructure` / `-infrastructure` |
| Sequence | For one scenario, who calls whom, in which order, and what happens on failure? | `references/views/sequence.md` | `templates/sequence-template.svg` | `-sequence-<scenario>` / `-sequence-<scenario>` |

## When to use

- "Draw the context diagram of the billing service."
- "I need a functional flow of what this batch job does."
- "Show me how this module is layered and which package depends on which."
- "Make an infrastructure diagram from our Terraform and Helm charts."
- "Draw the sequence of the checkout scenario."
- "The code changed, regenerate the diagrams in docs/."

## When not to use

- UML class diagrams or entity-relationship diagrams.
- Writing or changing infrastructure code (Terraform, Helm, manifests): this skill only reads it.
- A spoken or written explanation of the architecture with no diagram.
- Editing an SVG that does not describe a component (logo, illustration).

## Expected inputs

- **Component**: the module, service or folder to describe. Default: the repository's main component; ask if the repository holds several.
- **Views**: the ones the user asks for. If the request only says "the diagrams", produce context and functional flow, and mention the other views. For a sequence, the scenario (ask if unclear, propose the main one found in the code).
- **Extras**: PNG previews only on request; a companion guide only on request or when a detail does not fit in a diagram.
- **Diagram language**: the language of the project's documentation and business terms; if it is unclear, ask. It drives the visible text, `xml:lang` and the file suffix.

## Language and vocabulary

- All visible text is in the diagram language: titles, roles, arrow labels, legends, notes, and the `<title>` and `<desc>` elements, with a matching `xml:lang` on the root.
- Business words of the project are copied exactly (spelling, case, abbreviations), with no invented synonyms.
- Common technical terms (API, REST, JSON, GET...), product names, API paths and code identifiers stay as they are.

## Steps

1. **Scope.** Read the repository state and the current branch, find the component boundary, and pick the views from the table above. Look for existing diagrams, including under older names or in another language. If some exist, **regenerate** them from the current code instead of patching them; reuse their paths, and rename with `git mv` any file whose name does not match the diagram language. Fix the business vocabulary (list of exact terms) before drawing.
2. **Read the view references.** For each chosen view, read its file in `references/views/`: it lists the evidence to read, what to draw and what to leave out.
3. **Collect evidence.** Read the sources each view asks for and keep an evidence map per view: each element, its source (file and line) and a confidence level. Check thresholds, limits and per-environment values in the code. Without evidence, leave the claim out or mark it as unknown; never invent a box or an arrow. A dependency that only appears in configuration is marked as such.
4. **Draw.** Start from the view template, replace every `[[...]]` placeholder, and apply `references/drawing-rules.md` (cards, arrows, batch order, palette, SVG production). Save each file under `docs/` (or the existing diagrams folder) as `<component><suffix>.svg`.
5. **Validate.**
   - Run `python3 scripts/check_svg.py --lang <code> <file>...` on each diagram: well-formed XML, unique ids, defined markers, accessibility, language, size attributes, no external resource, no leftover placeholder. Fix until it passes.
   - Check every box, arrow and rule against the evidence maps.
   - Render locally at a common screen width (about 1440 px) with a tool available on the machine, and look for clipping, overlaps and broken arrows. Never use an online rendering service.
   - If no allowed renderer is available, say so instead of claiming a visual check.
   - Run `git diff --check`, then delete temporary files (renders, previews not asked for).
6. **Commit**, if the user wants the diagrams committed: follow the `jbw-git-apply-conventions` skill for the branch and the commit (label `docs`, with the ticket scope if there is one).
7. **Report**: a link to each view, whether it was created or regenerated, the reference branch, the evidence gaps marked as unknown, and the validation done (or not done).

## Expected output

```text
Reference branch: feature/csv-export (a1b2c3d)
- docs/billing-context.svg: regenerated (was docs/billing-overview.svg, renamed)
- docs/billing-infrastructure.svg: created (from terraform/ and helm/billing/, prod values)
Unknown: retention of exported files, replica count outside prod (not set in code)
Checks: check_svg.py OK, local render at 1440 px OK, git diff --check OK
```

## Pitfalls

- Never change business code or infrastructure code to match the diagrams.
- Never send repository content to an external system (online renderer, diagram service).
- Never write secret values, account ids, IP addresses or internal hostnames in a diagram.
- Do not merge different APIs, tables or services into one generic card: one card per real source or destination.
- A shape that looks right but has no evidence is a bug: remove it or mark it unknown.

## Resources

- `references/views/context.md`, `references/views/functional-flow.md`, `references/views/software-architecture.md`, `references/views/infrastructure.md`, `references/views/sequence.md`: per-view evidence and content rules; read at step 2, only for the chosen views.
- `references/drawing-rules.md`: shared rules for cards, arrows, batch order, palette and SVG production; read at step 4.
- `templates/context-template.svg`, `templates/functional-flow-template.svg`, `templates/software-architecture-template.svg`, `templates/infrastructure-template.svg`, `templates/sequence-template.svg`: starting points, one per view.
- `scripts/check_svg.py`: structural check of the SVG files (Python standard library, `--help` for details); run at step 5.
- `tests/test-cases.json`: trigger cases for this skill.
