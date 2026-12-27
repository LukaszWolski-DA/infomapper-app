# CLAUDE.md – InfoMapper

Read this file at the start of every session. It is short on purpose; the details are in `docs/`.

## What this is

InfoMapper is a data-modeling application for data warehouse work. Business analysts model concepts, entities and
attributes, describe physical source tables and columns (by hand, or imported and re-imported from a file, a catalog
query's result or DDL scripts, slice 7a), map columns to attributes, and trace requirements to all of it. A re-import
turns every source change that needs a decision into a change to resolve, settled on the system's panel with one undo
step per action (slice 7b, D-56). Source tables and columns carry the workspace's classifications (built-in ones with
fixed codes the rules read, and the workspace's own) and the modeller's notes; an import reads and suggests
classifications, and in Data Vault 2.0 mode a table panel shows its Data Vault reading (slice 7c, D-57). One workspace
holds one model; projects and canvases organise the work on it. Organizations are silos: in development people sign in
with an organization's shared password or the test users' list, create organizations, and owners and admins add,
change and remove people (slice 8, D-58). Panels save one object at a time, each save with the newest version known; a project's name
and description are edited on its home, and a zoom is typed in the top bar (slice 9, D-59, D-60). An attribute can be
copied and pasted into any entity; the copy follows its original's type and Personal data (slice 10c, D-63). Entities
and attributes have an alias; each canvas shows names or aliases in two dimensions, with exceptions per card (slice 11,
D-64). Both home pages have the canvas pages' Undo and Redo on the same history, and a project is deleted from its home
with the canvases only it uses, one undo step (slice 12a, D-65). Canvas tiles show a thumbnail of the canvas's layout and
count its frames, and the workspace home's project tiles show their first canvas's (slice 12b, D-29, AD-32). A text
field keeps what the person typed across fresh pages and after any refusal; a conflict shows the other value under it
with "Use this" and "Keep mine" (slice 13, D-66). Notes and frames
follow the same rule: a note's text keeps its draft on the canvas, in its panel and in the panels' lists, with a "Not
saved" mark after a refusal; a frame's name has the conflict line (slice 14a, D-66). The canvas's own row saves on the
same chain (its look, the names switch, a rename in its tab, its delete), a refused rename keeps the typed name in the
tab with the conflict line, the change-to-resolve actions hold the panel saves of their change's tables, and a page
with unsaved text asks the browser to warn before it is reloaded or closed (slice 14b, D-66). InfoCube is the first
module (slice 15a, AD-33 to AD-35): an organization's licence and a workspace's switch, facts and dimensions as entities
of the dimensional level with a role, a Cube tab, relationships and paste within a level, and source columns mapped to
logical attributes only. A fact has a grain, measures (Σ marks on its rows) and its dimensions with the keys that carry
them; a dimension has an SCD type; every relationship has a role name per end, on its pill, so one dimension plays
several roles (slice 15b, D-68). Dimensional mappings feed a fact's or a dimension's attributes from logical attributes:
lines between rows, drawn by a drag in either direction, with their own panel, approved by reviewers with four-eyes and
sent back to review by D-51's first rule; a dimensional entity's coverage counts what is fed, and "Create dimension from
this…" makes a dimension from a logical entity (slice 15c, AD-36, D-69). Requirements link to facts, dimensions and
their attributes; their scope and coverage run through dimensional mappings (D-31's rule at both levels), the lens and
Focus follow them, a fact's or a dimension's panel shows "Fed from concepts", and the Cube tab's "Bus matrix" shows
facts against dimensions, one dot per relationship (slice 15d, D-70). An entity card header's menu adds an attribute; a
canvas tab's menu (also a tile's on the project home) moves the canvas in its project's order, one undo step, and hides
relationship lines by kind (between entities, between source tables) with a chip in the view-state bar; the browser's
context menu is not shown in the app outside text fields, the description editor, links and selected text; a right drag
pans without a toolbox on every platform, the top bar never scrolls, and the canvas stores its view at once after its own
changes (slice 16, D-71). Outside a concept frame a new entity's, fact's or dimension's concept is chosen in a picker;
element panels link several requirements at once and an entity panel all its attributes; a requirement card links by a
drag from its handle; an entity found by an attribute shows that row; a selected frame resizes from every edge and
corner; an attribute row's menu adds an attribute below it (slice 17, D-72). An attribute may be calculated from others
of its entity with a plain-text rule, counted as mapped or fed and covered through its inputs everywhere, with "=" and a
square on its row; a dimensional mapping may be a Lookup through a dictionary's relationship (slice 18, D-73). A fact has
a type (Transaction, Periodic snapshot, Accumulating snapshot), may be factless and may be an aggregate of another fact; a
dimension has a kind (Standard, Junk) and a history (SCD 0, 1, 2 or Snapshot with its period); an outrigger is derived
from a relationship between two dimensions; the role chip names them (slice 19, D-74). The model is checked as it stands, read only:
duplicate names, calculations also mapped, lost originals, copied keys and relationships without them, and with InfoCube
the facts' hints and the approved feeds the logical model no longer supports; the project home lists them, cards carry a
slanted "!", the status bar counts them and the panels show their own (slice 20, D-75). A logical row dropped onto a source
column maps them as the opposite drag does; the concept picker makes a new concept with the entity, fact or dimension in
one undo step; a requirement gap says "column left the source"; the mapping rule keeps its draft; the settings set a
concept's colour (slice 21, D-76). A dimension has an unknown member, on unless turned off, with a value per attribute
(defaults by type, a value that does not fit its type marked), shown in a fact's Dimensions and as a lookup's placeholder,
with two model checks (slice 22, D-77). A workspace's conventions have one place, the workspace home's "Metadata
conventions" tab: the classification list (slice 7c's dialog moved there) with definitions and own codes the import
matches, the concepts' colours and the naming conventions; a new workspace's built-in classifications are named and
defined in the documentation language chosen when it is created (slice 23, D-78). Entity stereotypes are the workspace's
list in that tab: the five built-in ones renamed and defined, own ones with a code; entities keep codes, cards, the Model
tab and the entity panel show the names (slice 24, D-79). InfoDocumenter is the second module (slice 25, D-80): its
licence and switch, the workspace home's Documentation tab, documents as recipes made from presets (private, or shared
with the workspace; only the author makes a shared one private), a form on one page, and the document page built from
one snapshot of the live model and laid out in A4 pages by Paged.js (title page, contents with page numbers, header,
footer, watermark), printed by the browser; sections Text, Data dictionary, Source-to-target and InfoCube's Dimensional
model, in the workspace's documentation language. Slice 26 (D-81) replaces the form with the editor: the sections on the
left (add, remove up to 50, move, heading, switch), an adaptive preview built in the browser from a snapshot read once
(Auto under 1,000 ms, Exact pages, Quick preview with "Update pages"), the options on the right; every section of the
prototype without figures (InfoCube's Bus matrix too); the dictionary's layouts and its facts and dimensions; and a style
per document (its own language, templates with IBM Plex Serif, paper and orientation, header and footer fields).
Slice 27 (D-82) draws figures: canvases and frames as SVG images drawn from the model by the canvas's own rules (moved to
`src/domain/canvas/`), IBM Plex embedded, as on the canvas or adjusted, whole or in parts, upright or turned; the
Diagrams and Figure sections, Model overview's figures, the dictionary's concept frames, InfoCube's star diagram per
fact, numbering and the list of figures, the smallest names; the page outline for documentation in a canvas's look; the
editor's resizable side panels (a cookie). Slice 28 (D-83) makes the editor easier to work in: its side panels hidden
and shown as the canvas's, with its limits and defaults, in the editor's own cookie in the canvas's format; a
double-click on a section showing the options panel and focusing its first control; the Document panel's folds (Sharing
last, Header and footer and Cover shut at first), each section's options before its heading, named controls, short
segment labels, long-text labels per section; hints under an option that is ticked while nothing in the document uses
it. Slice 29 (AD-37) is the database program's walking skeleton (AD-31 as amended): a Postgres adapter that reads every
port as the local adapter does and refuses every write (the pages then read only), Supabase Auth with a password per
person, the Supabase project `infomapper-dev`, a protected Vercel preview in `fra1`, a timing record and the first
measurement; the local adapter stays for development, the demo and the full e2e run. Slice 30 (AD-38) is slice B,
the writes: Postgres writes each command in one transaction with the workspace's lock (`for no key update`, a lock
timeout and its busy refusal), the access read again and six count rules checked inside the write on both adapters;
the undo history lasts on Postgres (`undo_step`; the local adapter keeps it in memory); the import's upload is gzipped
by the browser; the top bar has a save indicator and a server badge (D-84); "Add person" is disabled online until the
people slice (D-58's note). Slice 31 (AD-39) is slice C: Łukasz's organization KB copied from a copy of a backup of his
local file into `infomapper-dev` (`pg:kb`, again or `--remove`), his own Supabase account (`pg:accounts -- --kb`), backup
and restore by script (`pg:backup`, `pg:restore`), the reset refused while an organization the seed does not make is in
the database, `lock_timeout` 15 s, and the measuring specs taking their workspace and account from variables; the local
file was KB's master until Łukasz's switch on 20 November 2026; since then KB online is the master (AD-39's note).
Slice 32 (D-85, an exception to AD-31's "no new feature slices") is the theme: Light, Dark or System (the default) in the
person's menu, remembered per browser in the cookie `im-theme` that the server reads, `data-theme` on `<html>` from the
first paint, the dark values written once under Tailwind's `dark` variant, `color-scheme` following; no data changes.
Slice 33 (AD-40) is the people slice: "Invite person" replaces "Add person" on both adapters (an e-mail and a role, a
link the inviter copies, 7 days, once; "Pending invitations" with New link and Revoke); the person joins on
`/invite/<token>` (online with their own password, the Supabase account made by the server with the secret key);
online "Change password…" in the person's menu and a one-time "Password reset link" for 24 hours under D1's rule.
Slice 34 (D-86, InfoDocumenter's slice E; feature slices return, AD-31's note) gives the document editor "Markdown" beside
"Print / PDF": a dialog with the document as one Markdown file built at the click from the editor's tree, Copy and
Download .md; figures as Mermaid `erDiagram` blocks in syntax Mermaid 9.4.3, 10.9.5 and 12.3.0 all parse; the PDF
unchanged. The file is for exchange in any Markdown tool; GitHub and Azure DevOps are not targets.
Slice 35 (D-87) builds baselines: the workspace home's "Baselines (n)" tab (after the modules' tabs, before People);
owners, admins and modelers take a named baseline (an immutable content of the model from one read) and rename it,
owners and admins delete it (soft), outside undo, logged; every member compares one with Now or another baseline on the
server (seven kinds, the older state first, references compared by id and shown by name). Slice 36 (D-88) makes documents
from a baseline: a document's "Model state" is the live model or a live baseline, switched at any time; a document from a
baseline is built from its content alone (today's workspace name, organization and people; label canvases not drawn),
its footer and draft mark name the baseline; the section "Changes since a baseline" (the previous baseline by default,
the older state first, the document's scope on either side, compared on the server); the sign-off preset; "New document
from it" and "Make a document" on the Baselines tab; Markdown's front matter names the baseline; a gone baseline's
documents stay and say so; the Documentation list says "created {time}", the same name newest first.
Slice 37 (D-89) is the design system's foundation, the look and not the layout: the tokens (light and dark), one radius
scale, targets of at least 24 px, white pages, and every control of InfoMapper and both modules drawn by the shared
components in `src/ui/components`; nothing moves, the canvas's cards keep their geometry and the generated documents
are byte for byte as before; a guard refuses control styles outside `src/ui`, and `npm run ui:check` checks the screens.
Slice 38 (D-90) is the layout: the canvas's controls in a toolbar floating over the canvas (the layer switch, Focus and
Changes, the four tools as icons, the notation, "Names ▾", zoom, "More" by the toolbar's own room), every fit and
placement leaving it 70 px; the top bar with the path (switchers up to 240 or 280 px, their titles starting with the
full name), the working context (its label at least 40 px), Undo, Redo, the save pair and the account; the homes as
pages up to 1,320 px (the project home in two columns, "Other projects", "Other workspaces in …"); InfoDocumenter's
bar in one 48 px row; list rows whose name wins; the phone (no overlaps at 390 px); the canvas tabs on the tab variants,
the guard without an exception. InfoCatalog is the third module (slice 39, D-91, AD-41), read only and without tables:
an organization's `infocatalog` licence (no switch per workspace), and per workspace the switch "Shown in InfoCatalog to
everyone in the organization" (off by default); with it sign-in opens the landing zone at `/` ("InfoLabs apps": two
tiles) and the top bar has "All apps"; members (never guests) search at `/catalog` the workspaces where they have a role
and those whose switch is on (every word, accents folded, five tiers, kind tabs with counts, the first 200); a drawer
with the item's own address, the keyboard, its characteristics, connected items with "← Back" and its context (canvases,
documents the reader would see); "Open in InfoMapper" with "← Back to InfoCatalog", or the no-role line with the owners.
S39-03's 1 s bar is judged on `dev`'s preview after the merge (on `dev:pg` from the laptop a search takes 3 to 4 s).
Slice 40 (D-92, AD-42) adds dependencies and filters: the drawer's Lineage ("source → model → requirement", to the ends
both ways along mappings, calculations and dimensional mappings; requirements by their scope, a column also by the
attributes it feeds) and Impact (what depends on an item, with its canvases and documents), from one lineage function in
InfoMapper's domain; the facets (Classification, Status, System, Gaps) with live counts, conditions across layers ("has"
or "has no"), the query line with Copy, and `f=` and `c=` in the catalog's address. Its 1 s bar for a filtered search
and the drawer is judged on `dev`'s preview after the merge. Slice 41 (D-93, AD-43) adds the "Lineage table" tab (one
row per path over the ticked columns, from the one lineage function, built on the server, the first 500 drawn; quick
picks, Columns, Show, gaps as breaks from the source to the model, the row filter, three-state sort, "related to", every
setting in the address; it takes the drawer's item or the search as its start when the context changed, follows the
drawer's item and walks a column with ↑ ↓), Markdown of an item, the results and the table and CSV of the results and the
table (streamed by `GET /catalog/export`), and the details window for a second screen (`/catalog/window`, steered over a
`BroadcastChannel` that carries only an item's address); its bars (1 s, 1 s, 2 s) are judged on `dev`'s preview after
the merge. Slice 42 (D-94, AD-44) makes source systems a kind of the catalog and gives every item a catalog entry written
in InfoCatalog and kept apart from the model (a description, up to 10 examples, up to 20 tags; never shown in
InfoMapper, a baseline or a document): the drawer's box "Catalog · written in InfoCatalog" and its dialog for the
workspace's Owners, Admins and Modelers (`catalogWritable`); personal data's examples hidden and real values refused;
one tag list per organization read from its entries; the description and tags searched on the last tier and "#" queries
over tags; the mark "Catalog"; "## Catalog" in an item's Markdown. InfoCatalog's first table, `catalog_entry`, is taken
and restored with its item by undo's cascade but is never an undo step of its own (`ownSteps: false`); its saves go
through `runCommand`. Its 1 s bars (a search, the drawer, a save) are judged on `dev`'s preview after the merge.
Slice 43 (D-95) gives a concept its definition: rich text as an entity's, written from the concept's ⋯ menu in the Model
tab ("Write a definition…" / "Edit definition…", for those who may rename it) in the shared rich text dialog, one Undo
step; the browser's tooltip on the concept's name (one line, 239 characters and "…"); InfoDocumenter prints it as plain
text paragraphs in the Model overview and under the dictionary's concept headings, and Model readiness's first check is
"Concepts without a definition" (older recipes read it ticked where the entity check is, until their next save);
InfoCatalog shows it as a concept's "Definition". No migration.
Slice 44 (D-96, AD-45) says who answers for an item and who writes the catalog: an entry's optional Owner and Data
steward (free text, a person or a group, at most 80 characters; on systems, tables, columns, entities, attributes and
a requirement's steward), inherited along system → table → column and entity → attribute, computed on read; the
drawer's "Responsibility" after the Catalog box ("set here", "inherited from" as a link, a mapping's target, a
requirement's owner from InfoMapper); the names in the entry's dialog with the organization's names as suggestions;
catalog editors per organization (InfoCatalog's `catalog_editor`), granted in InfoMapper's "Organization settings…"
by owners and admins while the licence holds, who write catalog content in every workspace they find without a role
there; InfoCatalog's read-only "Catalog editors"; the facet "Owner or steward", the condition "has / has no owner
or steward", "Owner: …" in the results and "## Responsibility" in an item's Markdown. One migration.
Slice 45 (D-99) is InfoCatalog 2's last: completeness of a logical entity, a logical attribute, a source table, a source
column and a requirement (checks per kind, computed on read: the drawer's meter first among its marks and its section
last, "{met}/{total} filled" among a result's marks while something is missing, "## Completeness" as a task list in an
item's Markdown), the facets Tag (after Classification) and Completeness (after Owner or steward), the condition "Catalog
entry" (no "where"), Tags, Owner and Data steward in the results' exports, and Show's "Tags" and "Owner and steward" in the
lineage table and its exports. No migration.
Slice 46 (D-97) is KB's small items: the data dictionary's "Alias" field and column (on in "Data dictionary for the
business"), the armed delete wrapping, white side panels, the details panel keeping its panel while a new item's row is
on its way and panel labels not selectable, no fresh page after the names switch, a parked mapping input never dropped
silently with the change card's "Already mapped: settle", the Delete key removing the selected cards from the canvas, and
the Markdown dialog opening at once. No migration.
Slice 47 (D-98) is navigation to the canvas: "Show on canvas" in every element panel's kind line (InfoCube's dimensional
mapping too, not the source system) and one show function on the canvas, used by the button, every model check line and
every arrival: the object selected, a hidden row's card opened (for reviewers and readers in the browser only), in the
middle below the toolbar at its zoom from 70 %, else 100 % (fitted at up to it when it does not fit), a row or a card
flashed; not on the open canvas, the canvas that shows most of it opens; a row's icon in "Comes from", "Feeds" and
InfoCube's feed lists and the mapping panels' trace pills place the other end beside the selected card or show it; every
jump is a history place whose entry carries its view, so Back returns to the view before it. No migration.
Slice 48 (D-100, D-101, AD-46) is Help 1: the help page over the whole app ("Help" in the top bar, "Help and examples" in
the workspace menu; chapters A–L, 22 topics active as guides, terms and modules, the other 75 greyed with the help slice
that brings them), a "?" next to twelve panel terms and six modules or features with a popover and "See example →", and
the bike rental example: one read-only workspace "Example – Bike rental", the same for everyone, defined in the
repository as a seed, opened in a window of its own by "Open in example" on the topic's canvas and object; a term topic
shows that canvas as a figure drawn once per build; the mapping panels say "Approved by {person} · {date}". Help goes
with development: a slice updates its help in the same pull request, checked by the help test. No migration.
Slice 50 (D-100's note, AD-46's note) is Help 2a: chapter B's 8 topics (Sources) active, each with its place in the example
(a source system's panel by `?system=`, a column by `?row=`, a table by `?card=source:`); the example's sources story:
before the sign-off each system's first import, WEATHER, DOCK_FEED, GPS data, comments, notes; after it BOOKING's and
FLEET's re-imports and a retirement, run through the app's own commands in the builder (`src/data/example/later.ts`,
`imports.ts`, `tests/example-story.test.ts`); "Learn: B Sources", its "Topic: Source systems" the one canvas in two rows;
chapters C and D's topics still to come say "Help 2b". No migration.
Slice 51 (D-100's note, AD-46's note) is Help 2b: chapter C's 11 topics (the logical model) active, in the chapter's order
with Help 1's Keys and Calculated; the example's logical model before the sign-off (definitions, lengths from the mapped
columns, aliases on "Topic: Aliases", Customer refers Customer, Weather (Context), City Mobility Report (Informative), the
naming conventions), one canvas per term topic, "Topic: Informative entity" the second two-row canvas; Metadata
conventions opens `?tab=conventions`; the "?" of "Role at the right/top end"; chapter D's still to come say "Help 2c". No
migration.
Slice 52 (D-100's note, AD-46's note) is Help 2c: chapter D's 5 topics (mappings) active (46 in all, 51 still to come from
"Help 3"), Four-eyes approval last in the chapter; the example's mappings story before the sign-off (Alex's two Draft
direct copies STATION_STATUS.LAT and LON → Station.geo_point, each with a type problem, the Note on LAT's), one canvas per
term topic in Learn: D Mappings; the "?" of the mapping panel's `Status` and `Inputs`. The example's layout rule: one row,
unless a line would pass through a card, then two rows; eight canvases fixed, the figure test fails any line through a
card. No migration.
Slice 53 (D-100's note, AD-46's note) is Help 3: chapter G's 11 topics (InfoCube) active (57 in all, 40 still to come from
"Help 4"), in D-G1's order with the module first and The bus matrix (a guide) last; the example's star before the
sign-off on three new logical entities (Station Status, Bike Repair, Maintenance Visit, from FLEET's new sheets REPAIR and
VISIT and STATION_STATUS): Fact Station Availability (periodic), Fact Bike Repair (accumulating), Fact Maintenance Visit
(factless), Fact Rental Monthly (an aggregate, avg_price calculated), Dim Rental Flags (junk), Dim Date an outrigger of Dim
Customer and with its unknown member; ten canvases in Learn: G; the "?" of `Factless fact`, `Aggregate of`, a dimension's
`Kind` and InfoCube's own `How the value is carried`; `?dialog={key}` opens a tab dialog a tab of the page offers (the
bus matrix, `src/ui/tab-dialog-arrival.ts`). No migration.
Slice 54 (D-104) is the InfoLabs portfolio: under the start page's two tiles "How InfoLabs fits together" (the flow from
the sources through InfoMapper and InfoCube to InfoDocumenter and InfoCatalog, the platform band) and "What comes next"
(four cards with a status and the legend), and the page `/infolabs`, "What InfoLabs does today, and what comes next" (five
columns with Today and Next, "Next across InfoLabs"), all from one data file; a module's name opens its help topic.
"All apps" is everyone's (never in the example's window) and opens the start page at `/?to=apps`, the InfoCatalog tile
greyed with why for a person who reads no catalog; sign-in keeps D-91's rule; the working context's label gives way
before the switchers (D-90's note). No migration.
Slice 55 (D-100's note, AD-46's note) is Help 4a: chapters E's 6 topics (requirements) and I's 2 guides (baselines) active
(65 in all, 32 still to come: F "Help 4b", H "Help 4c", J to L "Help 5"); the example's BR-4 to BR-8 before the sign-off
(every kind, BR-7 «3 of 4 covered», BR-8 «column left the source», BR-4 linked to a mapping) and the baseline "Hand-over to
developers" after 9 December's changes; "Learn: E Requirements"; a place may select a requirement (`?req=`) or open a
baseline's Compare (`?tab=baselines&dialog=compare:{id}`); Creating a baseline shares the Baselines tab with the module, the
one shared place; the "?" of a requirement's `Kind`, `Part of` and `Coverage` and an element's `Requirements`. No migration.
Slice 60 (D-105, AD-48) is a canvas in a new window: every canvas tab's menu starts with «Open in a new window» (reviewers,
readers and an archived workspace get it alone; never the project home's tiles; hidden in the example), one popup per canvas
(`src/ui/canvas-window.ts`: named `infomapper-canvas-{id}`, 1,400 × 900, found again without loading it), every canvas page
titled «{canvas} · InfoMapper» (`generateMetadata`); the change signal between windows: a `BroadcastChannel` per workspace
carrying only «changed», sent after every stored write (`SaveState.onStored`), canvas pages and both homes refreshing 300 ms
after the last signal and waiting while text is typed and not sent, a save is on its way, a button is held or the page is
hidden (`WindowSync`, `src/ui/window-signal.ts`, the leave guard's `typing`); the working context followed in every window;
chapter F's guide «A canvas in a new window». No migration.
Slice 61 (D-106, AD-49) is the model export: «Export model…» at the end of the workspace home's Overview stats row, for
every member (an archived workspace and the example too), a dialog with `Model state` (live or a baseline), `Format`
(YAML or JSON), the counts, Download and «JSON Schema (model/v1)»; the file `model/v1` holds the model's own state only
(every object with its id, references by name and id, statuses kept; no computed value, no person, no time but the head's
`changed_at`), rich text as CommonMark, the same bytes for the same state; its rules and changelog are
`docs/formats/model-v1.md`. Chapter A's guide «Export the model». No migration.
Slice 62 (D-107, AD-50) is the logical model's import: «Import model…» at the top of the Model tab (Owners, Admins,
Modelers), a dialog «Import a model onto {canvas}» with File (the template, the instructions for an AI agent with Copy,
the JSON Schema, all made for the workspace; a file dropped or pasted, every error with its line) and Review (counts,
`_IMP` renames, key copies, keys that become copies, warnings, a fold per concept); the file `ldm/v1` is model/v1's
logical part with ids optional (a model/v1 export imports too; older draft names read with a warning,
`docs/formats/ldm-v1.md`); everything new in one undo step, the one side's key copied onto the many side as paste copies
(D-63), one concept frame per concept in a row right of the canvas's content; every answer inside the dialog. Chapter
C's guide «Import a model from a file». No migration.
Slice 63 (D-108) is naming rules and the business key check: the Metadata conventions tab's box «Naming rules» (a style per
kind of name, key suffixes for attributes, a maximum length; the preset «Data warehouse»; each change one undo step, in the
table `naming_rule`), two Normal model check groups «Names that break the naming rules» (with «Rename to …», one undo step)
and «Business keys in the source, not in the model» (with «Mark as business key»; AD-28's note went), the import's
warnings and the rules in the AI instructions, model/v1 revision 2's `dictionaries.naming_rules`, the model export dialog's
refusal inside it, and Ctrl+click (Cmd+click on a Mac) as Shift+click on the canvas. One migration.
Slice 64 (D-109, D-110, AD-51) is three small things. **Hiding canvases:** «Hide from my canvas tabs» in a tab's and a
tile's menu and an eye on every tile, per person and project, on the server (`canvas_tab_hidden`), every role, in an
archived workspace too, no undo step; «+N hidden ▾» and a temporary tab; «Show on canvas» prefers a visible canvas.
**«Add context…»:** in the card menu and the entity and table panels, a dialog with the lineage from AD-42's one function
by direction and distance, related entities and requirements, a preview, one undo step, everything added selected; a
fact's «Show its sources» through InfoCube's feeds. **One scrollbar** on the workspace home. One migration.
Slice 65 (D-111, AD-52, AD-53) lets agents read a model over MCP, off unless the server has `INFOMAPPER_AGENT_READ=on` (then
nothing of it shows and no new table is read): read-only tools (eight since slice 69) at `/mcp` with a person's access token, in that person's
rights; the Settings box «Agent access (read)» per workspace (owners and admins; off always, on never in an archived one; the
last five calls), «Access tokens…» in the person's menu (shown once with Claude Desktop's config, 30 or 90 days, revoked in
the row), the example readable by every token; chapter K's guide «Connecting Claude Desktop (MCP)». One migration, run on
`infomapper-dev` on 25 December 2026 (AD-52, with the rollback).
Slice 66 (D-112) is more model checks: seven new groups (keys loaded from the wrong table, types that do not fit, which left
Model consistency, rules that cannot run, optional keys against their relationship, direct mappings that keep a rule with
«Remove the rule», and InfoCube's fact keys without a mapping and dimensions without a business key), the checks' box in the
mapping panel, and «Not finished yet» on the project home (what the model still lacks: shut at first, its kinds too; no
severity, mark or count), also in the agent's `get_model_checks`. Chapter A's guide «Not finished yet». No migration.
Slice 67 (D-113) is keys: a primary key is never empty (marking one turns «Can be empty» off in the same step, the box then
disabled with its reason; the import corrects a file), «Turn off for all {n}» on «Primary keys that may be empty», and «Link as
a copy of…» in a logical foreign key's panel: a dialog with the related entities' primary keys first, what changes before the
click, one undo step. No migration.
Slice 69 (D-114, AD-54) opens agents' reading to any AI tool: «Any tool» first in the token dialog, with Claude Desktop, Claude
Code and VS Code as ready examples; the eighth tool `get_modeling_guide` gives everyone the same modelling rules
(`docs/agent-guide/`); every page has a Content Security Policy. Chapter K's guide is «Connecting your own AI tool (MCP)». No
migration.
Slice 70 (D-115, AD-55) is the chat «Ask the agent»: a window beside InfoMapper (`/w/{id}/ask`) where a person asks about the
open model with their own key of an AI provider, today Anthropic; the browser asks the provider, InfoMapper's server only reads
the model (`POST /w/{id}/agent-tool`) and never gets the key; answers link into the model and can be marked on the canvas (view
only); the key (when remembered) and the conversations stay in the browser. Off without `INFOMAPPER_AGENT_READ`, as slice 65;
on for `dev`'s preview since 27 December 2026. Chapter K's guide «Asking the agent». One migration (`agent_call.access_token_id` may be
null), run on `infomapper-dev` on 27 December 2026.

The product owner is Łukasz. He accepts every slice. He reads Polish and English; code, comments, commit messages
and docs in the repository are in English.

## Sources of truth (read before changing behaviour)

| What | Where |
| --- | --- |
| How the product behaves | `docs/prototype/infomapper-prototype-with-sources.html` (open it in a browser and use it) |
| Why it behaves that way | `docs/decisions.md` (`D-xx` UX, `AD-xx` architecture) |
| Tables, columns, rules | `docs/data-model-v2.md` and `supabase/migrations/` |
| What to build now | `docs/prd/slice-XX-*.md`, the current slice only |

If these disagree, stop and ask. Do not resolve a conflict silently.

## How we work (AD-25)

- **One slice at a time.** Build only what the current PRD asks for. Do not add features, screens or options that
  are not in it, even small ones. Put ideas in `docs/ideas.md` and mention them at the end of your answer.
- **Work in the steps the PRD lists, and stop after each step** with a short summary of what changed and how to
  check it. Wait for Łukasz before the next step unless he said to continue.
- **Step 1 checks the PRD against the code.** A PRD is a proposal to verify, not a specification: it is written
  without reading the code (The slice cycle, 1). In step 1, check every item, decision and acceptance
  criterion against the code, `docs/decisions.md` and the earlier slices' acceptance docs, and write into
  `docs/prd/slice-XX-acceptance.md` where the PRD is wrong, contradicts the code or a decision, duplicates what the app
  already has, misses what the code needs, or costs more than it assumes (data model, undo, change events,
  performance), each with the files and functions behind it and a proposal. List the differences between the
  reference prototype and the app that the slice touches. No application code in step 1; Łukasz answers before step 2.
- **One branch per slice** (`slice/00-skeleton`, …), small commits in Conventional Commits style
  (`feat:`, `fix:`, `test:`, `docs:`, `chore:`). Never push to `dev` or `main` directly.
- **Branches (chore/dev-branch, 18 November 2026):** `dev` is the integration branch and the repository's default.
  Every slice, `fix/` and `chore/` branch starts from `dev` and its pull request goes into `dev`; nothing merges into
  `main` except `dev`, in a release (The slice cycle, 8). A hotfix path into `main` comes with production (slice D).
- **Done means:** the PRD’s acceptance tests pass, `npm run lint`, `npm run typecheck` and `npm test` pass, the full
  run (Testing, "Test runs") passes, and you have described anything you assumed.
  A report's "typecheck passes" means `npm run typecheck` on the whole project, never a narrower tsc call.
- Help goes with development (Definition of Done)
  A slice that changes what a user sees or does updates the help in the same pull request:
  - a new feature or term: its help topic, its "?" and its place in the example's seed;
  - a changed feature, label or behaviour: the topics that describe it, their "?" labels and the example;
  - a removed feature: its topics, its "?" and its part of the example.
  The help test must pass: every label carrying a "?" exists in the app, every "Open in example" object exists in the seed.
  A fix or chore updates the help only when it changes a label or a behaviour a topic describes.
  The topics still to come are listed in docs/help/README.md with the help slice that brings them.
- **The portfolio goes with development** (Łukasz, 11 December 2026; slice 54). A slice that adds or changes a capability
  users see, or moves a roadmap item (idea → designed → in build → live), updates the start page's portfolio
  (`src/domain/portfolio/portfolio.ts`) in the same PR: the item's line under its app, its status, the "What comes next"
  cards and the date (`asOf`). A fix or a chore does not.
- **The checks go with development** (Łukasz, 24 December 2026; slice 66). Every slice that changes how the app works asks
  whether a model check (D-75, D-112) changes, goes or is added, and says the answer in its acceptance doc: a new kind of
  mistake a person can now make, a check the change makes wrong, a thing the model can now lack («Not finished yet»).
- **Rules go with development** (Łukasz, 26 December 2026; slice 69). A slice that changes what a model can hold, a label, a
  tool, an export field, a check or the example an agent's rules name updates `docs/agent-guide/` in the same pull request and
  runs `npm run guide:build`; its test (`tests/agent-guide.test.ts`) must pass. The rules stay general: no project's own
  choices, nothing of a client, nothing of one AI provider.
- **When unsure, ask.** A question costs less than a wrong guess.

### The slice cycle (Łukasz, 9 November 2026)

1. **Decisions, prototype, PRD.** A slice starts with design decisions (options and a recommendation; Łukasz decides),
   then the prototype is changed and Łukasz accepts it, then the PRD is written from the docs and the accepted
   prototype, without reading the code. Step 1 checks it against the code.
2. **Two paths.** The PRD says which. The light path (two steps: step 1, then build and close) is for a small slice
   that changes no data and no shared infrastructure (the list in "Test runs"' exception). The full path (three or four
   steps) is for a slice that changes the data model, the local file's format or shared infrastructure; changing shared
   infrastructure as the PRD plans it is allowed in a slice, with a full run in that step (the same exception).
3. **Files from Łukasz.** A PRD or prototype he hands over is in his Downloads folder. Copy it into the repository, check
   it with `cmp` and against the SHA-256 the prompt gives, and stop if either differs. The prototype in
   `docs/prototype/` is replaced by the version accepted for the slice, under the same file name
   (`infomapper-prototype-with-sources.html`).
4. **A defect in shared infrastructure is fixed outside slices** (the list in "Test runs"' exception): repairing a
   defect found during a slice goes to its own `fix/…` branch from `dev`, one thing per branch, with its own PR into
   `dev` and its own full run. The slice reports it and does not fix it. Changing shared infrastructure as a PRD plans it is allowed
   in a slice (the full path, 2).
5. **CI early.** Open a draft PR for the slice's branch into `dev` at step 2, so CI runs on every push. Never add the label
   `full-e2e` or start the E2E workflow unless the step or Łukasz says so. The exceptions are explicit: the single-file
   check for a failing test, and the full runs the "Test runs" rules require.
6. **Stop rather than decide.** Stop and report when: a performance bar is missed (a gate, Testing, "When to measure";
   report the split, do not optimise further or add deferred or incremental computation on your own); more earlier specs
   change than the acceptance doc lists; a measuring sitting cannot start (never close or change Łukasz's programs); KB
   would need a write (the local file's format upgrade on KB happens only in Łukasz's own manual acceptance, after the
   backup "Łukasz's test model" requires). KB is read only on a copy of a backup, printing counts only.
7. **Closing.** The last step updates the docs and quotes every new or changed decision (D-, AD-) in full for Łukasz's
   approval; the full run goes ahead on the final commit without waiting for it (a later commit keeps the run valid as
   "Test runs" allows). It ends with the manual acceptance steps. Merge into `dev` and tag only on his command; that
   command's prompt holds the merge and only what he asks for, and first checks that the approved decision texts are
   committed and CI passed on the last commit, stopping if not. The slice's tag (`slice-30`, …) goes on the merge commit
   into `dev`.
8. **A release** (chore/dev-branch): `dev` reaches `main` only in a release, on Łukasz's command: a pull request from
   `dev` into `main`, merged with a merge commit (never a squash or a rebase, which would split the two histories).
   Before it, `git log --no-merges dev..main` is empty: the only commits in `main` that `dev` lacks are the releases'
   merge commits. It needs no full run of its own when `git diff --stat <tested>..dev` is empty, `<tested>` being the
   commit of the last full run on what was merged into `dev`; otherwise one full run on `dev`'s head first. The
   release's tag goes on `main`'s merge commit: `release-YYYY-MM-DD`, with `-2`, `-3` for a second or third release the
   same day.

## Architecture rules

**Layers (AD-19).** Code lives in `src/`:

```
src/domain   pure TypeScript: types, commands, validation, business rules. No React, no Next.js, no database.
             Since slice 27 also the canvas's pure drawing rules (`src/domain/canvas/`: cards, geometry, text widths,
             lines and their routes, frames, requirement cards, traces), which `src/canvas` re-exports.
src/data     repository interfaces and their adapters: the local JSON-file adapter (AD-29) and, since slice 29, the
             Postgres adapter (AD-37; writes since slice 30, AD-38).
             Only this layer touches stored data.
src/app      Next.js App Router routes, server actions, route handlers, screens.
src/ui       shared UI components (shadcn/ui based).
src/canvas   the modeling canvas.
tests/       repository-level checks outside the layers (e.g. the layer rules). Not application code.
```

Imports go one way: `app` → `canvas` → `ui` → `domain`; `app` and `canvas` may also skip a step (e.g. `canvas` → `domain`);
`app` → `data` → `domain`. `ui` never imports from `canvas`. `domain` imports nothing from the other layers.
`npm run lint` enforces this (`eslint.config.mjs`). Code in `src/domain` imports `src/domain/canvas` as
`@/domain/canvas/…`: the layer rule reads a relative `../canvas` as the canvas layer and refuses it (slice 27, AD-19's note).

**Modules (AD-33, slice 15a).** A module's code is in `src/modules/<module>/` in the same five parts (`domain`, `data`,
`ui`, `canvas`, `app`), each under its layer's rules; a module part may import InfoMapper's layers, **InfoMapper's layers
never import a module** (lint, with probes in `tests/layer-rules.test.ts`). `src/compose/` is the **composition root**:
the only code that names the modules, imported only by `src/app` (it may import `domain`, `data`, `ui`, `canvas` and the
modules, never `app`). A module reaches InfoMapper only through these extension points (AD-33 names the first two and points here: keep this
list up to date in each sub-slice):
- **Tables:** the table registry (`src/compose/tables.ts`: `UNDO_TABLES`, `STORE_SCHEMA`, `ComposedDb`). The build fails
  when a module's table is missing from undo, the local adapter's rules or the data file's shape;
  `tests/table-registry.test.ts` (the guard test) checks every table the migrations create against them, and a table
  that is not registered is refused loudly, never skipped. Since slice 18 a module's column added after its table had
  rows has a default (`TableRules.defaults`, read by the store's `modules.list` and `loadForUndo` through `readRows`) and
  an undo image default (`ModuleUndoTable.defaults`), with no file format (AD-33). Read a module's table only through a store made with
  `getDataStore(STORE_SCHEMA)` (the default store knows InfoMapper's tables only and throws).
  **Since slice 35 every table has a baseline flag** (`BASELINE_TABLES` in `src/domain/baseline/tables.ts` for
  InfoMapper's, a module's own record, joined in `BASELINE_FLAGS`; `BASELINE_MODULE_TABLES` are the module tables a
  content holds): "in" puts the table's live rows into a baseline's content, "out" leaves it out; the guard test fails a
  table without one. **A later table** decides its flag; a later change of a stored shape of an "in" table adds a step
  to the content's upgrade chain (`src/domain/baseline/upgrade.ts`, `SNAPSHOT_SCHEMA`) and a fixture test
  (`tests/baseline-upgrade.test.ts`, `tests/baseline-shape.test.ts` compares the fixture's shape with the columns).
- **Cascades:** `moduleCascade` (`src/domain/commands/module-cascade.ts`, run by `runCommand`): a module's rows that
  point to a deleted InfoMapper row go in the same change group; the parents are the ones the module registered for undo.
  Since slice 42 (AD-44) a module's undo registration may say `ownSteps: false` (`ModuleUndoTable.ownSteps`,
  `UndoTables.noOwnSteps`): its rows follow their parents and come back with a revert, but a change group that writes only
  such tables is no undo step (`isUndoable`). InfoCatalog's `catalog_entry` is the first such table.
  Since slice 15c a table may also go whole with a row that points to it (`goesWhole` in its undo registration, Q-5):
  a dimensional mapping goes when the cascade deletes one of its inputs; an input removed on purpose leaves it. Since
  slice 18 a row may outlive a row it points to (`follows: [column, table, rule]`, F16): when that row is deleted, the
  module's pure rule changes it in the same change group or leaves it (InfoCube: an approved lookup whose relationship
  goes is sent back to review, keeping the id; since slice 19 an aggregate's base is cleared when its base fact goes).
- **Older rows and reverts** (slice 19): a module changes its own rows' shape with `TableRules.upgrade` (pure,
  idempotent), which the local adapter runs on every row of the table when the file is loaded, before any read, check or
  write (`upgradeRows`; InfoCube's `scd_type` became `history`). A module refuses a revert with
  `ModuleUndoTable.revertRefusal`, called by undo for each table the revert touches, beside InfoMapper's own checks
  (InfoCube: no aggregate of itself, at any depth, and no aggregate of a deleted fact).
- **Rules InfoMapper's commands take as arguments** (`src/compose/model.ts`, e.g. `relationshipOneEnd`) and the level
  rules on every write set (`src/domain/model/levels.ts`: `levelWritesRefusal`, `mappingWritesRefusal`).
- **Pages:** `ModuleView` (`src/ui/modules.ts`, built by `moduleView` in `src/compose/view.ts`): plain data and server
  actions (an entity's role, left panel tabs, creates for the tab and the toolbox; since slice 21 a create's
  `EntityCreateInput` takes `newConcept: { name }` in place of `conceptId`, exactly one of them, and the module passes it
  on to InfoMapper's `createEntity`, which makes the concept in the same change group and names the undo step), handed down through
  `ModulesProvider`, `buildTree` and `buildCards`; delete previews (`moduleEntityDependents`); the settings' boxes
  (`settingsBoxes`); the module's CSS (`src/compose/styles.ts`); its demo data (`src/compose/seed.ts`). Since slice
  15b `ModuleView` also has `rowMarks` (classes on an attribute's card row by attribute id, through `buildCards`' last
  argument to `CardRow.mark`; `withClips` counts `ROW_MARK`), `attributeDeletes` (what an attribute's delete takes
  along, for its second click: `also` and `then`, joined by `attributeDeleteParts` in `src/app/_panels/fields.tsx`, the
  panel's and the canvas menu's) and `data` (each module's own rows for its panel sections, keyed by the module,
  without `created_*` and `updated_*`; InfoMapper never reads it). Since slice 15c:
  - `rowFeeds` (by attribute id: `n` inputs, the row dot's `title`, the entity panel's `list` text): a module's own
    coverage of a row, read by the card's dot, the Mapped filter, the coverage bar, the entity panel, the Overview
    (`coverage` in `stats.ts`) and the thumbnails; `EntityRole.feed` gives the words ("fed", "no feed", the titles).
    The homes and the thumbnail route read it through `moduleRowFeeds` (`src/compose/view.ts`, the composed store);
  - `AttributeDelete.toast` (the delete toast's parts, P10);
  - `moduleView` takes the page's change events: a module's four-eyes reads its own change log with
    `lastContentEditor(row, events, log)` (`MappingLog`, `src/domain/model/mapping-rules.ts`).
  - Since slice 18 `relationshipDeletes` (by relationship id: the `then` parts of a relationship's second click), read
    by the relationship panel and the line's menu; without it a relationship is deleted at once.
- **Canvas lines and objects** (slice 15c): `CanvasLines.modules` (`ModuleLineData`, `src/canvas/line-data.ts`; built
  by `moduleLines` in `src/compose/view.ts`): lines between entity rows, drawn from what the module says (a class, a
  colour, an end mark, a chip). Code that does not know them leaves them out (as `sources`); hover, Focus, the Changes
  view, collapsed frames and the miniature handle them. Their selection is `{ t: "ext", kind, id }`, a history place.
  `CANVAS_EXTENSIONS` (`src/compose/canvas.ts`, apart from the index): per kind a `CanvasExtension`: `useHandlers`, a
  hook the canvas host calls once per render with `CanvasExtContext` (its line's text when gone, its menu, Delete, a
  row's drag with what it lights and its drops (since slice 21 a logical row's drop on a column is InfoMapper's: the
  canvas host composes its own target, the table cards, with the module's drag; `canvas-host.tsx` `rowDrag`, `dropRow`), `cardMenu` items before "Delete from model…", an `overlay` such as its
  own dialog), and its `Panel` in the details panel (`src/canvas/extensions.ts`).
- **Panel sections** (slice 15b): `PANEL_SECTIONS` (`src/compose/panels.ts`): the entity, attribute and relationship
  panels render every module's section of their kind (the entity's after its definition, the attribute's before it,
  the relationship's before its actions) and pass only the panel's own props. A module's section saves on the chain
  (`saveRow`, `saveRows`, `useChoice`, `TextField` with `keep`) through its own actions. Since slice 15c
  `attributeFeeds`: after InfoMapper's "Comes from", which a dimensional attribute does not show (its feeds are the
  module's).
- Server actions a module's `app` part needs from InfoMapper live outside "use server" files (`src/app/_lib/model-command.ts`):
  every export of a "use server" file is a server action. `CREATE_ACTIONS` is in `src/compose/actions.ts`, apart from
  the index, so tests that import `@/compose` never load server-only code.
- **Requirements and the Cube tab's dialogs** (slice 15d):
  - `AttributeFeeds` (`src/domain/model/requirements.ts`): what feeds a dimensional attribute (`{ id, approved,
    typeConflict, inputs }` per mapping), an optional last argument of `lookupModel`, `buildRequirementIndex`,
    `requirementScope`, `requirementCoverage`, `requirementsOf` and `coverageDelta`; without it every result is the old
    one. The module builds it (`cubeRequirementFeeds`); a canvas page derives it from `ModuleView.data` with
    `requirementFeeds` (`src/compose/feeds.ts`, pure), and `ModulesProvider` (with the page's `model`) provides it to
    the browser as `RequirementFeedsCtx` (`src/canvas/fade-canvas.tsx`, `useRequirementFeeds`): the canvas, the
    inspector and the import review read it. The homes and `sourceDeleteImpactAction` read it with `moduleFeeds`
    (`src/compose/view.ts`; `moduleRowFeeds` is its `rowFeeds`). **A later caller of the requirement index** passes the
    feeds.
  - The scope's `feeding` and `feeds` (present only with a feed), the index's `attributeCoverage`, `gapReason`
    (`GAP_REASONS`, one set at both levels) and `isDimensional`; `Lit.lines` (a requirement's Focus lights only its own
    module lines; `litModules`).
  - `ModuleTab.actions` (`src/ui/modules.ts`): buttons after a tab's creates, for every role, that open the dialog
    `TAB_DIALOGS[key]` (`src/compose/tab-dialogs.ts`) with `TabDialogProps` (`openEntity`, `openRelationship`); the bus
    matrix reads its rows on demand through `modelRead` (`src/app/_lib/model-command.ts`: session, membership, an
    unlocked organization, a read only).
  - `PANEL_SECTIONS.entityFeeds`: where a logical entity's "Feeding sources" are, which a fact or a dimension does
    not show ("Fed from concepts").
- **Model checks** (slice 20, D-75; more since slice 66, D-112): InfoMapper's rules and the index are `src/domain/model/checks.ts` (`modelChecks`,
  `checkIndex`, `projectScope`, `coverageGapText`, `CHECK_TEXTS`); a rule gives `CheckItem`s (what it opens, the panels
  that list it, its marks, the entities it names) whose words are built by `text()` only where they are shown
  (`lineOf`). A module adds `ModuleChecks` (its groups, its topic and its empty-text part) through `src/compose/checks.ts`:
  `cubeModuleChecks`, `pageModuleChecks` (a canvas page, from `ModuleView.data`), `pageCheckIndex` (the browser's index),
  `extEntities` and `extGoneText` (`?ext=`); the home's one read of a module's rows is `moduleHomeData`
  (`src/compose/view.ts`). The rules read the requirement index's `lookup` (`RequirementIndex.lookup`) and a cube index
  passed in. A canvas page's index lives in `ModulesProvider` (with the page's one requirement index,
  `RequirementIndexCtx`, `ChecksCtx`, `src/canvas/checks.ts`). **A later rule** is a group of `CheckItem`s, its texts in
  `text()`; **a later caller of the requirement index** on a canvas page uses the page's (`usePageRequirementIndex`).
- **Document sections** (slice 25, InfoDocumenter): the content tree's node types (`src/domain/document/content.ts`,
  `DocNode`) and the section contract (`src/domain/document/sections.ts`) are InfoMapper's domain, since modules never
  import each other. A section kind (`DocumentSectionKind`: its stored `type`, a module's with its prefix, `cube.dim`;
  `available(workspace)`; the `presets` it ends; `defaults`; its options' Zod schema) is what the recipe stores and the
  commands check; `DocumentSectionType` adds its `module` (the name in a skipped section's note), its `label` per
  documentation language, an optional `heading` from its options, the module `tables` it reads and its pure `build`.
  `build` reads the document's model state only (`DocumentState`, `src/domain/document/state.ts`: one snapshot and the
  app's indexes over it, `documentStateOf`; never a store); shared pieces are `src/domain/document/blocks.ts` (runs, the
  mapping filter's rule, `relationshipsBlock`). `DOCUMENT_SECTION_TYPES` (`src/compose/documents.ts`, also as
  `DOCUMENT_SECTION_KINDS`) joins InfoDocumenter's own (`text`, `dict`, `s2t`, `builders.ts`) and InfoCube's
  (`CUBE_SECTION`, its words in `document-words.ts`); `DOCUMENT_TABLES` is what a document's snapshot reads (the types'
  `tables` and the feeds'), and `documentStateFor` builds the state with InfoCube's requirement feeds, so InfoDocumenter
  never names a module or its tables. `buildDocument` (`src/modules/infodocumenter/domain/document.ts`) makes the whole
  tree; a section whose type no module knows, or whose module is off, is kept, skipped and named in a note.
  Since step 4 a type may give `optionChecks` (its boolean options as the form's check boxes, plain data), so the form
  draws a module's options without knowing the module.
  **Slice 26 (D-81):**
  - The content tree's kinds (`content.ts`): runs with a chip, a circle mark, a swatch, a coverage bar, a notation end,
    a status line, dots, a tick, a reference; nodes `list`, `cards`, `group` (an entity's block, `keep`, its concept's
    `mark`), a table's `style`, a heading's `swatch` and `number`. The renderer is `document-html.tsx`.
  - `longTextTable` (`blocks.ts`): long texts under each row, after the table numbered, or a column (D1).
  - `SectionBuildInput` has the style's `notation` and `keepRows`; `SectionScope.tableIds` is the source tables in scope
    (`sourceTablesInScope`, `scope.ts`, F13).
  - **What a module gives a document:** `DocumentContributions` in `DocumentState.modules` (`state.ts`): whether the
    dimensional level is drawn, an entity's role in a language, the module checks; `documentStateFor` joins InfoCube's
    (`cubeDocumentRoles`, `cubeModuleChecks`). A type may give a `description` and an `optionNote`. `AttributeFeed` has
    an optional `status`.
  - InfoDocumenter's sections are `builders.ts` (text, dictionary, source-to-target), `sections-model.ts` (overview,
    conventions), `readiness.ts` (with the weak-definition rule), `sections-sources.ts`, `sections-requirements.ts`; the
    shared pieces are `parts.ts`. InfoCube's Bus matrix is `CUBE_BUS_SECTION`.
  - **The recipe:** `style` and each entry's `heading` and `newPage` (`domain/style.ts`, `upgradeDocument` as the
    table's row upgrade, no file format); the commands add, remove (at most 50) and move a section.
  **Slice 27 (D-82): figures.**
  - **The drawing:** `figureDrawing` (`src/domain/document/figure.ts`, pure: the snapshot's canvases, frames, cards,
    labels and label links, never notes) draws an SVG with the canvas's rules from `src/domain/canvas/`; its box is
    `figureBoxOf`. The page geometry (papers, margins, a figure's room, sizes, orientations, parts, the editor's line, the
    page outline's pages) is `src/domain/document/page.ts`. The content tree's kinds `figure` (`DocFigure`) and `legend`;
    `figure-node.ts` turns a drawing into nodes (`figureNodes`) and makes a section's kit (`sectionFigures`).
  - **What a section draws figures with:** `SectionBuildInput.figures` (`SectionFigures`): `list(entries, { notation,
    warnPt, canvasHeadings })` for a section's stored figures (`FigureEntry`, `src/domain/document/figure-entry.ts`,
    shared with a module's options) and `placed(...)` for cards a section placed itself (InfoCube's star,
    `src/modules/infocube/domain/star.ts`). InfoDocumenter makes the kit in the document's words (`documentFigures`,
    `figures.ts`), lazily: a document without figures reads nothing for them. `SectionScope.canvasIds`: the scope's
    canvases (every live canvas with no project ticked).
  - **What a module gives a figure:** `DocumentContributions.figures` (`FigureContributions`: roles in a language, row
    feeds, lines; InfoCube's `cubeFigureContributions`). **A module's options as plain fields:** `optionFields`
    (`SectionOptionField`: check, seg, select, label, hint, `figures`, `figureSize`, `figureLines`, each with `when`),
    drawn by the editor's `ModuleOptions`; `optionChecks` still reads as check boxes.
  - Figures are numbered by `buildDocument` (keys `{section}:{figure}`), which lists them (`tree.figures`) and gives the
    list of figures' heading (`tree.listOfFigures`). Diagrams' figures are made with the section from the scope's
    canvases (`diagramCanvases`: the projects in the order made, each in tab order, then with no project ticked the
    canvases in no project), by New document, "+ Add section" and the demo.
  - **In the pages:** each figure's SVG once in a hidden holder; the page makes one blob per figure with IBM Plex's
    unmodified files embedded for the faces it uses (`ui/figure-images.ts`, `app/figure-fonts.ts`), and each part's
    `<img>` shows its region (`#svgView(viewBox(…))`). The editor's figure editor is `app/figure-editor.tsx`; a caption's
    draft reaches the preview as `fig:{section}:{figure}` (`ui/drafts.ts`). The editor's side panels:
    `app/panel-handles.tsx`, the widths in the cookie `im-doc-panels.{user}` (`ui/panels-cookie.ts`).
- **The page outline on the canvas** (slice 27, D-82): `ModuleView.pageOutline` (a module offers it; InfoDocumenter
  while it is on, `moduleView`), handed to `CanvasLookProvider` (`outlines`); the key is the canvas's look
  (`CanvasLook.pageOutline`, present only while on; `applyLookPatch`, `sameOutline`), its control `PageOutlineControls`
  (`src/canvas/look.tsx`) under Canvas look, its layer `src/canvas/PageOutline.tsx` behind the frames: mounted only while
  on (no element off), the pages from `outlinePages`, the box from React Flow's store by `figureBoxOf` (never notes),
  kept while a card is dragged. **A later layer that reads the cards' places** reads them the same way, never by
  re-rendering `ModelCanvas`.
- **InfoDocumenter's editor** (slice 26): `app/editor.tsx` (the panels), `app/preview.tsx` (the modes; a layout off
  screen, swapped in when done; a newer change stops a running layout by failing its next page; finished pages stop
  watching their size; known limitations), `app/section-options.tsx` (each type's options from one spec),
  `app/style-panel.tsx`, `ui/drafts.ts` (the text fields' drafts in the preview). The snapshot comes from
  `documentSnapshotAction` once when the editor opens (`app/snapshot.ts`: people as id and name only); the tree is built
  in the browser (`src/app/_lib/document-sections.ts`, pure). The document's CSS is `ui/document-css.ts` (`pageCss` with
  the paper and orientation, `styleCss`, `quickSheetCss`). IBM Plex Serif loads only on the editor and the document
  page (`src/app/fonts/plex-serif.ts`).
  **Slice 28 (D-83):**
  - **The side panels:** `app/panel-handles.tsx` (`useDocPanels`: which panels show, `toggle`, `show`, the widths written
    to the body during a drag; `PanelToggle`, `PanelHandles`; the body's classes `nol` and `nor`, a hidden panel `inert`).
    The limits, defaults and format are the canvas's (`src/ui/side-panels-cookie.ts`, imported unchanged); the cookie
    is the editor's own (`ui/panels-cookie.ts`, `im-doc-panels.{user}`, which still reads slice 27's widths-only value).
    The canvas's `side-panels.tsx` is not shared: it shifts the canvas's view and has the narrow overlay.
  - **One field:** `app/field.tsx` (`Field`, `useId`): a single control takes the field's `id` (`<label htmlFor>`), a
    group `aria-labelledby` (`Seg`'s `labelledBy` and `describedBy`), the hint `aria-describedby`. **A new control in the
    editor's panels** goes in a `Field` (S28-06 checks every control's name).
  - **Folds:** the canvas's `Fold` (`src/app/_panels/fields.tsx`) has `startShut` (shut until opened by hand, remembered
    under `infomapper:sections-open`) and `storeKey` (a prefix, the editor's `doc:`); without them a fold behaves as
    before (D-35).
  - **Hints:** `domain/hints.ts` (`sectionHints` from the section's scope as the builders read it, `sectionScopeOf`;
    `styleHints`), shown under their option. **A later option that can show nothing** gets its hint there, under the same
    rule: ticked, and nothing in the document uses it.
  - **The double-click** (`open` in `editor.tsx`) shows the options panel, scrolls it to its top and focuses the first
    control of `[data-de-props]` (the section's own options).
  **Slice 34 (D-86): the Markdown.**
  - **The renderer** is pure, in InfoDocumenter's domain: `domain/markdown.ts` (`documentMarkdown`, `markdownFileName`,
    `localTimestamp`, the escaping) and `domain/mermaid.ts` (`figureDiagram`, `erDiagram`, `MERMAID_MAX_CHARS` 40,000).
    It reads the same content tree as the HTML; the dialog is `app/markdown-dialog.tsx`, the text built at the click
    (`openMarkdown` in `editor.tsx`, the recipe with its drafts over the editor's snapshot).
  - **The tree's additions the HTML never reads:** `DocFigure.content` (`FigureContent`, filled by `figureDrawing`: the
    cards with their shown rows, frames, relationships, source keys, mappings, module lines, requirement cards) and a
    table's `long` with each row's `longCells` (the "Under row" long texts by column, from `longTextTable`).
    `ModuleLineData.status` (InfoCube's lines). **A later section kind** writes
    Markdown through the tree; a later tree field the Markdown needs is added the same way, with
    `tests/document-markdown-html.test.ts` showing the HTML unchanged.
  - **The rules as tests:** `tests/document-markdown.test.ts` (the nine rules over the text, every Mermaid block parsed
    on the dev dependencies `mermaid-v9`, `mermaid-v10` and `mermaid-v12`; `overrides.d3` holds `d3` at 7.9.0 so React
    Flow's `d3-*` packages do not move) on the documents of `tests/lib/markdown-documents.ts`; both adapters in
    `tests/contract/reads.test.ts`.
- **A module's own pages** (slice 25, step 4): the routes stay in `src/app` (`/w/{ws}/d/{id}` and `/view`), load the
  shell and render a module's pages through `src/compose/documents-pages.tsx`; `loadShell`'s `rest` keeps such a path for
  the locked organization's return (F27). The pages render `AppShell` with a `trail` (the breadcrumbs after the
  workspace: Documentation › the document, step 4b), and a document the person can no longer open redirects to the
  tab with `?gone=document`, whose toast the home shows from `HOME_GONE` (`src/compose/home.tsx`), never a 404. A module's app part reads the composed sections and store through
  `src/app/_lib/documents.ts` (`composedStore`), as it reads `model-command.ts`. **The document page** renders the content
  tree with React (`document-html.tsx`, every model text escaped; never HTML built from strings) into a hidden source,
  and `PagedView` (`paged-view.tsx`) hands a copy and the document's CSS (`document-css.ts`) to Paged.js 0.4.3 (pinned,
  `next.config.ts` aliases `pagedjs` to its bundled ES module: its source breaks under Turbopack), which lays out A4
  pages in `document-host`; print shows those pages alone. The document is set in IBM Plex Sans (Serif comes with
  slice B's templates).
- **The workspace home's module tab** (slice 25): `HOME_TABS` (`src/compose/home.tsx`, `HomeTabSource`: `shown(access)`
  and its `ModuleHomeTab`, `src/ui/home-tabs.ts`) after Overview; `chosenHomeTab` opens Overview for a `?tab=` that is
  not shown. InfoDocumenter's Documentation tab is the first (slice 25, step 4).
- **One snapshot of a workspace** (slice 25, F1): `store.snapshot(workspaceId, tables)` reads the model, requirements,
  projects, cards, people, the organization and the named module tables from one state of the data
  (`workspaceSnapshotOf`, `src/domain/model/workspace-model.ts`); `store.model.load` reads the model by the same pure rule
  (`workspaceModelOf`: the live filter, the orders, the lost originals). **A later reader that needs the model and a
  module's rows together** uses the snapshot, not several reads.
- **A module's own objects outside the model** (slice 25, AD-05's addition as proposed): the core action
  `module.own_objects` (every role, never in an archived workspace); the module adds its own rules on top
  (InfoDocumenter's `rights.ts`). A module table outside undo registers as `"outside undo"` (`ModuleTableClass`): its
  writes keep their change events and are never an undo step.
- **Baselines** (slice 35, D-87): the domain is `src/domain/baseline/` (`content.ts`: `baselineContentOf`, the content
  projected from `store.snapshot`, `baselineSummary`, `snapshotWriteRefusal`; `upgrade.ts`; `compare.ts`:
  `compareBaselines`, `filterChanges`, `olderFirst`; `words.ts`: `COMPARE_WORDS` per documentation language, shared with
  slice 36; `names.ts`), the commands `src/domain/commands/baseline.ts` (outside undo), the composition
  `src/compose/baselines.ts` (`baselineContentNow`, `compareWith`), the actions `src/app/_actions/baselines.ts`, the tab
  `src/app/w/[workspaceId]/_components/baselines.tsx`. **The content never travels with the row:** the domain's
  `Baseline` has no `snapshot`; the insert carries it, change images leave it out (`IMAGE_LEFT_OUT`), both adapters
  refuse an update carrying it; Postgres reads name their columns (`ROW_COLUMNS`, `STORE_ONLY_COLUMNS`), the local
  adapter keeps each content in `<data file>.baselines/<id>.json` (`baselineFolder`). The port is `baselines.list`,
  `listAll`, `get`, `content` (through the upgrade chain). **A comparison** compares a reference by its id (a list as a
  set) and shows it by name (`Short`'s third element, `keyOf`): **a later field that points to a row** does the same.
- **Documents from a baseline** (slice 36, D-88):
  - **The model from the source:** `snapshotOfContent` (`src/domain/baseline/content.ts`, the inverse of
    `baselineContentOf`) reads a content back as a `WorkspaceSnapshot` (the live workspace's row under the content's
    four settings, today's organization and people, no labels or members); `documentModel` (`src/compose/document-model.ts`:
    the snapshot, `source`, the live baselines, the comparisons; an empty model and `gone` for a deleted baseline) feeds
    the editor (`documentModelAction`) and the document page; `documentCanvases` the figures made and checked;
    `baselineDocumentCounts` the delete dialog. `DocumentState.source` (`DocumentSource`) and `.changes` (`ChangesLookup`,
    `SectionChanges`); `documentStateFor(snapshot, { source, changes })`. **A later reader of a document's model** goes
    through `documentModel`, never `store.snapshot` directly.
  - **The changes section** (`src/modules/infodocumenter/domain/sections-changes.ts`): `changesPlan` (which two states),
    `changesInScope` (either side), `changesRequestKey` (what the editor re-asks on), the heading and the tables in
    `COMPARE_WORDS` (Polish and German since slice 36). A section type may give a heading from what it shows
    (`DocumentSectionType.heading`). A label canvas in a baseline's state is the figure kind `label`.
  - **The Baselines tab's extension point** (`src/compose/baselines-ui.ts`, `BaselineExtensions`): a row's action, the
    Compare dialog's action and the delete dialog's lines, plain data and server actions the tab draws; InfoMapper's tab
    never names a module.
  - **Times in the browser's zone:** `src/ui/local-time.ts` (pure: `minuteText`, `timeToken` for a tree built on the
    server, `localTimes`), `src/ui/use-minute.ts` (the client hook) and `src/ui/local-minute.tsx` (a time with its
    same-width placeholder). A hook goes in a client file: Next.js refuses one in a file a server page imports.
- **InfoCatalog's catalog index** (slice 39, C1): the port `catalog` (`readable`, `read`; both adapters through
  `src/data/catalog.ts`), the rights `catalogReadable` in `src/domain/permissions.ts` (inside the adapter), the items,
  folding, matching and ranking in `src/domain/catalog/`, the search in `src/modules/infocatalog/domain/search.ts`.
  **A module's catalog part** is a `CatalogContribution` (`src/domain/catalog/contribution.ts`: its tables, tabs, items,
  `documentsIncluding`), joined in `src/compose/catalog.ts` and applied after the port's read; the port never takes one.
  **A later kind** gives its items there; **a later reader of the catalog** goes through the port, never its own filter of
  workspaces. Since step 6:
  - **The drawer's details** are InfoMapper's domain per kind (`src/domain/catalog/details.ts`, `coreCatalogDetails`:
    characteristics, texts, the groups one step away, the first 50, `GROUP_LIMIT`), a module's through its
    contribution's `details` (InfoCube's `cubeCatalogDetails`); every link names an item the catalog has. The chooser is
    `canvasesShowing` (`src/domain/catalog/canvases.ts`: every anchor first, then part; projects in the order made, tabs
    in order), the arrival `CatalogItem.open` (`?entity=`, `?row=`, `?map=`, `?rel=`, `?card=source:`, `?req=`, `?ext=`;
    a classification or a stereotype the home's `?tab=conventions`). The relationship's sentences are
    `src/domain/model/relationship-sentences.ts`, shared with the relationship panel. `catalogItemView` and
    `offCanvasNotice` (`src/compose/catalog.ts`) read an item and the off-canvas toast's name on the server.
  - **The routes:** `/` (`src/app/page.tsx`: the landing zone for a person who reads a catalog, `opensCatalog`, else the
    redirect as before; `/?to=workspace` is "Open InfoMapper") and `/catalog` (`src/app/catalog/page.tsx`, its actions
    `catalogSearchAction` and `catalogItemAction` with `withTiming`), both rendered through
    `src/compose/catalog-pages.tsx` outside `AppShell`, under the platform's bar (`src/app/_components/platform-bar.tsx`);
    `notFound()` without a readable catalog, for an unreadable `org` or `scope`, and for an item the person may not read.
    The address is `?org=&q=&scope=&kind=&item={kind}:{workspaceId}:{id}` (`src/modules/infocatalog/domain/address.ts`,
    `item.ts`), kept with `history.replaceState`.
  - **The way back:** `src/ui/catalog-return.ts` (`im-catalog-return` in the tab's `sessionStorage`, `safeCatalogPath`:
    only `/catalog` and its query) and `src/app/_components/catalog-back.tsx` in the navigation row. An arrival carries
    `from=catalog`; with it `?req=` centres the requirement's card (`centerRequirement`), without it nothing changes. An
    item on no canvas opens `/w/{ws}?gone=off-canvas&item={kind}:{id}` (the name read on the server, never in the address).
  - **The drawer** is a shared component, `src/ui/components/drawer.tsx` (`Drawer`, `DRAWER_ROOM`, …); "All apps" is
    `AllApps` in `top-bar.tsx` (`ShellData.allApps`).
- **The lineage function** (slice 40, AD-42, D-92): `src/domain/model/lineage.ts` (`lineageIndex(index, model)`: the
  reverse of every requirement's scope, built once; `lineageOf`, `impactOf`, `requirementsOf`, `systemsOf`), pure, model
  objects only. A requirement concerns an item by Focus's rule plus a column or a table a mapping reads into a scope
  attribute (C1). The catalog's composition (`catalogLineage`, `catalogFeeds`, `catalogAnchorDocuments` in
  `src/compose/catalog.ts`) adds the canvases (`canvasesShowing`) and the documents; InfoCatalog's view is
  `src/modules/infocatalog/domain/lineage-view.ts` (`lineageViews`, 12 and 10 per layer). **The contribution's new
  fields** (`src/domain/catalog/contribution.ts`): `feeds` (InfoCube's `AttributeFeeds`), `lineage` (`LineageKinds`: an
  item's target and a node's item, `cubeLineageKinds`; InfoMapper's `coreLineageKinds` in `src/domain/catalog/lineage.ts`)
  and `documentsIncludingAnchors` (InfoDocumenter's, over several entities and tables). Traceability keeps its code;
  `tests/catalog-lineage.test.ts` proves the same answer. **A later reader** of what concerns, feeds or depends on an item
  uses this function.
- **The filters** (slice 40): the facets in `src/modules/infocatalog/domain/facets.ts` (`FACETS`, `workspaceFacetValues`,
  `facetAnswer`, `filtersOf`), the conditions and the query line in `conditions.ts` (`CONDITION_LAYERS`,
  `workspaceItemLayers`, `conditionHolds`, `keptConditions`, `queryLine`; tokens `{has|no}.{layer}[.{field}:{v}|{v}]`),
  both applied by `catalogSearchView` after `textMatches`; the address's `f=` and `c=` (`address.ts`, codes and folded
  names, never ids, C7); the page's parts `app/filters.tsx` and `app/conditions.tsx`, the shared looks in
  `src/ui/components/chip.tsx` (`conditionChipVariants`, …) and `drawer.tsx` (`LINEAGE_*`, `lineageNodeVariants`).
  `<main>` adds `data-filters` and `data-conditions`. **A later facet or condition layer** adds its values or layers there
  and its words to the query line.
- **The lineage table** (slice 41, D-93): the rows in `src/modules/infocatalog/domain/lineage-table.ts` (`lineageTableRows`
  over each workspace's `LineageIndex` and snapshot; the columns, the picks, the kinds' layers `columnsFor`, the gaps
  `GAP_COLUMNS`, the sort, `tableRowsView`, `TABLE_LIMIT` 500), the page's answer in `table-view.ts` (`CatalogTableView`:
  short keys, `cellRef`, `columnRefs`, `rowsHolding`), the address in `table-address.ts` (`tab`, `start`, `cols`, `show`,
  `rel`, `lf`, `sort`; `TableState`, `DEFAULT_TABLE`), the table and the drawer together in `table-follow.ts`
  (`tableOnOpen`, `contextKey`, `nextInColumn`, `followColumn`, `columnOfKind`, `FOLLOW_TEXTS`); the server's request is
  `catalogTableView` (`src/compose/catalog.ts`) through `catalogTableAction`; the screen `app/lineage-table.tsx`, the shared
  `src/ui/components/data-table.tsx` (`SortHeader`, `BreakAt`, `TABLE_*`). The table adds no rule to the lineage:
  `LineageIndex.feedsReading` and `entityItemRequirements` are the function's own reverses (AD-42's note).
  `<main>` adds `data-tab` and `data-table` (the table's settings as the address writes them). **A later column** goes
  into `COLUMN_ORDER` with its label, its cell and, if it can break the chain from the source, `GAP_COLUMNS`.
- **The exports** (slice 41, D-93): the Markdown pieces are InfoMapper's (`src/domain/markdown/markdown.ts`), guarded for
  InfoDocumenter by `tests/document-markdown-bytes.test.ts` (a later intended change of its Markdown updates the hashes in
  the same pull request, with the reason); InfoCatalog's files in `domain/exports.ts` and `csv.ts` (semicolons, CRLF,
  the byte order mark, the formula guard), made on the server by `catalogExportResponse` (`src/compose/catalog.ts`) and
  streamed by `GET /catalog/export` (`src/app/catalog/export/route.ts`, the request `export-request.ts`); the dialog is
  `src/ui/components/export-dialog.tsx` (InfoDocumenter's `MarkdownDialog` its texts over it), InfoCatalog's buttons
  `app/exports.tsx`. **A later export** is made on the server through the same route and rights, never from the rows the
  page holds.
- **The details window** (slice 41, AD-43): the route `/catalog/window` (`src/app/catalog/window/page.tsx`,
  `app/window-page.tsx`), the drawer's `variant: "window"` and `onNavigate`; the messages and both sides' reducers in
  `domain/window.ts` (`windowMessageOf` drops anything but an item's address and the lifecycle); the main tab's channel in
  `catalog-page.tsx` (`im-catalog-window` in `sessionStorage`, `BroadcastChannel("infocatalog-window:{id}")`, the popup
  named per tab). **A later message** carries an address or a lifecycle step only, never model data; each window reads
  through the port.
- **The catalog entry** (slice 42, D-94, AD-44): InfoCatalog's first table, `catalog_entry`
  (`src/modules/infocatalog/domain/types.ts`, `tables.ts`; `data/tables.ts` its local rules; migration
  `20261202120000_infocatalog_entries.sql`): one nullable foreign key per InfoMapper kind (`ENTRY_ITEM_COLUMNS`, exactly
  one set, one live entry per item), `description`, `examples` and `tags` as JSON; baseline flag "out"; its eleven parents
  registered for the cascade with `ownSteps: false`. InfoCube's kinds use the rows behind them (`entryTargetOf`: a fact's or
  a dimension's entity, a measure's or a key's attribute, through the contribution's lineage target), so InfoCatalog never
  names InfoCube's tables; a dimensional mapping has no entry. **The write:** `saveCatalogEntry`
  (`domain/entry.ts`, pure: the refusals `ENTRY_TEXTS`, the tags `parseTags`, the version check) run by
  `saveCatalogEntryAction` (`src/app/catalog/actions.ts`) through `runCommand`, which reads the workspace and the role
  through `store.workspaces.get` and `getMember` so the write compares them (AD-38); `catalogEntryState`
  (`src/compose/catalog.ts`) reads what the command needs through the catalog port. **The rights:** `catalogWritable`
  (`src/domain/permissions.ts`; `CatalogWorkspace.writable`). **The reads:** the entries come with `catalog.read`
  (`CATALOG_TABLES`); `withEntries` (`domain/entry-items.ts`) gives items their searched description and tags, their
  `tags` and the mark `{ t: "catalog" }` in `workspaceCatalogItems`; the drawer's box is `catalogBoxView`
  (`domain/entry-view.ts`: a reader of a personal-data item never receives a real value); `catalog.organizationTags`
  (since slice 44 `catalog.organizationSuggestions`, with the used names and the members' names)
  (both adapters, names only, across the organization's workspaces) through `catalogEntryTagsAction`. **The personal-data
  rule** is `personalDataRule` (`domain/personal-data.ts`), asked by the condition, the box, the dialog and the save.
  **The screen:** `app/entry-box.tsx` (`CatalogBoxBody`, `EntryDialog`, `EntryActions`), in the drawer after Context;
  the window has no `entry` prop (read only). **"#" queries** are `catalogQuery`'s `tags` (`src/domain/catalog/match.ts`,
  `foldTag`, `asksAnything`). **A later catalog content** (owner, steward, completeness) goes into this table or one
  registered the same way, written through `runCommand`, read through the port.
- **A concept's definition** (slice 43, D-95): `setConceptDefinition` (`src/domain/commands/concept.ts`, a rename's rights,
  `sanitizeRich`, one undo step named `conceptDefinitionLabel`) through `setConceptDefinitionAction`; the menu item and
  the tooltip in `left-panel.tsx` (`conceptTip`, `hasDefinition`, `CONCEPT_TIP_MAX` in `tree-data.ts`; `TreeConcept`'s
  `definitionHtml` and `definitionText` only when written, Model tab only); one line by `oneLine` and `cutLine`
  (`src/domain/model/plain-text.ts`), which InfoCatalog's `definitionLine` uses too. **The shared rich text dialog**
  `RichTextEditDialog` (`src/ui/rich-text/rich-text-edit-dialog.tsx`; its decisions pure in `rich-save.ts`): the save,
  "Saved.", the kept text and D-66's line; `RichTextField` mounts it. **A later rich text edited outside a panel's field**
  uses it. In documents: a list item's `text` (paragraphs under it, `content.ts`; HTML `.dcondef`, Markdown continuation
  paragraphs), `conceptDefinitionParagraphs` (`sections-model.ts`) in the Overview and under the dictionary's concept
  heading; Model readiness's `conceptDefinitions` first in `READINESS_CHECKS`. **The readiness options' marker**
  `checksVersion` (`READINESS_CHECKS_VERSION`): `upgradeDocument` (`style.ts`) reads a `ready` section without it with
  the new check ticked where `entityDefinitions` is, and the next save stores the marker. **A later readiness check**
  raises the version and adds its own read rule there, so a person's untick of it holds. The demo's definition is
  `addConceptDefinitionsDemoData` in `addLatestDemoData` (slice 43's and slice 46's fixtures; the seed, the reset,
  `npm run demo` and `ui:check` call `addNewestDemoData` since slice 44); slice 42's fixtures keep `addAllDemoData`.
- **Responsibility and catalog editors** (slice 44, D-96, AD-45): `catalog_entry.owner_text` and `steward_text`;
  InfoCatalog's second table `catalog_editor` (an organization's own rows, no `workspace_id`, outside undo, baseline
  "out"; migration `20261203120000_infocatalog_responsibility.sql`). **The inheritance** is one pure function,
  `responsibilityIndex` (`src/modules/infocatalog/domain/responsibility.ts`), computed on read from one workspace's
  snapshot; `workspaceCatalogItems` gives every item its `people` (`CatalogItem.people`), which the facet "Owner or
  steward" (`facets.ts`, `owner:`), the condition layer `people` (`conditions.ts`, `role` owner or steward) and the
  results' `owner` read; the drawer's view is `responsibilityView` (`responsibility-view.ts`, `RESP_TEXTS`), the
  section `app/responsibility-box.tsx`, the dialog's fields in `entry-box.tsx`, Markdown's `responsibilityLines`
  (`exports.ts`). The names: `people.ts` (`normalName`, `peopleList`, `spelledName` by `foldText`, `peopleKindOf`).
  **The rights:** `catalogReadable`/`catalogWritable` take `CatalogRightsInput.editors`, read by both adapters from
  the table the composition root names (`StoreSchema.catalogEditors`, `localSchema`'s third argument); an editor's
  right is read again inside every catalog write (`CheckedAccess.catalogEditor`). **The write**
  `setCatalogEditors` (`domain/editors.ts`) through `saveCatalogEditorsAction` (`src/app/catalog/actions.ts`), its
  change events in the page's workspace (`eventWorkspaceOf`), the organization locked for an organization's own rows
  (`needsOrganizationLock`). **The reads:** `catalog.organizationSuggestions` and `catalog.organizationEditors`; the
  store's reads by workspace refuse an organization's table (`assertWorkspaceTable`). InfoCatalog's header button and
  read-only list are `CatalogEditorsButton`, the settings section `CatalogEditorsSection` (`app/editors.tsx`). **A
  later catalog reader of an item's people** uses `CatalogItem.people` or `responsibilityIndex`, never its own walk.
- **Completeness** (slice 45, D-99): one pure function, `completenessIndex` (`src/modules/infocatalog/domain/completeness.ts`:
  the checks per kind, `COMPLETENESS_TEXTS`, `bandOf`, `meterTitle`), over a workspace's snapshot, its lineage's index and
  lookup and its entries; computed only where it is shown (`catalogSearchView`'s page of results and, while the facets are
  computed, every item in scope; `catalogItemView` and its Markdown), never in `workspaceCatalogItems` and never on
  `CatalogItem` or `CatalogMark`: the views carry it (`CatalogRowView.completeness`, `resultCompleteness`;
  `CatalogItemView.completeness`). The drawer's parts are `app/completeness-box.tsx`. The facets `tag` and `comp`
  (`facets.ts`; a facet may keep its values' own order, `FACETS[].order`), the condition layer `entry` (`conditions.ts`,
  read from the mark "Catalog"), the results' columns (`RESULT_HEADER`), Show's `tags` and `people`
  (`lineage-table.ts`: `TAG_COLUMNS`, `PEOPLE_COLUMNS`, `TableWorkspace.item`; `table-view.ts`'s `tg` and `pp`).
  **A later check** goes into `completenessIndex` with its words in `COMPLETENESS_TEXTS`; **a later reader of an item's
  completeness** uses the function, never its own rules.
- **Organization settings** (slice 44, S44-03): `ORGANIZATION_SETTINGS` (`src/compose/organization-settings.ts`: each
  section's key, title and `shown(licences)`; `shownSettings(role, licences)` for the shell's
  `ShellData.organizationSettings`) and `ORGANIZATION_SETTINGS_SECTIONS` (`src/compose/organization-settings-ui.tsx`: the
  client component per key, `SettingsSectionProps` with `register(save)`). InfoMapper's organization menu
  (`top-bar.tsx`) offers "Organization settings…" to the organization's owners and admins while some section is shown,
  and its dialog (`src/app/_components/organization-settings.tsx`) draws the sections and saves each; `?settings=organization`
  on a workspace page opens it once. InfoCatalog's "Catalog editors" (`src/modules/infocatalog/app/editors.tsx`) is the
  first section, shown with the `infocatalog` licence. **A later organization setting** adds its entry and its component
  there; InfoMapper's code does not change.
- **KB small items** (slice 46, D-97): the dictionary's `alias` field and column (`DICTIONARY_ENTITY_FIELDS`,
  `DICTIONARY_COLUMNS`, `aliasOf` and `columnsFor` in `builders.ts`: the column left out of a table no attribute fills;
  the hints `noEntityAlias`, `noAttributeAlias`). The inspector's held panel (`HELD_MS`, `panelFor` in
  `src/app/_panels/inspector.tsx`): a selection the page does not know yet keeps the panel shown before, at most 3 s.
  **A later create that selects its result** needs nothing more. Panel words are not selectable by one rule in
  `globals.css` (`.im-panels > aside :is(label, h1…h4, button, [role="tab"], [data-kind-line])`); a Shift+mousedown on
  the canvas prevents the browser's default (`ModelCanvas`'s `onMouseDownCapture`). `setCanvasNamesAction` brings no fresh
  page (`frame.ts`). A mapping's parked input is `src/ui/parked-inputs.ts` (per mapping, the leave guard while one
  waits; the panel parks it on unmount a task later, past React's development remount, and saves it with its rule on the
  rule's blur); the change card's `settle_mapped` is `settleAlreadyMapped` (`actions.ts`), its undo label "Settle
  {label}" (`change-label.ts`). The Delete key on `card` and `multi` selections (`removeCardsRef` in `ModelCanvas`).
  `ExportDialog`'s `text` may be null (`preparing`): InfoDocumenter's Markdown opens at once and builds after the paint
  (`markdownRun` in `editor.tsx`).
- **Navigation to the canvas** (slice 47, D-98): the pure rules are `src/domain/canvas/show.ts` (`showViewport`: the zoom
  rule, `SHOW_MIN_ZOOM` 70 %, the room below the toolbar, a tall card's top part; `bestCanvas`: the most anchors, the open
  canvas kept, ties by rank; `unionRect`). The canvas's one show function is `CanvasHandle.show(target, { jump })`
  (`ShowTarget` in `src/canvas/context.ts`; `ModelCanvas`'s `show`, `openRow`, `setView`): an arrival is `arrivalShow`
  with `arrivalFallback` (the panel when nothing of it is here; `arrivalShowOf` in the canvas page), and the older focus
  props wait for it. A card's flash is `flashBox` (`flash.box`, drawn by `HoverOverlay` as `card-shown`). **Jumps in the
  history:** `src/canvas/jump-history.ts` (`jumpRecorder`, registered by `SelectionHistory`): `jump` keeps the left
  entry's view and pushes the jump's entry with its own; `leave` before another canvas opens; `Place.view`
  (`src/ui/history-places.ts`) makes `showPlace(sel, view)` restore the view instead of centring. **The panels:**
  `src/app/_panels/show-on-canvas.tsx` (`ShowOnCanvas` in `Kind`'s `action`; `useShowJump` with `showAnchors`,
  `showQuery`, `checkTarget`; `useOtherEnd`, `OtherEndButton` in `Li`'s `aside`, `tableEnds`, `entityEnds`); the
  canvas page's `places` carry a `rank` (the project's tab order first) and `canvasesOf` holds requirement cards too;
  `CanvasHost.extEnds` gives a module object's entities (`extEntities`). **An arrival acts only while its query is in
  the address** (`arrivalInAddress`, `ModelCanvas.tsx`): a page Next.js draws again for Back gets the query it was first
  opened with from its cache; acting on it again reloaded the page and lost Back's place. `SelectionHistory` applies a
  place from another page once this canvas is ready (read when it applies, a frame later) and records a place only while
  the address is its own page's; **a later arrival effect** takes the same guard. **The view the app is moving to**
  (fix/s47-04-zoom, D-98 unchanged): `src/canvas/view-target.ts` keeps one target per canvas while the app's own 250 ms
  animation runs (`animateView`; `jumpView` sets a view at once; `dropViewTarget` on the person's pan, wheel, pinch, Hand
  tool, a row drag's edge push and the zoom controls); `show`, the jump's view for Back, `storeView`, `viewRect`,
  `placeRect`, `centerOnRect` and `shiftView` read `intendedView`. **A later reader that decides from the view** reads
  `intendedView`; **a later view change by the app** goes through `animateView` or `jumpView`, a person's move calls `dropViewTarget` first
  (`docs/prd/fix-s47-04-zoom.md`). **A later selectable kind** gets its case in
  `show`, `showAnchors` and `showQuery`; **a later list that names another object** places or shows it through
  `useOtherEnd`.
- **Help and the example** (slice 48, D-100, D-101, AD-46; `docs/help/README.md` says how to write help):
  - **The topics** are TypeScript records, `src/domain/help/topics.ts` (`HELP_TOPICS`: id, chapter, kind `guide`, `term`
    or `module`, the texts by kind, `open`: the example's canvas and, for a term, its object by seed key; `HELP_SOON`: the
    75 still to come by chapter with their help slice; `HELP_CHAPTERS`), plain text.
  - **The "?"**: one registry, `src/domain/help/terms.ts` (`HELP_TERMS` and `HELP_MODULES`, joined in `HELP_LABELS`: a
    label, a prefix or not, its topics, the files that draw it); `HelpTerm` (`src/ui/help-term.tsx`, the popover, Esc in
    the capture phase so it never reaches the canvas), `Field`'s and `Fold`'s `help` prop. A piece draws the "?" only
    while its label reads as registered (`termMatches`). **A later "?"** adds its key there with its `where` and draws it
    through `help` or `HelpTerm`.
  - **The example** is a seed: built by `src/compose/example-seed.ts` (InfoMapper's part `src/data/example/seed.ts`,
    InfoCube's `src/modules/infocube/data/example.ts`, fixed ids `src/data/example/ids.ts`), committed as
    `src/data/example/example-db.json` by `npm run example:build`; `npx tsx scripts/example-gaps.ts` prints the gaps the
    app's own rules find in it. Since slice 50 the builder writes the rows as at the sign-off, takes the baseline, then
    adds 9 December through the app's own commands (`src/data/example/later.ts`: `importSources`, `retireChange`, a fixed
    context); a system's first import is recorded with the engine's counts (`src/data/example/imports.ts`); **a later
    change of the example's sources** goes through those commands, checked by `tests/example-story.test.ts`. Every canvas
    is one row (H3.1), unless a line would pass through a card: then two rows (slice 52, D-E5), each such canvas named with
    its reason in `EXAMPLE_TWO_ROW_CANVASES` ("Topic: Source systems" for its size, and twelve for their lines);
    `tests/help-figures.test.ts` fails any line through a card on any canvas of the example (`tests/lib/figure-lines.ts`
    over the figure engine's SVG, `exampleCanvasDrawing`). Since slice 51 an attribute's type parameters come from its mapped column (`exampleType`, `logicalTypeOf`)
    and the hand-written rows are checked by the domain's rules in `tests/example-story.test.ts`. Since slice 53 a fact or
    dimension of the example may be written at a time of its own (`STAR_AT` in `src/modules/infocube/data/example.ts`),
    and the star is checked by InfoCube's own rules there (hints, roles, the bus matrix, the unknown member).
    It is served read-only in every mode by `src/data/example/store.ts` (the local adapter's
    reads, `src/data/local/reads.ts`, over the file in memory; every write refused, the undo history empty, everyone its
    Reader) through the router in front of either adapter (`withExample`, `src/data/example/router.ts`, in
    `getDataStore`): its workspace, organization and two made-up people go to the example; the lists across workspaces
    never include it. The session always unlocks its organization and never stores it (`session.ts`); the proxy never
    makes it the last workspace (`EXAMPLE_WORKSPACE_ID`); its window never writes the side panels' cookie (`remember`).
    **A later port that reads by workspace** gets its rule in the router's `ROUTES` (`tests/example-store.test.ts`).
  - **The page and the window:** `src/app/_components/help-page.tsx` (over the app, never a route; its state and Esc and
    Back in `src/ui/help-store.ts`; `helpHistory.skipKey` keeps the canvas's history out of it), "Open in example" by
    `helpPlaces` (`src/data/example/places.ts`, slice 47's arrivals) in the window `src/ui/example-window.ts` (one named
    window, reused; the blocked-window toast). Since slice 53 a place may open a module's tab dialog over its canvas
    (`HelpOpen`'s `dialog`, `?dialog={key}`, read once by the left panel through `src/ui/tab-dialog-arrival.ts`; a key
    no tab of the page offers opens nothing); **a later dialog a help place opens** is a `TAB_DIALOGS` key the same way.
  - **The figures:** `src/compose/help-figures.ts` (`figureDrawing` over the example's snapshot, D-82), served by the
    route `/help/figure/[topic]` (prerendered at build, `dynamicParams = false`; the proxy's resource rule
    `HELP_FIGURE_PATH`), drawn by `src/app/_components/help-figure.tsx` with IBM Plex embedded.
  - **The help test** is `tests/help.test.ts` (every "?" read from the source with TypeScript's AST,
    `tests/lib/help-labels.ts`: a registered key, a label that still reads as registered, in a file the registry names),
    `tests/help-topics.test.ts` (the texts, the 75 still to come, every "Open in example" object in the seed and on its
    canvas) and `tests/example-seed.test.ts` (the committed seed is the builder's; its content; exactly the deliberate
    gaps). A changed seed is rebuilt with `npm run example:build` in the same commit.
- **The InfoLabs portfolio** (slice 54, D-104): the content is one data file, `src/domain/portfolio/portfolio.ts`
  (`PORTFOLIO`, `PORTFOLIO_STATUSES` and `STATUS_WORDS`, `PORTFOLIO_TEXTS`; its test checks the shape and that every help
  link names an active topic), laid out by `src/app/_components/portfolio.tsx` (`PortfolioSections` under the start page's
  tiles, `PortfolioPage` for `/infolabs`, `src/app/infolabs/page.tsx`); a status's mark is `StatusMark` and the legend
  `StatusLegend` (`src/ui/components/status-mark.tsx`), a name that opens its topic `HelpLink` (`src/ui/help-link.tsx`,
  `openHelp`, no "?" key). The start page for everyone is `START_PAGE_HREF` (`/?to=apps`, `src/app/_lib/paths.ts`;
  `LandingPage` in `src/compose/catalog-pages.tsx` greys the tile with `CATALOG_TILE.unavailable`); `ShellData.allApps`
  is `!example`. **A later change of what an app does** follows "The portfolio goes with development" above.
- **Canvas windows and the change signal** (slice 60, D-105, AD-48): the opening is `src/ui/canvas-window.ts`
  (`openCanvasWindow`: `window.open("", name)` first, so an open window is found without loading it); the signal's rules are
  `src/ui/window-signal.ts` (`channelName`, `signalOf`, `Refresher`), the page's part `src/app/_components/window-sync.tsx`
  (`WindowSync` in `AppShell`, `follow` on canvas pages and both homes; `announceChange`, `onWindowSignal`). **A later write
  the page sends** reports to the save state (D-84) and so tells the other windows; **a later store of typed text not yet
  sent** marks itself with the leave guard's `typing` (`guard(key, unsaved, "typing")`), or another window's refresh would
  give its field a newer version and its save would overwrite that change; **a later page that should follow** passes
  `follow` to `AppShell`.
- **The model export** (slice 61, D-106, AD-49): the format is InfoMapper's domain, `src/domain/export/` (`model-v1.ts`
  the Zod description, `values.ts` the closed lists, `write.ts` (`modelFile`, `canonical`, `yamlText`, `jsonText`),
  `rich-markdown.ts` (`richMarkdown`, the editor's subset as CommonMark), `order.ts` (`compareText`, `compareNatural`: never
  `localeCompare`), `check.ts` (`checkModelFile`), `changed-at.ts` (`changedAtCounts`, `WORKSPACE_FIELDS`), `file-name.ts`,
  `contribution.ts` (`ModelExportContribution`, `ExportRefs`)); InfoCube's section `src/modules/infocube/domain/model-export.ts`;
  the composition `src/compose/model-export.ts` (`ModelV1`, `MODEL_EXPORTS`, `readModelExport`, `modelExportCounts`,
  `modelExportSchema`); the port `changeEvents.latestOf` (both adapters, `tests/contract/shared.ts`); the route
  `src/app/w/[workspaceId]/model-export/route.ts` (`MODEL_EXPORT_PATH` in the proxy), the action
  `src/app/_actions/model-export.ts`, the dialog `src/app/w/[workspaceId]/_components/model-export.tsx`. **A later field**
  goes into the description (optional, within v1 only added), its line into `docs/formats/model-v1.md`'s changelog with
  `FORMAT_REVISION` raised, and `npm run formats:build` in the same commit (`tests/model-export.test.ts` fails while
  `docs/formats/model-v1.schema.json` or `model-v1.example.yaml` differs); **a later module's section** is a contribution
  under its own key; **a later table the file holds** joins `changedAtTables` and, if it is canvas-like, `changedAtCounts`'
  membership rule (and its SQL twin in `src/data/postgres/store.ts`).
- **The model import** (slice 62, D-107, AD-50): the format, reader, plan, layout and files are InfoMapper's domain,
  `src/domain/ldm/` (`format.ts` the shapes derived from model/v1's, `tolerated.ts` the draft forms (`TOLERATED_FORMS`,
  listed in `docs/formats/model-v1.md`), `read.ts` (`readLdm`: `yaml`'s `parseDocument` for YAML and JSON, problems with
  line and column), `plan.ts` (`planLdm`, `conceptOrder`), `layout.ts` (`ldmLayout`), `files.ts` (`ldmTemplate`,
  `ldmInstructions`, `ldmSchema`), `rich.ts` (`ldmRich`: micromark, then `sanitizeRich`), `words.ts` (what the dialog
  loads at once)); the command `importModel` (`src/domain/commands/model-import.ts`, one undo step, `labelNothing`); the
  route `src/app/w/[workspaceId]/model-import/route.ts` (GET the files, a fetched resource `MODEL_IMPORT_PATH`; POST the
  gzipped upload, `runModelImport` in `src/app/_lib/model-import.ts`); the dialog `src/app/_panels/model-import/` (the
  reader through `import("./plan-file")`); the canvas handle's `showRect`. Samples in `src/domain/ldm/samples/`, tests
  only. **A later field of model/v1's logical part** is read by the import once the shapes have it; decide in the plan
  whether it is imported. **A later dialog** draws its answers inside itself while it is open (D-107).
  **Slice 66 (D-112):** a mistake is a check, what is only missing an item of `unfinished(input, modules)`
  (`src/domain/model/unfinished.ts`; a module's kinds through `moduleUnfinished`, `src/compose/checks.ts`), never both; only
  the project home (`projectUnfinished`, `src/app/_lib/project-checks.ts`) and the agent call it, never a canvas page. A line
  may open a mapping (`CheckRef` `{ t: "map" }`). The rules over an attribute's mappings share one pass (`infoMapperGroups`);
  a rule's text is read by `rule-text.ts`. `tests/lib/fixtures/check-lines-66.json` holds every line of the three seeds and a
  checksum per group of the synthetic model: a later rule or a changed seed updates it in the same commit, with the reason,
  and is measured with `scripts/bench-checks-against.ts` (canvas +20 ms, the home +30 ms against the last tag).
- **Naming rules** (slice 63, D-108): the table `naming_rule` (`NamingRule`, `NAMING_RULE_KINDS`, `NAMING_STYLES` in
  `src/domain/types.ts`; one live row per workspace and kind, made on a kind's first change; in undo, `NAMING_RULE_CLASH`;
  baseline «in», content schema 2), read with the model (`WorkspaceModel.namingRules`). **The rules in one place:**
  `src/domain/model/naming.ts` (`fitsStyle`, `nameWords`, `styled`, `nameProblems`, `judgeName` with `KeyFacts`,
  `nameJudge`: each distinct name judged once, a proposal only where a line is shown; `namingRulesInWords`,
  `CORE_DATA_WAREHOUSE`). The model checks' groups `bk` and `names` (`checks.ts`: `businessKeyItems`, `namingItems`,
  `CheckItem.fix` a function read by `lineOf`); a module's entities' kinds through `ModuleChecks.namingKindOf` (InfoCube's
  `cubeChecks`), its kinds and preset part in `src/modules/infocube/domain/naming.ts`, joined in `src/compose/naming.ts`
  (`namingKinds`, `DATA_WAREHOUSE_PRESET`, `storeNamingKindOf`). The commands `src/domain/commands/naming.ts`
  (`setNamingRule`, `applyNamingPreset`, `clearNamingRules`, `renameToProposal`: the proposal again on the server, the
  taken refusals, then the object's own command) through `src/app/_actions/naming.ts`; the box
  `src/app/w/[workspaceId]/_components/naming-rules-box.tsx`; the lines' button `src/app/_panels/check-fix.tsx`
  (`CheckFixButton`). The import's warnings `namingWarnings` (`src/domain/ldm/plan.ts`), the instructions' and template's
  plain words and example (`files.ts`, `followingRules`). Ctrl+click: `src/ui/platform.ts` (`selectionModifier`), read by
  every place that read Shift. **A later rule** goes into `naming.ts` and its line through `nameLineDetail`; **a later
  kind** is a stored value in the CHECK and, if a module's, given by its `namingKindOf`; **a later reader of whether a name
  breaks a rule** uses `nameJudge`.
- **Hidden canvas tabs and «Add context…»** (slice 64, D-109, D-110, AD-51): the table `canvas_tab_hidden` (own id, a
  show soft-deletes, outside undo, baseline «out», format 20), the port `canvases.hiddenTabs`, the action `canvas.hide_tab`
  (every role, in `ALLOWED_WHEN_ARCHIVED`), the pure rules `src/domain/model/canvas-tabs.ts` (`hiddenInProject`, `tabStrip`,
  `nextAfterHide`, `hiddenPlaces`), the commands `src/domain/commands/canvas-tabs.ts`, read in `loadProjectView`
  (`ProjectView.hidden`, `hiddenTabs`, `canHideTabs`); the browser's one store `src/app/_components/hidden-tabs.ts`
  (`useHiddenTabs`, `useTabHiding`), the strip's `HiddenMenu`, the tiles' eye, `bestCanvas`'s `hidden`. The lineage by
  direction and distance is `lineage.ts`' `stepsOf`; the plan `contextGroups` (`src/domain/model/context.ts`) and the
  placement `contextLayout` (`src/domain/canvas/context.ts`); the command `placeContext` (one change group); the dialog
  `src/app/_panels/context-dialog.tsx`, the canvas's `addContext` and `contextHere`. **A later per-person view state on
  the server** follows AD-51; **a later reader of what feeds an object by distance** uses `stepsOf`.
- **Agents' read access** (slice 65, D-111, AD-52, AD-53): the variable is read in `src/data/agent-read.ts` (`isAgentReadOn`) only.
  The tools: `src/domain/agent/` (`tools.ts`, `answer.ts`, …) and `src/compose/agent-read.ts` (`runAgentTool`), over the
  export, the lineage and the checks as they are; **a later tool** reads through them and never writes. The access:
  `src/domain/agent/access.ts` (`tokenLive`, `tokenWorkspaces`, `endedByPassword`), the commands
  `src/domain/commands/agent-access.ts`, the port `agentAccess`, `src/app/_lib/agent-session.ts` (asked at every request) and
  `agent-tokens.ts` (`tokensView`, `agentBoxView`, `makeToken`, `revokeToken`, `switchAgentRead`) behind
  `src/app/_actions/agent-access.ts`; what the screens get is `src/domain/agent/view.ts` (never a hash). The screens:
  `src/app/_components/access-tokens.tsx` (its answers inside the dialog, D-107) and
  `src/app/w/[workspaceId]/_components/agent-access-box.tsx`; Claude Desktop's config `src/domain/agent/connect.ts`. The core
  action `workspace.stop_agent_read` is allowed in an archived workspace. **Never log, show or store a token**, nor print one in
  a test's failure. `helpPlaces` (`src/data/index.ts`) leaves `AGENT_HELP_TOPICS` out while the variable is off, and the help lists
  only topics with a place: **a later topic a server may not offer** goes the same way. The e2e server has the variable on;
  the smoke set covers a server without it (`S65-smoke-agents-off`).
- **The chat «Ask the agent»** (slice 70, D-115, AD-55): the window is `src/app/_chat/` (`chat-window.tsx`, `talk.tsx`, …), its page
  `src/app/w/[workspaceId]/ask/`, its rules `src/domain/chat/` (`conversation.ts` the loop and its limits, `subject.ts`, `markdown.ts`,
  `problems.ts`, `kept.ts`, `copy.ts`; every text in `words.ts`), its tool route `src/app/w/[workspaceId]/agent-tool/route.ts`.
  - **Only this page may reach the provider** (`src/domain/csp.ts`, `src/proxy.ts`), and a document keeps the policy it was loaded with.
    So nothing the window loads takes anything of Next.js, a server action or a router (`tests/chat-page.test.ts`), and **a later
    link in it** opens a tab of its own (`target="_blank" rel="noopener"`). Its "?" has `inPlace`: the pop-over without "See example →".
  - **The key** is known to `chat-key.ts`, `key-dialog.tsx` and `src/ui/chat-store.ts` only, and used by `anthropic.ts`. Never log,
    show, send or store it anywhere else. Every «Sign out» goes through `signOutHere` (`src/app/_components/sign-out.ts`): **a later
    sign-out button** too.
  - **What the provider is sent only grows** (D-T3): never change the system text, the tools or an earlier message of a running
    conversation. `npx tsx scripts/chat-transcript.ts` writes what one question sends (`docs/prd/slice-70-transcript.md`).
  - **Between the windows:** `src/ui/agent-channel.ts`, one channel per person; every message has an exact shape. The main window's side
    is `src/app/_components/main-window.tsx` and `src/app/_panels/agent-selection.tsx` (rules `agent-elements.ts`); **a later selectable
    kind** gets its case there. The marks are `src/canvas/marks-view.ts` and `Marks.tsx`, the third use of the fading beside Focus and the
    Changes view: each clears only its own request, and turning one on ends the others. A click in the chat never writes.
  - **The chat's own instructions** are `docs/agent-guide/chat.md` (no topic of `get_modeling_guide`), built by `npm run guide:build`.
  - **Tests never reach the provider:** `e2e/slice-70/provider.ts` answers its address; `e2e/base.ts` fails a test in which another page
    asks it. Nobody but Łukasz calls Anthropic, and no key, real or once valid, goes into code, tests, logs, docs or a prompt.
  - **Another provider** is a second file behind `ChatProvider` (`src/domain/chat/provider.ts`), its address in `PROVIDER_ORIGINS`, its
    models in `models.ts`.
- **A new module** adds its folder, its name to `modules` in `eslint.config.mjs`, its tables to the registry's three
  records (and their baseline flags, slice 35) and a migration, and its pieces to `src/compose/`; InfoMapper's code does not change.
  A module without tables has nothing in the registry, no baseline flags and no cascades (InfoCatalog until slice 42).

**Writes (AD-23).**
- Every write goes through the server (server actions or route handlers) and then through a `domain` command.
  The browser never writes to the database and never holds the service-role key.
- A write command: checks permissions (role, archive, four-eyes; AD-05, AD-06, AD-09), validates input (Zod at the
  boundary), checks `version` (optimistic concurrency, AD-12), writes the rows **and** their `change_event` records in
  one transaction (AD-13), and returns the new state.
- Deletes are soft (`deleted_at`). Cascades are done by the domain, not the database.

**Data (AD-10 – AD-18).**
- Ids are UUID v7 created in the application (`src/domain/ids.ts`). The database never generates ids.
- Every model and work table has `workspace_id`; every query filters on it.
- Closed value lists are `text` with a `CHECK` constraint. No enum types, triggers, stored functions or arrays in
  the core schema.
- Rich text: store sanitized HTML in `*_html` and the server-derived plain text in `*_text` (AD-17). Sanitize on the
  server even if the client already did.
- Migrations: new file in `supabase/migrations/` named `YYYYMMDDHHMMSS_description.sql`. **Never edit a migration
  that has been applied**; write a new one. Every new table gets `alter table … enable row level security;`.

**UI (AD-20).** Tailwind and shadcn/ui; Tiptap for rich text. Match the prototype’s layout, wording and behaviour;
visual polish may improve, behaviour may not change without a decision.

**UI components (slice 37, D-89, AD-20's note).**
- **The components** are `src/ui/components`: `Button` and `buttonVariants` (primary, secondary, quiet, danger; `md` 32,
  `sm` 28, `bar` 30 px; a `<Link>` that looks like a button takes the variants), `IconButton` (28, `xs` 24 in dense rows;
  `label` becomes `aria-label`, `title` passed unchanged), `Input`, `Textarea`, `QUIET_FIELD` and `QUIET_TEXT` (the zoom,
  the project heading), `Select` (a styled native `<select>`, sizes `md`, `sm`, `bar`; `className` for layout only),
  `Segmented` (`fields.tsx`' `Seg` is its alias; a group with `aria-pressed`; a wider track shared by its buttons
  equally; `SEGMENTED_TRACK` and `SEGMENTED_BUTTON` for the canvas toolbar's switches; `SEGMENTED_BAR_*` is unused since
  slice 38), `Check` and `CHECK_LABEL` (a native
  check box, a 24 px row), `Field` (label, hint, ids), `tabsListVariants` and `tabVariants` (`density: "panel"` for the
  left panel, `"canvas"` for the canvas tabs' strip with `CANVAS_TAB` and `CANVAS_TAB_ON`, slice 38), `chipVariants`, `cardVariants` and `ADD_TILE`, `menu.ts` (`MENU_CONTENT`, `MENU_ITEM`, …, shared by the
  Radix menus and `canvas-menu.tsx`), `DISCLOSURE_HEADER`, `toolButtonVariants` (no edge; `size: "toolbar"`, the canvas toolbar's 28 px
  icons, slice 38), `list-row.ts` (`ROW_NAME_WINS`, `ROW_PHYSICAL`: a row's name up to 65 %, its physical names cut;
  `Li`'s `physical`, slice 38).
  `cn` is `@/ui/lib/utils` (tailwind-merge knows the scales). **The tokens** are in `globals.css`: `h-control-md`,
  `-sm`, `-bar`, `min-h-target`/`size-target` (24 px), `text-title`, `-section`, `-body`, `-small`, `-label`, `-code`,
  `rounded-sm`/`-md`/`-lg` (4, 8, 12 px), `shadow-pop`, `border-im-line-control`, `--im-card-line` (the canvas's own
  edge), `--im-on-accent`. InfoMapper's `TextField` and `TextArea` keep D-66's draft and draw with `Input` and `Textarea`.
- **The guard** (`tests/control-style-guard.test.ts`, rules in `tests/lib/control-style.ts`): an AST check of every
  `.tsx` file outside `src/ui`. On `<button>`, a field `<input>`, `<select>` and `<textarea>` it refuses an edge, an
  arbitrary radius or px height, a radius with a height or size, from a literal, a template, `cn`'s arguments or a
  constant of the file or of another under `src/`, and every native `<select>` but `Select`'s. `…Variants` calls and
  constants exported by `src/ui` are the shared look; `min-h-target` is allowed. Since slice 38 it has no exception (`EXCEPTIONS` is
  empty) and its "to convert" list is empty. **A new control** takes a component or its variants; a look
  that does not exist yet goes into `src/ui/components` (layout classes, width and margin, stay at the call).
- **The type guard** (fix/12px-rest, D-102's note): `tests/text-size-guard.test.ts` (rules in `tests/lib/text-size.ts`)
  fails a `.tsx`, `.ts` or `.css` file of `src` that sets a text size under 12 px (`text-[…]`, `fontSize`, `font-size`,
  `--text-…`), except its `EXCEPTIONS` (the grip, React Flow's attribution, what scales with the canvas's zoom, the
  document's legend), each with its reason. **A later small text on the canvas's cards** is named there.
- **The check script** `npm run ui:check -- --label <name>` (`scripts/ui-check.ts`, pure rules in
  `scripts/lib/ui-check-rules.ts`, `tests/ui-check-rules.test.ts`): its own dev server on 127.0.0.1:3400
  (`.next-ui-check`) and its own data file, `.data/ui-check-db.json`, reset from the demo with long names on every run
  (never the development or the demo file; since slice 39 InfoMate holds the `infocatalog` licence there, and the screens
  include `landing`, `catalog-…` and `catalog-drawer-…`); every screen of its list at 1280, 1440 and 1920 px light and dark and at
  390 px light: overlaps, controls past the edge, text out of its control, words run together, targets under 24 px
  (WCAG 2.5.8's spacing), cut text, pages wider than the screen, and the kinds of control, into
  `.data/ui-check/<label>-<time>/` (`report.md`, `report.json`, screenshots). `--only a,b` (screens by prefix),
  `--widths`, `--themes`, `--url` (a running server). **Covers** (`Cover`, `coversOver`): a side panel open over the
  canvas (`aside[data-overlay="true"]`, slice 38), a drawer while its scrim shows (the element after a shown
  `[data-testid$="-scrim"]`: InfoCatalog's under 1,100 px) and an open pop-over (`[data-radix-popper-content-wrapper]`,
  a facet chip's list) hide what lies under them, as a dialog does (fix/ui-check-cover): a control whose centre one
  covers is left out of the overlaps, words run together and small targets, and a control partly under one does not
  collide with that cover's controls (nor count against their spacing); covers come in document order, a later one over
  an earlier one. **A control's text as shown** (`shownText`): each text node cut to the content boxes of the elements
  that clip it, up to the control, so a name cut with an ellipsis ends inside its clip's padding and the gap to its
  neighbour is the one seen. `--compare <before> <after> [--slice <n>]` writes
  `.data/ui-check/slice-37-before-and-after.html`. React Flow's attribution link is a named exception. Not part of the
  e2e run or CI; never against Postgres.
- **The canvas toolbar** (slice 38, D-90): `src/canvas/CanvasToolbar.tsx`, in `AppShell`'s `<main>` through the slot
  `canvasTools` (before the page's content), outside React Flow: a strip over the canvas's area with `pointer-events:
  none` and the `@container` query, the toolbar (`bar-canvas`, `role="toolbar"`) centred 12 px from the top. Its groups:
  `LayerSwitch` | Focus, Changes | the tools | `NotationSwitch` | `NamesMenu` ("Names ▾", `button-names`, a Radix
  pop-over with `forceMount`, `menu-names`, holding `NamesSwitch`) | `ZoomControls` | `MoreTools`. **"More"** is by the
  strip's width, never the window's (`src/canvas/more-breakpoints.ts`: `MORE_NAMES` 635, `MORE_FOCUS` 595, `MORE_TOOLS`
  444 px, each with its `@max-[N]:hidden` class for the bar, `MORE_BUTTON`, `inMore(group, room)` for the menu's items,
  which read the strip's width from `toolbarRoom`, a `ResizeObserver`'s store; widths measured 631, 591, 440 and 313
  px). Below 313 px the toolbar scrolls sideways with the tab rows' fade. **The room:** `TOOLBAR_TOP_ROOM` (70 px,
  `src/domain/canvas/geometry.ts`) in `fitViewport` and `boundsViewport`; every bringing into view goes through
  `showBounds` (`src/canvas/show-bounds.ts`), never `rf.fitBounds`; placements in the view read `placeRect()`
  (`ModelCanvas`). The Changes bar and the concept question stand at 58 px. **A later control on the canvas** goes into a
  group of the toolbar and, if it can leave, into "More" with a breakpoint measured as the others; **a later fit or
  placement** leaves the room. The toolbar adds two drawing layers by overlap (`e2e/slice-38/S38-layers.spec.ts`,
  MEASURE-only, kept out of the full run by the config's `testIgnore`).
- **The homes as pages** (slice 38): `AppShell`'s `page` gives the project home no side panels, no toggles and no
  read of the panels' cookie; both homes are `max-w-[1320px]`; the project home's grid is `columns-project-home`
  (`column-project-work`, `column-project-lists`), "Other projects" `section-other-projects`, the workspace home's
  "Other workspaces in …" `section-other-workspaces`, both from the shell's data.
- **The generated documents** are compared with `npx tsx scripts/document-texts.ts <label>` and `diff -r` against
  `.data/ui-check/documents-before` (18 files: six documents' Markdown, HTML and CSS): a UI change leaves them unchanged.

**The theme (slice 32, D-85).** The cookie `im-theme` (`light` or `dark`; System deletes it; per browser, not per person)
is read by the root layout (`src/app/layout.tsx`), which renders `data-theme` on `<html>`; the rules are
`src/ui/theme.ts`, the click (`chooseTheme`: the cookie first, then the attribute) and the listener for the back-forward
cache and another tab (`ThemeSync`, `pageshow` and `visibilitychange`) `src/ui/theme-sync.tsx`, the menu's section
`src/app/_components/theme-choice.tsx` (Radix radio items drawn as one segmented row). **A dark value is written only
under Tailwind's `dark` variant** (`@variant dark { … }` inside its rule, or a `dark:` utility), never under
`@media (prefers-color-scheme: dark)`: the variant in `globals.css` is the one place that reads it (the media query while
no theme is chosen and not Light, or `data-theme="dark"`). Another CSS file takes it with `@reference
"../app/globals.css";` (`canvas.css`). `tests/theme-css.test.ts` fails any other reader and compiles `globals.css` with
`@tailwindcss/node` (a devDependency at the build's version) to check both selectors. `color-scheme` follows the choice
(`light dark` for System). InfoDocumenter's pages keep their own tokens and `color-scheme: light`; the thumbnails take the
page's tokens (AD-32). `global-error` shows System (`docs/known-limitations.md`).

**Canvas (AD-24).** React Flow with the named workarounds listed under AD-24 in docs/decisions.md. Follow them in all canvas work; the spike in spikes/canvas-react-flow shows how.

**Local adapter and development sign-in (AD-29).** On the local adapter data lives in a JSON file on the server
(`.data/dev-db.json`, git-ignored) and people sign in by picking a test user. Both exist only in development: a production
build must refuse to start them, and since slice 29 so does a server on Postgres. The local adapter enforces the same
rules as a real database would: versions, change events in the same write, uniqueness and the “exactly one target”
checks from the data model. It stays for development, the demo and the full e2e run (AD-29's note).

**The Postgres adapter (slice 29, AD-37).** Chosen by `INFOMAPPER_DATA` (`src/data/mode.ts`: `local` by default,
`postgres` set only by `npm run dev:pg`, the Postgres scripts, CI's Postgres jobs and Vercel; never in `.env.local`). The
two never mix: on Postgres `assertNotProduction` refuses the local adapter's files and the development session; on the
local adapter no pool is made.
- **Reads** (`src/data/postgres/`): `store.ts` reads every port with one statement per table, then the domain's own
  rules (`workspaceModelOf`, `liveRequirementLinksOf`, `liveLabelLinksOf`, `liveProjectPinsOf`, `workspacePeopleOf`,
  `workspaceSnapshotOf`); a call over several tables runs in one read-only REPEATABLE READ transaction
  (`readTransaction`). The rows go through the shared rules in `src/data/rows.ts` (a module's defaults and upgrades;
  the local adapter re-exports them) and the sorts in `src/data/order.ts`. **A later port** gets its read on both
  adapters and its case in `tests/contract/reads.test.ts`, never a rule of its own in SQL.
- **The stored order** (AD-12's notes, `data-model-v2.md`): `tables.ts` orders a table by its time column, then its
  key; the loader stamps a row's place in the file into the column's microseconds (`load.ts`, `stampPlaces`) and moves
  a crowded millisecond's overflow into the following milliseconds (`spreadCrowded`, slice 30); `apply` stamps a write
  set's inserts by place and never sets a time column on an update; the pool reads `timestamptz` truncated to
  milliseconds (`config.ts`). The local adapter keeps its file's order. **Where an order means something, the domain
  sorts** (`byCreation` in `workspace-model.ts`, `laterOrSame` in `mapping-rules.ts`): a later list that is drawn or
  decides something sorts in the domain too.
- **Types and TLS** (`config.ts`): `numeric` and `bigint` as numbers, the connection string's `sslmode` dropped and
  the server verified against `supabase-ca.crt` (traced into every route by `next.config.ts`). The pool
  (`pool.ts`): 5 connections, 5 s idle, `attachDatabasePool` on Vercel, the transaction pooler, never a named statement.
- **Writes** (slice 30, AD-38): `src/data/postgres/write.ts` (`applyWriteSet`): one transaction per write set; the
  locks (`needsOrganizationLock`: the organization's row first, then the workspace's, `for no key update`;
  `LOCK_TIMEOUT` 15 s since slice 31, then `BUSY_MESSAGE` with code `invalid`); the access read again
  (`ApplyOptions.access`, recorded by `recordingStore` in `src/app/_lib/checked-access.ts`, compared by
  `accessChangedRefusal`); the three write phases (removes and soft deletes, inserts in key order, updates); the change
  events and the undo history (`ApplyOptions.history`); the count rules (`countChecks`, `countRefusal` in
  `src/domain/commands/count-rules.ts`, which the local adapter runs too); the database's errors as the local adapter's
  refusals. **A later count rule** goes into `count-rules.ts`, checked by both adapters inside their write.
  **A later write** goes through `runCommand` or passes its checked access and history to `apply` as undo does.
  `app_user.auth_user_id` is never handed out with a person's row (`POSTGRES_ONLY` in `tables.ts`).
- **The undo history** (slice 30, D-59's note): the port's `state` (the pages), `next` and `drop` (undo), and
  `HistoryChange` through `apply`; on Postgres `undo_step` (`src/data/postgres/undo-history.ts`,
  `POSTGRES_ONLY_TABLES`: the store's own table, which the schema check and the registry guard know apart from the
  domain's); on the local adapter in memory (`withChange`).
- **The import's upload** (slice 30, L2): `src/ui/import-upload.ts` (gzipped JSON, `MAX_UPLOAD_BYTES` 4.4 MB compressed,
  `MAX_INFLATED_BYTES` 25 MB), the route `src/app/w/[workspaceId]/import/route.ts` (`application/gzip` only,
  `maxDuration` 300).
- **The server and the save state** (slice 30, D-84): `ShellData.server` (`local`, or `online` with
  `INFOMAPPER_SERVER_NAME`); the store `src/ui/save-state.ts` (`reportSave`, `reportedAll`, `failureText`), fed by
  `rowSaves`, `useAction`'s `run` (`read: true` for a preview), undo and redo, `ModelCanvas`'s action props and the
  import; the pair `src/app/_components/save-indicator.tsx` (`group-save`; `AppShell`'s `savePair` is off on the
  document editor's page, whose bar draws it). **A later write the page sends outside these** calls `reportSave`.
- **Sign-in on Postgres** (AD-04's note): `src/app/_lib/supabase.ts` (`supabaseServer`: the request's cookies first, so
  no page is prerendered; only the sign-in and sign-out actions pass `write: true`), the proxy's `postgresProxy`
  (`getClaims`, never on `THUMBNAIL_PATH`), `getSession`'s `postgresSession` (`users.getByAuthUserId`, every organization
  unlocked), `/sign-in`'s `AccountSignInForm` and `signInWithAccountAction`. Since slice 33 Join, "Sign in and join"
  and "Set password" (`src/app/_actions/links.ts`) pass `write: true` too.
- **Invitations and passwords** (slice 33, AD-40): the rows `invitation` and `password_reset` (people tables, outside
  undo, format 18); the commands `src/domain/commands/invitations.ts` (the domain gets a link's SHA-256 only, never a
  token or a password; `joinWrites` in `people.ts` is the membership rule); the ports `invitations`, `passwordResets`
  and `users.getAuthUserId` (the one read that hands out an account's link; Postgres reads never return it with the row).
  The server side: `src/app/_lib/supabase-admin.ts` (**the only reader of `SUPABASE_SECRET_KEY` in `src/`**,
  server-only; `invitationsReady`), `link-tokens.ts` (32 random bytes, base64url; the address of a link sent to others is `sentLinkOrigin`: on a Vercel preview `https://$VERCEL_BRANCH_URL`, else the request's own, `link-origin.ts`, fix/links-branch-address; the People tab's organization link too),
  `people-links.ts` (what the commands read), the People tab's actions in `src/app/_actions/people.ts` and the links'
  public ones in `links.ts` (the Auth account first, removed again when the write is refused; the invitation read again
  after any refusal). The pages `/invite/[token]` and `/reset/[token]` are outside the app shell; `src/proxy.ts` lets
  `LINK_PATH` through without a session in both modes. **A later public page** gets the same exception and nothing else.
  `scripts/check-client-bundle.ts` (CI's smoke job, after the build) fails when a client file holds the key, its name
  or `supabase-admin`. **A token or a hash never goes into a change event** (`SECRET_COLUMNS`), a log or a page.
- **The timing record** (`INFOMAPPER_TIMING=1` only): `src/data/timing.ts` (`timedStore`, the pool's timed clients;
  since slice 30 `countWrite`, a write's lock wait and transaction) and `src/app/_lib/timing.tsx` (`withTiming` for a
  route or an action, nested ones counting into the outer record; React's `cache` for a page, `TimingRecord` at a
  page's end, `serverTimingHeader`). Writes, undo, redo and the import log one line of numbers each. Numbers only.
  **A later page to measure** puts `<TimingRecord />` last.
- **The data:** `npm run pg:seed` builds the demo and "Performance test" in memory (`scripts/lib/seed-rows.ts`) and
  loads them with `loadRows` (one transaction, the database's own key order, a field no column holds refused, counts
  checked); it never reads a JSON file, so never KB. Its `--reset` refuses while the database holds an organization the
  seed does not make (`resetRefusal`, `scripts/lib/seed-organizations.ts`, inside the reset's transaction).
- **KB's copy** (slice 31, AD-39): `replaceOrganization`, `placeAll` and `readOrganization` in `load.ts` (one organization's
  rows replaced in one transaction, stamped by their places in the whole file, counts checked; people never deleted);
  the file only through `scripts/lib/backup-file.ts` (`backupPath`, `readBackupCopy`: under `.data/backups/`, never
  `dev-db.json`, a temporary copy, upgraded in memory); KB's rows by key in `scripts/lib/organization-rows.ts`; the target
  check `devTargetRefusal` (`scripts/lib/pg-env.ts`). Tests: `tests/kb-copy.test.ts` (the path rule, the rows, the target),
  `tests/contract/copy.test.ts` (in CI's container: the demo's file copied, every read on both adapters equal, the copy
  again, `--remove`, backup and restore, the refusals, the reset's guard). **The name "KB" stands in code only in
  `scripts/pg-kb.ts` and `scripts/kb-counts.ts`**; `tests/own-model-guard.test.ts` fails a spec, fixture, helper, config
  or workflow that names it, reads the local file or the backups, or uses `INFOMAPPER_KB_EMAIL` / `INFOMAPPER_KB_PASSWORD`.

## Testing (AD-21)

- `domain`: Vitest unit tests next to the code (`*.test.ts`). Every business rule gets a test.
- Each slice: Playwright end-to-end tests in `e2e/slice-XX/`, one per acceptance criterion in the PRD, named after
  the criterion id. They run against a seeded local database, never against production.
- **The e2e window** is 1,280 × 770 px (`playwright.config.ts`, was 720 until slice 38) and slice 1a's `openCanvas`
  stores the view it is given 50 px lower (`belowToolbar`, `TOOLBAR_BOTTOM`), both for the canvas toolbar (Łukasz,
  slice 38): what a spec places at the view's top stands below the toolbar, with the canvas's height as before. A spec
  that clicks a card row by its place on the screen counts the 50 px; a fixture with its own window says so (slice 11's
  1,536 × 864).
- **Test runs** (Łukasz, 4 November 2026; one regime for every slice, replacing slice 4b-2's and 5a's; the full run and
  the single-file check in GitHub Actions since chore CI e2e, 6 November 2026):
  - After each step: the slice's specs, the earlier specs of what the step touched, and CI (lint, typecheck, unit
    tests). A failing test is run three times on its own to tell a flake from a bug: the single-file check below.
  - **Exception:** a step that touches shared infrastructure (undo and change groups, the save chain, the canvas's
    layers, the table registry, the local adapter) runs one full e2e run in that step, and its report says why.
  - Before a merge into `dev`: one full e2e run, on a commit that already contains `dev`'s head (merge `dev` into the
    branch first). It also counts for a later commit when the diff from the tested commit touches only Markdown files in
    `docs/` and the repository root; the report shows it with `git diff --stat <tested>..HEAD` (Łukasz, 7 November 2026).
    A release from `dev` into `main` needs none of its own under the same rule (The slice cycle, 8).
  - **Required checks** (the rulesets on `dev` and `main`, chore/dev-branch): CI's `check` and Schema's `migrations` and
    `smoke`. The E2E workflow's jobs are named `e2e-plan`, `e2e-part`, `e2e-report` and `e2e-check`, so that none shares
    a name with a required check (a skipped job counts as passed). The full run stays a rule of this file, not a
    required check.
  - **The full run is the workflow "E2E" (`.github/workflows/e2e.yml`) on the commit the report names:** its twenty-eight parts
    (`e2e/parts.ts`) side by side on GitHub's Linux runners, each with its own fresh dev server, no retries; one job
    merges their reports. Start it by hand (`gh workflow run e2e.yml --ref <branch>`, or "Run workflow" on the Actions
    page) or with the label `full-e2e` on the pull request (it tests the branch's head commit). A push starts none; a
    second full run for the same branch cancels the first. A run with the input `parts` (e.g. `1 7`) is for trying the
    workflow and is **not a full run** (its summary says so).
  - **A part that hangs** (chore/e2e-part-timeout, 20 December 2026): a part's and a check round's test step stop at 30
    minutes (`timeout-minutes` on the step; the slowest normal part took 16 in 90 runs), inside the job's 45. A step of
    its own under `always()` then writes `part.json` (`finished` false, `exit` null) and copies the memory logs, and the
    uploads run, so the part's artifact names the test that began and never ended (the memory log's `begin` without its
    `end`), which the summary prints. A stopped part leaves no blob and no trace of that test: rerun it alone with the
    single-file check. **A runner that stops answering is caught by no limit inside the job** (run 50648067227, attempt
    1: no step after the test step ran, no log); the summary then lists the part among "Parts that left no blob" with no
    folder of its own, and its tests are missing from the counts (`scripts/lib/e2e-summary-rules.ts`).
  - **Heap peaks** (chore heap findings, 13 November 2026): a full run's heap peaks include garbage not yet collected;
    with a forced GC, slices 20 to 26 retain 4 to 8 MB a test (the 6 MB below holds). The retained growth is React's
    development-only async tracking in the RSC server bundled with Next.js (`pendingOperations` keeps every rendered
    request); production builds don't have it. Add a part (or recut) when a part's peak in a full run reaches about 2 GB; do
    not hunt an app leak for that growth unless a forced-GC measurement shows more than about 8 MB a test.
  - **The Postgres side** (slice 29): the full run stays on the local adapter; `e2e/slice-29` is kept out of its parts
    (`POSTGRES_ONLY_FOLDERS`, the local config's `testIgnore`). The Schema workflow (`schema.yml`) runs on every push:
    the schema check, the contract suite with Postgres (a second database of its container; `INFOMAPPER_CONTRACT_DB`,
    localhost only, since the suite empties it) and the smoke job (Supabase's local stack, Postgres and Auth only; a
    production build; `playwright.pg.config.ts`). CI never connects to `infomapper-dev`. The smoke set needs no
    `e2e/settle.ts`: it never reseeds. Since slice 30 the contract suite has the writes too (`tests/contract/writes.test.ts`,
    in its own database `{name}_writes`: every kind of write on both adapters, the count rules and the undo history under
    concurrent writes), and the smoke set writes (`S30-smoke-writes.spec.ts`), **only against a database on this machine**
    (F13): against `dev:pg` or the preview those specs skip. Since slice 39 the smoke set's `signIn`
    (`e2e/slice-29/helpers.ts`) goes on through the landing zone's "Open InfoMapper" when sign-in lands there (InfoMate
    holds the licence on `infomapper-dev`; CI's stack holds none), so every smoke spec starts in a workspace as before. Slice 30's measurement (`S30-measure.spec.ts`, `MEASURE=1`)
    runs on `dev`'s preview; the Postgres-only specs stay in `e2e/slice-29` (the config's `testDir`, `POSTGRES_ONLY_FOLDERS`).
    Since slice 31 the measuring specs (S29-08, S30-measure) measure the demo by default, or the workspace
    `MEASURE_WORKSPACE` signed in with the account the variables named by `MEASURE_EMAIL_VAR` and `MEASURE_PASSWORD_VAR`
    hold (`e2e/slice-29/measure-target.ts`): then they record numbers only (no trace, screenshot, video or HTML report),
    write their raw files to `.data/measure/s31/` and name objects by role. **KB is measured only that way, from the
    laptop; never in CI** (the repository and its artifacts are public).
  - **The single-file check:** `gh workflow run e2e.yml --ref <branch> -f files="e2e/<folder>/<spec>.ts ..." -f
    rounds=3`: `rounds` jobs side by side, each with its own fresh dev server, each running the files once (paths under
    `e2e/` only, checked before a server starts).
  - **What a run leaves** (14 days, on the run's page): the job summary (the commit, counts, the parts that left no blob,
    tests that began and never ended, failed tests, each part's time ("stopped" for a part stopped at its limit), heap peak against the runner's restart threshold, lowest available memory and restarts printed, and the folder
    times); the artifact `report` (the merged HTML report with the failures' traces, and `report.json`); per part
    `part-<n>` (`test-results/part-<n>/`: traces, `server.log` with the dev server's output, the memory log
    `e2e-memory-ci-part<n>.*.jsonl`, `part.json`); per check round `check-round-<n>`. Download with
    `gh run download <run id> -n <artifact>`. Never upload `.data/` (it holds the session secret).
  - Report each full run's link, commit, wall-clock, its parts' times and heap peaks, and passed / failed / skipped /
    expected failures. Expected failures are `test.fail` with a condition and a known limitation, only on Łukasz's
    decision (none since slice 16, which fixed S2B-06's right drag off Windows and S6A-10 at 1,201 px on Linux). PRDs no
    longer call a slice small or large.
  - **The local run is the fallback** when GitHub is down: `npm run e2e` (from scratch, no dev server running) runs the
    same parts one after another on the laptop (about 95 minutes); a single-file check is the same `npm run e2e --
    <file>` three times, one after another, each with a fresh server. Keep a failing local run's traces
    (`test-results/part-<n>/`) and log before any rerun. The e2e run has been run in Europe/Warsaw only (the workflow
    sets `TZ`).
- **A race in a test** (Łukasz, 9 November 2026): find its cause. The test waits for a state the user can observe
  (a text, a class, a count), never for a fixed time, and its assertions stay as they are. If the cause is in the
  application, fix it and report it as a bug, unless the cause is shared infrastructure (The slice cycle, 4).
- **Canvas clicks in e2e** (fix/e2e-visible-clicks): a click on a canvas element goes through `clickVisible`
  (`e2e/canvas-click.ts`), never a plain `click()`, which may scroll the canvas and lose the click. The canvas scroll
  watch (`e2e/canvas-scroll-watch.ts`, run by `e2e/settle.ts`) fails a test that scrolls `.react-flow` or `.im-canvas`,
  except by one rule, a note's typing (`docs/known-limitations.md`).
- **When to measure** (Łukasz, 9 November 2026): a measuring sitting only in a slice that changes how the canvas is
  drawn (cards, lines, layers), as that slice's performance gate; otherwise the element guard, LayerTree and the commit
  counts are enough. The bench bars listed under "Commands" stay gates (they came from decided PRDs); a new bench has a
  bar only when Łukasz approves one (usually in step 1), and without one it reports a reference figure.
- **Tailwind classes glued to a placeholder** (slice 28): `tests/class-placeholder-guard.test.ts` scans every
  `className={`…`}` in `src/` for a Tailwind utility glued to a `${…}` (`p-2${on ? "" : " x"}`): Tailwind's scanner
  reads it as one token and never generates the class (F6 and the editor's grid in slice 28). Write a space between a
  class and a placeholder. The app's own CSS classes glued to one (`row${sel ? " sel" : ""}`) are left alone.
- Use `data-testid` attributes for elements tests need; name them after the components (e.g. `card-entity`,
  `panel-inspector`, `nav-breadcrumbs`).
- **Łukasz's test model** (since slice 8's manual acceptance, 28 October 2026): the organization KB with the workspace
  "Kanton Basel" is a real business model he builds by hand to test and give feedback. **Since the switch on 20 November
  2026 (AD-39's note) KB online in `infomapper-dev` is the master**, worked in on `dev`'s preview with his own account;
  the local KB in `.data/dev-db.json` is **an untouched archive since 21 November 2026** (slice 34, option a): Łukasz no
  longer works in it and nothing changes it (no reset, no format upgrade, no `seed:large`, no write through a dev
  server). The rules since the switch:
  - **Supabase is on a paid plan** (Łukasz, 24 November 2026, AD-39's note): `infomapper-dev` is never paused and has
    Supabase's own backups (retention: to be checked by Łukasz in Supabase's dashboard).
  - **A manual `pg:backup` before every `pg:migrate`, and before a merge into `dev` only when KB changed since the last
    backup;** Supabase's backups otherwise (AD-39's note of 24 November 2026, replacing slice 33's rule); the prompt for
    each says so. **Not** before an acceptance on `dev:pg` with the demo accounts (they do not see KB). Before a
    migration that adds a table the backup runs from `dev`'s code, or from code whose `pg:backup` leaves out a table the
    database does not have yet (since slice 33 it names it and reads the rest). Since slice 35 a backup holds KB's
    baselines with their contents inline.
  - **Slice acceptances on `dev:pg` use the demo accounts only** (they do not see KB).
  - **`pg:kb` from the local file is not run after the switch** (it would overwrite the master with an older copy; the
    script has no guard against it yet, `docs/ideas.md`); a restore is `pg:restore` from `.data/backups/pg/`.

  **The archive** (`.data/dev-db.json`): it holds his real e-mail and KB's organization password hash, so it is never
  committed and read only on a copy of a backup (the scripts refuse `.data/dev-db.json` itself and any path outside
  `.data/backups/`; counts only). Its backups stay under `.data/backups/` (`dev-db-<yyyymmdd-hhmm>.json`, the newest also
  `kb-model-latest.json`; git-ignored). KB was copied from it into `infomapper-dev` in slice 31 (C1.2, `pg:kb`, AD-39: its
  content and his e-mail, never the password hash; he signs in online with his own Supabase account); it was KB's master
  until the switch (C1.1, 20 November 2026). **No e2e, smoke or measuring run opens KB or signs in with his real e-mail
  where its artifacts are public**; the measurement of KB runs from the laptop only. KB online is changed only by his own
  use and by `pg:restore` and `pg:kb -- --remove` on his command (since the switch never `pg:kb` from the local file);
  never reset (the reset refuses while KB is there).

## Security

- Secrets only in `.env.local` and `.env.postgres.local` (both git-ignored; the Postgres scripts read the second only
  after `git check-ignore`) and in Vercel's Preview variables (Secret). Keep `.env.example` up to date with every
  variable, without values. Never print, log, commit or quote a key, a password or a connection string: name a database
  as host/database only (`targetName`).
- The Supabase secret key (`SUPABASE_SECRET_KEY`, acting as `service_role`) is used by the scripts and, since slice 33
  (AD-40), by the app on the server, only in `src/app/_lib/supabase-admin.ts`; never `NEXT_PUBLIC_`, never in a client
  file (CI checks the build), never printed or logged. In Vercel it is a Preview variable scoped to `dev`, Sensitive; it
  already existed there before slice 33 (when and why is not known), and since slice 33 it holds a key of its own,
  `vercel_dev_preview`, which only the preview uses. Row Level Security stays on for every table with no public policies unless a decision
  says otherwise; `npm run schema:check -- --existing` checks it.
- Never log personal data or rich-text content.

## Environments and hosting (slice 29)

| # | Environment | Adapter, sign-in | Its values |
| --- | --- | --- | --- |
| 1 | `npm run dev` on the laptop | local (`.data/dev-db.json`, KB; `.data/demo-db.json`), the development sign-in | none needed |
| 2 | `npm run dev:pg` on the laptop | Postgres on `infomapper-dev` (the demo, "Performance test" and, since slice 31, a copy of KB), Supabase Auth | `.env.postgres.local` |
| 3 | The Vercel preview of `dev` | Postgres on `infomapper-dev`, the same data, Supabase Auth; writes from `dev`'s first deployment with slice 30 | Vercel's Preview, scoped to the branch |
| 4 | Production (slice D) | its own Vercel project `infomapper-app` and Supabase `infomapper-prod` | – |

Environments 2 and 3 share `infomapper-dev`: since slice 30 a write in one shows in the other, and a
`pg:seed -- --reset` changes what the preview shows (the undo histories too). The server badge reads
`INFOMAPPER_SERVER_NAME` (`dev` in `.env.postgres.local` and in `dev`'s Preview variables). **Running against Postgres:**
`npm run pg:check`, `pg:migrate` (the only way to migrate `infomapper-dev`; slice 30 added `undo_step`),
`schema:check -- --existing`, `pg:seed`, `pg:accounts`, `dev:pg`; `npx tsx scripts/pg-lock-check.ts` checks the
writes' lock and a count rule there in a workspace of its own. Since slice 31 KB's copy is there too (`pg:kb`,
`pg:backup`, `pg:restore`, `pg:accounts -- --kb`; AD-39): a copy, a restore or a removal shows on the preview at once.

**A `pg:` script is run only from a checkout whose code is the one its docs describe** (slice 31, after step 4): check
the branch before giving or running one. A `pg:` script of another branch may lack a guard the docs promise: `dev`'s
`pg:accounts` before slice 31 ignored `--kb`, gave every person in `infomapper-dev` the demo password (KB's account
included) and printed every e-mail. Until a slice that adds or changes a `pg:` script is merged, its command runs only on
that slice's branch, and the prompt names the branch.

**Hosting rules** (AD-22's note):
- **Vercel project `infomapper-app-dev`** (Pro, `fra1` beside Supabase's Frankfurt, Fluid compute, Node.js 22.x set
  explicitly because Vercel's default is newer than `engines`). Production in slice D gets its own project,
  `infomapper-app`, and Supabase `infomapper-prod`.
- **Only `dev` deploys** (chore/dev-branch; `slice/29-database-skeleton` until then), as a Preview, by two layers that
  say the same: `vercel.json`'s `git.deploymentEnabled` and the project's Ignored Build Step. Why both: Vercel reads
  `vercel.json` from the commit it builds, so a branch without the file would deploy. `dev` is reached at its branch
  address, `infomapper-app-dev-git-dev-lukaszs-projects-9ffbc132.vercel.app` (a preview domain, so Standard Protection
  covers it). The project's Production Branch stays `main`, although the repository's default is `dev`; `main` never
  deploys in this project. Making `dev` the Production Branch waits for slice D.
- **To preview another branch,** change three things together: `deploymentEnabled`, the Ignored Build Step's branch name
  and the variables' branch scope.
- **Never delete the project's last Production deployment:** while none exists, Vercel classifies any build as
  Production, even from a preview branch (seen twice on 17 November 2026; community reports, no official answer). The
  current one is an inert bootstrap (no variables; its local mode refuses). The same care applies to the production
  project's first deployment in slice D.
- **The import wizard** detects `spikes/canvas-react-flow` and offers a multi-service project: import standalone, root
  `./`, and ignore its services prompt (`vercel.json` has no `services` key).
- **Variables:** Preview only, branch-scoped; the three connection values (`INFOMAPPER_DATABASE_URL`, `SUPABASE_URL`,
  `SUPABASE_PUBLISHABLE_KEY`) as Secret, `INFOMAPPER_DATA`, `INFOMAPPER_TIMING` and, since 27 December 2026, `INFOMAPPER_AGENT_READ` as plain. `SUPABASE_SECRET_KEY` as Sensitive, scoped to `dev` (slice 33, its own key
  `vercel_dev_preview`; see "Security"). **Never in Vercel:** `INFOMAPPER_MIGRATION_URL`, `INFOMAPPER_DEMO_PASSWORD`, `INFOMAPPER_KB_EMAIL`,
  `INFOMAPPER_KB_PASSWORD` (slice 31: only in `.env.postgres.local`). The bypass secret
  (`VERCEL_AUTOMATION_BYPASS_SECRET`) lives only in `.env.postgres.local`.
- **A preview is protected** (Vercel Authentication, Standard Protection): reach it with the bypass header
  (`scripts/preview-probe.ts`, `PG_BASE_URL=<preview>` with `playwright.pg.config.ts`, which then records no trace).
  A Vercel token goes nowhere without Łukasz's decision; its runtime logs are read in the dashboard.

## Things not to touch

- `docs/prototype/` – the frozen reference: changed only by replacing it with the version Łukasz accepted for a slice
  (The slice cycle, 3).
- `spikes/` – throwaway evaluations; only change them when asked.
- `docs/decisions.md` and `docs/data-model-v2.md` – change only together with Łukasz, in the same pull request as the
  code that needs the change. Decisions are taken before the prototype (The slice cycle, 1) and written into
  `docs/decisions.md` at the closing (7); a change to the process alone may change `docs/decisions.md` without code, on
  Łukasz's explicit instruction.

## Commands

```
npm run seed             # demo data into .data/dev-db.json (only if it does not exist yet); since slice 25 with InfoDocumenter's documents (`addSeedDemoData`)
npm run reset-dev-data   # replace .data/dev-db.json with fresh demo data
npm run demo             # the demo data with the Sales star in .data/demo-db.json (seeded if missing; -- --reset), on http://127.0.0.1:3001 beside npm run dev; never touches .data/dev-db.json
npx tsx scripts/licence.ts grant "<organization name>" infocube|infodoc [--file <db>]   # slice 15a (infodoc: slice 25): a module's licence in a local file (development only)
npm run seed:large       # add the workspace "Performance test" (the spike's 100 cards, labels and notes; slice 4b-2: a second canvas with 12 requirement cards) to .data/dev-db.json; works on a file with module rows (the seed's star); on Łukasz's test model only on his command, after a backup (INFOMAPPER_DEV_DB points it elsewhere)
npm run formats:build    # slice 61: rewrite docs/formats/model-v1.schema.json and model-v1.example.yaml from the code (commit them with the format's change)
npx tsx scripts/bench-model-import.ts   # slice 62: the logical model's import (read, plan, write set) on the demo's and Performance test's exports and a file of 500 entities and 10,000 attributes (bars 300 ms and 1.5 s)
npx tsx scripts/bench-model-export.ts   # slice 61: the model export from a snapshot to its text on the demo, the example and Performance test (bar 500 ms on Performance test)
MEASURE=1 PG_BASE_URL=<dev's preview> npx playwright test --config playwright.pg.config.ts e2e/slice-29/S61-measure.spec.ts   # slice 61: the demo's export on Postgres, live and its baseline, YAML and JSON (bar 2 s), the demo account only
npm run guide:build      # slice 69: write the agents' modelling rules (docs/agent-guide/*.md) into src/domain/agent/guide-text.ts (commit both together)
npx tsx scripts/chat-transcript.ts   # slice 70: rewrite docs/prd/slice-70-transcript.md, what one question of the chat sends (no provider, no key)
npm run example:build    # slice 48: rebuild the help's example seed src/data/example/example-db.json (commit it with the seed's change; npx tsx scripts/example-gaps.ts prints its gaps)
npm run dev              # local app on http://localhost:3000; sign in at /sign-in by picking a test user
npm run dev:pg           # slice 29, environment 2: the dev server on infomapper-dev (.env.postgres.local), Supabase Auth
npm run pg:check         # one parameterized query through the transaction pooler, full TLS (-- --migration: the session pooler)
npm run pg:migrate       # the migrations infomapper-dev has not had yet (-- --dry-run lists them); the only way to migrate it
npm run schema:check -- --existing   # compare a migrated database (INFOMAPPER_MIGRATION_URL) with the domain, RLS on every table
npm run pg:seed          # the demo and Performance test into Postgres, counts checked (-- --reset empties every table first)
npm run pg:accounts      # a Supabase Auth account per person of the seed's organizations (INFOMAPPER_DEMO_PASSWORD), linked by auth_user_id; says how many it left out
npm run pg:accounts -- --kb   # slice 31: only Łukasz's own account (INFOMAPPER_KB_EMAIL, INFOMAPPER_KB_PASSWORD), made or kept and linked; prints "linked" only
npm run pg:kb -- .data/backups/<copy of a backup>.json   # slice 31: KB from a backup of the local file into infomapper-dev (again: replaces KB as a whole); counts only
npm run pg:kb -- --remove     # slice 31: remove KB from infomapper-dev (people and other organizations stay)
npm run pg:backup        # slice 31: KB's rows from infomapper-dev into a new .data/backups/pg/kb-<yyyymmdd-hhmm>.json (the local file's shape), counts only
npm run pg:restore -- .data/backups/pg/kb-<yyyymmdd-hhmm>.json   # slice 31: KB back as that backup holds it; KB's undo histories emptied
npm run pg:licence -- grant "<organization name>" infocatalog   # slice 39: a module's licence in infomapper-dev (devTargetRefusal, grant only, idempotent); on Łukasz's command only
npx tsx scripts/kb-counts.ts .data/backups/<copy of a backup>.json   # slice 31: a read-only count of KB in a copy of a backup (counts and schema names only)
npx tsx scripts/pg-auth-check.ts       # Auth on infomapper-dev: Data API off, sign-ups off, admin API, sign-in, getClaims
npx tsx scripts/pg-snapshot-size.ts    # the editor's snapshot per workspace against Vercel's 4.5 MB
npx tsx scripts/preview-probe.ts <preview> [paths]   # a protected preview's status, redirect and regions (bypass header)
npx playwright test --config playwright.pg.config.ts   # the smoke set on Postgres: against dev:pg, or PG_BASE_URL=<preview>
MEASURE=1 PG_BASE_URL=<preview> npx playwright test --config playwright.pg.config.ts e2e/slice-29/S29-08-measure.spec.ts   # slice 29's measurement (LOCAL_DB=<file> against measure:start)
MEASURE=1 PG_BASE_URL=<dev's preview> npx playwright test --config playwright.pg.config.ts e2e/slice-29/S30-measure.spec.ts   # slice 30: the writes (S30-13) and a 10,000-column import (S30-05), INFOMAPPER_TIMING=1 on the preview
npx tsx scripts/pg-lock-check.ts       # slice 30 (slice 31: holds 18 s against 15 s): the writes' lock, the lock timeout and a count rule through .env.postgres.local's database (a workspace of its own, soft-deleted at the end)
npm run build            # production build (npm start serves it; no dev sign-in, no local data)
npm run measure:build    # measurement-only production build in .next-measure (AD-31)
npm run measure:start    # serve it on http://127.0.0.1:3300 with INFOMAPPER_MEASURE=1 (local adapter, dev sign-in)
npm run lint             # ESLint, including the layer rules (eslint-plugin-boundaries)
npm run typecheck        # next typegen && tsc --noEmit
npm test                 # Vitest: src/**/*.test.ts and tests/
npm run e2e              # Playwright: e2e/; own dev server on port 3200, .data/e2e-db.json reseeded before every test
npm run e2e -- --part 2   # one of the full run's twenty-eight parts (e2e/parts.ts); `npm run e2e -- <files>` is one run as before
npm run e2e -- --list    # each part's files, as CI runs them (--part <n>: one part); starts no server
gh workflow run e2e.yml --ref <branch>                                          # the full run in GitHub Actions (or the label full-e2e on the pull request)
gh workflow run e2e.yml --ref <branch> -f files="e2e/slice-06a/S6A-07.spec.ts" -f rounds=3   # a single-file check: 3 jobs side by side, each with a fresh server
gh run download <run id> -n report                                              # a run's merged HTML report and report.json (also part-<n>, check-round-<n>)
E2E_MEMORY_LOG=1 npm run e2e   # with the e2e server's and the machine's memory every 5 s (.data/e2e-memory-<time>-part<n>.*; scripts/e2e-memory-report.ts)
MEASURE=1 npx playwright test e2e/slice-01a/S1A-14.spec.ts   # canvas performance in headed Chrome (S1A-14)
MEASURE=1 npx playwright test e2e/slice-01b/S1B-09.spec.ts   # card resize (C-09), same way
MEASURE=1 npx playwright test e2e/slice-01b/S1B-10.spec.ts   # hover delay (C-10), pan and zoom against slice 1a's median
MEASURE=1 npx playwright test e2e/slice-02a/S2A-14.spec.ts   # group drag and lasso marks (S2A-14)
npm run measure:canvas                                        # every canvas figure, production build, A/B vs slice-02a (slice 2p)
npm run measure:canvas -- --rounds 1 --against slice-02p     # one quick round against slice 2p (slice 2b, S2B-14)
npm run measure:canvas -- --quick --rounds 1 --against slice-02b                            # S2C-12, frames expanded
npm run measure:canvas -- --quick --rounds 1 --against slice-02b --branch-diag collapsed    # S2C-12, all frames collapsed
npm run measure:canvas -- --quick --rounds 1 --against slice-02c                            # S3A-14, labels and notes on
npm run measure:canvas -- --quick --rounds 1 --against slice-02c --branch-diag collapsed    # S3A-14, all frames collapsed
npm run measure:canvas -- --quick --rounds 2 --against slice-03a                            # S3B-15 (b), balanced, frames expanded
npm run measure:canvas -- --quick --rounds 2 --against slice-03a --branch-diag collapsed    # S3B-15 (b), all frames collapsed
MEASURE=1 MEASURE_BUILD=production ELEMENTS_BASELINE=<file> npx playwright test e2e/slice-03b/S3B-15-elements.spec.ts  # S3B-15 (a) element counts
MEASURE=1 MEASURE_BUILD=production npx playwright test e2e/slice-03b/S3B-15-live.spec.ts     # S3B-15 (c) a live canvas against Performance test
MEASURE=1 MEASURE_BUILD=production npx playwright test e2e/slice-04a/S4A-14-elements.spec.ts # S4A-14 viewport counts against slice-03b's (+1, slice 4p's overlay)
MEASURE=1 MEASURE_BUILD=production npx playwright test e2e/slice-04p/S4P-fading.spec.ts      # slice 4p's fading scenarios (measure:canvas runs it on both sides)
npx tsx scripts/measure-trials.ts --rounds 3 --against slice-04a --sides perf/4p-trial-a,perf/4p-trial-f1  # trial branches in one sitting
MEASURE=1 MEASURE_BUILD=production npx playwright test e2e/slice-04p/S4P-10-c08.spec.ts     # C-08 diagnosis, traced (never in a timed sitting)
npx tsx scripts/c08-waiting.ts .data/measure/s4p10-traces/<time>                           # C-08's waiting after the document, from the raw traces
MEASURE=1 MEASURE_BUILD=production npx playwright test e2e/slice-04p/S4P-11-index.spec.ts   # the requirement index in the browser
SCREENS=<folder> npx playwright test e2e/slice-04p/S4P-04-screens.spec.ts                   # screenshots beside the prototype
npx tsx scripts/bench-requirement-index.ts                    # the requirement index on 500 requirements, 5,000 attributes (not a gate); slice 15d: also with 1,500 feeds (bar +25 %)
npm run measure:canvas -- --to-screen --rounds 3 --no-build --against slice-04p             # slice 4b-1: interactions to the screen, pans as presented frames (traced)
npm run measure:canvas -- --to-screen --only fading,pan,c10,lasso,c08,colours --rounds 1 --no-build --against slice-04p  # a subset
npx tsx scripts/to-screen.ts <folder>                         # analyse saved traces again: switches to the screen, pans as presented frames
MEASURE=1 MEASURE_BUILD=production npx playwright test e2e/slice-04b1/S4B1-09.spec.ts       # coverage colours to the screen (always traced)
npm run measure:canvas -- --to-screen --only s4b2pans,c10,lasso,c08,s4b2focus,s4b2screen,s4b2drag --rounds 3 --no-build --against slice-04b1  # slice 4b-2's sitting
MEASURE=1 MEASURE_BUILD=production npx playwright test e2e/slice-04b2/S4B2-15-layers.spec.ts # S4B2-15's layer and element reads
MEASURE=1 MEASURE_BUILD=production npx playwright test e2e/slice-05a/S5A-08.spec.ts         # slice 5a: side panels to the screen, layers
MEASURE=1 MEASURE_BUILD=production npx playwright test e2e/slice-06a/S6A-09.spec.ts         # slice 6a: chips and "Show all" to the screen (HAND_ONLY=1: a chip appearing)
MEASURE=1 MEASURE_BUILD=production npx playwright test e2e/slice-06a/S6A-09-hand.spec.ts    # slice 6a: a chip appearing, phase by phase
npx tsx scripts/bench-import-read.ts                          # slice 7a: read the standard, translate DDL (20,000 and 100,000 column rows)
npx tsx scripts/bench-import-plan.ts                          # slice 7a: plan a re-import, 5 % changed (and P8's digest)
npx tsx scripts/bench-import-write.ts 20000                   # slice 7a: import, re-import and undo through the local adapter, on a copy
MEASURE=1 MEASURE_BUILD=production npx playwright test e2e/slice-07a/S7A-14-review.spec.ts  # slice 7a: the review's filters on 20,000 columns
MEASURE=1 MEASURE_BUILD=production ELEMENTS_BASELINE=.data/measure/s7a14-baseline/slice-06b.json npx playwright test e2e/slice-03b/S3B-15-elements.spec.ts  # S7A-14's element guard
npx tsx scripts/bench-consistency.ts                          # slice 7b: model consistency on 20,000 columns, 5 % changed (bar 50 ms)
npx tsx scripts/bench-import-plan.ts --no-coverage            # slice 7c: the plan with classifications and the classification index (bar 20 ms)
ONLY_REMOVE=1 npx tsx scripts/bench-import-write.ts 20000     # slice 7c: only removing Business key from 2,000 columns (bar 1 s); without it the whole write bench
COMMITS=1 npx playwright test e2e/slice-07c/S7C-14-commits.spec.ts   # slice 7c: canvas commits per classification toggle (on demand; 3 on slice-07b and 7c)
MEASURE=1 MEASURE_BUILD=production ELEMENTS_BASELINE=.data/measure/s7c14-baseline/slice-07b.json npx playwright test e2e/slice-03b/S3B-15-elements.spec.ts  # S7C-14's element guard; slice 8 too (page total +1, see below)
MEASURE=1 MEASURE_BUILD=production ELEMENTS_BASELINE=.data/measure/s9-14-baseline/slice-08.json npx playwright test e2e/slice-03b/S3B-15-elements.spec.ts   # the element guard (S9-14, S10A-12, S10B-10, S10C-11), against slice-08's own counts (slices 9 to 10c matched them; slice 11's page total is +6, the names' check boxes, S11-13)
MEASURE=1 MEASURE_BUILD=production npx playwright test e2e/slice-10a/S10A-12-loops.spec.ts   # slice 10a: 20 loops against 20 relationships, layers and pans (branch only)
MEASURE=1 MEASURE_BUILD=production npx playwright test e2e/slice-10b/S10B-10-lines.spec.ts   # slice 10b: 20 source lines against 20 relationships, layers and pans (branch only)
SCREENS=<folder> npx playwright test e2e/slice-10b/S10B-screens.spec.ts                   # slice 10b: D-62's drawing, light and dark
COMMITS=1 npx playwright test e2e/slice-11/S11-13-commits.spec.ts                         # slice 11: commits of a names switch against the layer switch (dev server, on demand)
MEASURE=1 MEASURE_BUILD=production npx playwright test e2e/slice-11/S11-13.spec.ts         # slice 11: a names switch to the screen, the layer switch beside it, the LayerTree read
SCREENS=<folder> npx playwright test e2e/slice-11/S11-screens.spec.ts                     # slice 11: names and aliases, mixed, exceptions, More, the panel field
SCREENS=<folder> npx playwright test e2e/slice-12a/S12A-screens.spec.ts                   # slice 12a: the delete section (shared and own canvases, armed, the only project), the homes' Undo, light and dark
SCREENS=<folder> npx playwright test e2e/slice-12b/S12B-screens.spec.ts                   # slice 12b: the tiles (seed, empty canvas, collapsed frame, live canvas, workspace home, Performance test) beside the prototype's, light and dark
SCREENS=<folder> npx playwright test e2e/slice-13/S13-screens.spec.ts                     # slice 13: a conflict on a short field, a long text in the rich-text dialog, Not saved, Cleared meanwhile; light and dark
MEASURE=1 MEASURE_BUILD=production npx playwright test e2e/slice-13/S13-head-elements.spec.ts  # slice 13: <head> and <body> on Performance test at 30 %, to compare page totals between builds
SCREENS=<folder> npx playwright test e2e/slice-14a/S14A-screens.spec.ts                   # slice 14a: a note with its mark (45 % and 100 %), its panel's line, a frame's name's line, a read-only note; light and dark
SCREENS=<folder> npx playwright test e2e/slice-14b/S14B-screens.spec.ts                   # slice 14b: a canvas's tab after a refused rename (the line, Not saved, read-only); light and dark
npx tsx scripts/bench-source-hold.ts                          # slice 14b: holding a change's rows on the save chain, 20,000 columns (bar 20 ms; the whole source missed it)
COMMITS=1 SIDE=branch npx playwright test e2e/slice-14a/S14A-13-commits.spec.ts           # slice 14a: canvas commits while a note is written, saved, refused, marked, dropped (dev server; the same file runs on slice-13 for an A/B)
MEASURE=1 MEASURE_BUILD=production npx playwright test e2e/slice-14a/S14A-13-layers.spec.ts # slice 14a: drawing layers with 20 notes without and with the mark (20 real refusals)
MEASURE=1 MEASURE_BUILD=production npx playwright test e2e/slice-15a/S15-layers.spec.ts       # slice 15a: layers and elements on the Sales star with and without roles
MEASURE=1 MEASURE_BUILD=production npx playwright test e2e/slice-15b/S15B-layers.spec.ts      # slice 15b: layers and elements on the Sales star with and without the Σ marks and role pills
SCREENS=<folder> npx playwright test e2e/slice-15a/S15A-screens.spec.ts                   # slice 15a: the star, the Cube tab, the Role, a delete preview, the InfoCube box; light and dark
COMMITS=1 npx playwright test e2e/slice-16/S16-11-commits.spec.ts                         # slice 16: commits of the relationship kinds' switches against the layer switch (dev server, on demand)
MEASURE=1 MEASURE_BUILD=production npx playwright test e2e/slice-16/S16-11.spec.ts         # slice 16: the switches to the screen beside the layer switch, layers and elements with a kind hidden
MEASURE=1 MEASURE_BUILD=production npx playwright test e2e/slice-12b/S12B-10.spec.ts      # slice 12b: both homes' load, three data sets; LABEL=<name> for an A/B run, LOADS=<n>, COLD=<n> first visits
MEASURE=1 MEASURE_BUILD=production npx playwright test e2e/slice-12b/S12B-bytes.spec.ts   # slice 12b: the project home's document, RSC payload and write answers; the thumbnails' share
BROWSERS=1 npx playwright test e2e/slice-12b/S12B-browsers.spec.ts                         # slice 12b: the thumbnails' token colours in Chromium, Firefox and WebKit (on demand)
npx tsx scripts/bench-thumbnails.ts                           # slice 12b: the homes' server work and the thumbnails' cost (index, shapes, paths, bytes, 20 requests, keys; not a gate)
MEASURE=1 npx playwright test e2e/slice-25/S25-layout.spec.ts                             # slice 25: a full data dictionary of Performance test laid out by Paged.js, headless (reference figure)
MEASURE=1 MEASURE_BUILD=production npx playwright test e2e/slice-26/S26-10-figures.spec.ts  # slice 26: the editor on Performance test and the demo: the snapshot's bytes, the state, the tree, the first layout (reference figures)
SCREENS=<folder> npx playwright test e2e/slice-26/S26-screens.spec.ts                     # slice 26: the editor (Auto, a section, Pages out of date), readiness, source tables, the dimensional entities, Formal A3 landscape, Compact in black and white
SCREENS=<folder> npm run e2e -- e2e/slice-34/S34-screens.spec.ts                         # slice 34: the editor's bar and the Markdown dialog on the dictionary with the star, light and dark
SCREENS=<folder> npm run e2e -- e2e/slice-33/S33-screens.spec.ts                         # slice 33: the People tab with pending and expired invitations, the link dialog, the invite page (local)
npx tsx scripts/check-client-bundle.ts                        # slice 33: after npm run build, no client file holds SUPABASE_SECRET_KEY's value, its name or supabase-admin
SCREENS=<folder> npx playwright test e2e/slice-24/S24-screens.spec.ts                     # slice 24: the Entity stereotypes box, its remove dialog, the entity panel's select with the definition; light and dark
SCREENS=<folder> npx playwright test e2e/slice-23/S23-screens.spec.ts                     # slice 23: the Metadata conventions tab, the remove dialog, Settings' Model conventions, the new workspace's language; light and dark
SCREENS=<folder> npx playwright test e2e/slice-22/S22-screens.spec.ts                     # slice 22: the unknown member's section (a value, a value that does not fit, off), Fact Sales' Dimensions; light and dark
SCREENS=<folder> npx playwright test e2e/slice-10c/S10C-screens.spec.ts                   # slice 10c: copies in the panels, the delete, D-47's row, the paste item
npx tsx scripts/bench-catalog.ts                              # slice 39: the catalog's read, index and search at KB's size and 4 x (BENCH_PG: a local Postgres too; reference figures, no bar)
MEASURE=1 PG_BASE_URL=<dev's preview> npx playwright test --config playwright.pg.config.ts e2e/slice-29/S39-measure.spec.ts   # slice 39: InfoCatalog's timing with the demo accounts only (INFOMAPPER_TIMING=1 on the server); S39-03's bar is judged on the preview
MEASURE=1 PG_BASE_URL=<dev's preview> npx playwright test --config playwright.pg.config.ts e2e/slice-29/S42-measure.spec.ts   # slice 42: search with entries, the drawer's Catalog box, an entry's save (items.cat_code, removed again), the demo only; give the path: a bare name ran every spec here
MEASURE=1 MEASURE_BUILD=production LABEL=<name> npx playwright test e2e/slice-46/S46-05-names.spec.ts      # slice 46: the names switch, both check boxes, exceptions, 30 % and 100 %: the time to the names and the main thread's work after them
MEASURE=1 MEASURE_BUILD=production LABEL=<name> npx playwright test e2e/slice-46/S46-08-markdown.spec.ts   # slice 46: the Markdown click on Performance test's two largest documents (Event Timing, the text's time)
npx tsx scripts/bench-baselines.ts                            # slice 35: a baseline's content, size, comparison and taking, on the demo and Performance test (reference figures, no bar)
SCREENS=<folder> npm run e2e -- e2e/slice-35/S35-screens.spec.ts                         # slice 35: the Baselines tab (owner, reader), Rename, Delete, Compare with a filter, beside the prototype's
SCREENS=<folder> npm run e2e -- e2e/slice-36/S36-screens.spec.ts                         # slice 36: the editor from a baseline, the presets, a long changes section, Compare's "Make a document", the delete dialog's line, a gone baseline
npx tsx scripts/bench-documents.ts                            # slice 25: a whole document's content tree (snapshot, state, tree) on Performance test and the demo (reference figure, no bar)
npx tsx scripts/bench-figures.ts                              # slice 27: the dictionary preset with Diagrams' figures, the figures' share of the tree, their SVGs' size (reference figure, no bar)
MEASURE=1 MEASURE_BUILD=production npx playwright test e2e/slice-27/S27-10-figures.spec.ts  # slice 27: the editor with figures: snapshot, state, tree, first layout, what Auto shows after a change (reference figures)
MEASURE=1 MEASURE_BUILD=production ELEMENTS_BASELINE=.data/measure/s9-14-baseline/slice-08.json npx playwright test e2e/slice-27/S27-09-elements.spec.ts  # slice 27: the element guard's views with InfoDocumenter on, the page outline off (the baseline's counts) and on
npx tsx scripts/bench-checks.ts                               # slice 20: the model checks (marks and counts, the home with its lines; bar 50 ms in Node), synthetic, Performance test, demo
npx tsx scripts/bench-checks-against.ts [--against slice-65] [--browser]   # slice 66: the model checks against an earlier tag's, in turns in one sitting (bars: canvas +20 ms, home +30 ms, Performance test's home 15 ms)
npx tsx scripts/bench-checks-browser.ts                       # slice 20: the same in headless Chromium, with the split (the marks: reference 25 ms, not a gate)
npx tsx scripts/count-checks.ts <copy of a backup>             # slice 20: a read-only count of the check lines per workspace and project (counts only, never .data/dev-db.json)
npm run measure:canvas -- --to-screen --only s20 --rounds 2 --against slice-19   # slice 20's sitting: pans at 100 % and 30 % on Performance test, a mark's write and its undo
MEASURE=1 MEASURE_BUILD=production npx playwright test e2e/slice-20/S20-layers.spec.ts   # slice 20: layers and elements on the Sales star without and with the marks
npm run seed:large -- --changes                               # slice 7b: also an import with changes into "Performance test" (16 changes on 9 tables)
MEASURE=1 MEASURE_BUILD=production npx playwright test e2e/slice-07b/S7B-16-changes.spec.ts # slice 7b: the Changes view and Focus to the screen; the home's load
MEASURE=1 MEASURE_BUILD=production npx playwright test e2e/slice-06b/S6B-10.spec.ts         # slice 6b: selection places, the buttons, the background refresh, phase by phase
BROWSERS=1 npx playwright test e2e/slice-06b/S6B-browsers.spec.ts                          # slice 6b: smoke in Chromium, Firefox and WebKit (on demand; needs `npx playwright install firefox webkit`)
SCREENS=<folder> npx playwright test e2e/slice-04b1/S4B1-06-screens.spec.ts               # slice 4b-1's coverage colour screenshots
npx tsx scripts/measure-ab.ts                                 # S2A-14 pan and zoom: main and this branch in turns, dev and measurement build
npm run measure:build && MEASURE=1 MEASURE_BUILD=production npx playwright test <spec>   # the same in the measurement build
DIAG=nolines MEASURE=1 MEASURE_BUILD=production npx playwright test <spec>   # diagnosis: no line layer (or DIAG=blocks)
DIAG=collapsed MEASURE=1 MEASURE_BUILD=production npx playwright test <spec> # every frame shown collapsed (slice 2c)
DIAG=nonotes,nolabelmarks MEASURE=1 MEASURE_BUILD=production npx playwright test <spec> # no notes, no label marks (slice 3a)
```

- **Every spec watches the pages' policy** (slice 69, AD-54): `test` comes from `e2e/base.ts` (through a fixture or directly;
  `tests/e2e-base-guard.test.ts` refuses `@playwright/test`'s), which fails a test when a page or window it opens breaks the
  Content Security Policy. Never allow a violation quietly: fix the page, or bring it to Łukasz. `takeViolations` is for a
  test that provokes one on purpose. A figure or file the page made (`blob:`) is read with `blobText`, never with `fetch`. A
  page that needs another host is a decision (`src/domain/csp.ts`).
- e2e tests import `test`/`expect` from `e2e/slice-XX/fixtures.ts` (fresh seed per test); shared steps are in
  `helpers.ts`. **A fixture that reseeds extends `e2e/settle.ts`** (fix/write-after-reseed), never `@playwright/test`
  directly: after each test it waits until no save is on its way (`window.__imSavesOnTheWay`, open POSTs), so a late
  write never lands in the next test's data. A page that does not answer is asked for the wait's time left only, then
  skipped with a warning and the annotation "page not answering: save check skipped after {n} s"; the fixture records
  the pages' crashes, page errors and console errors (`page-events`, attached to a failed test) and, in the pause trap
  (`e2e/pause-trap.ts`: InfoCatalog's folders `slice-39` to `slice-45`, the help's `slice-48` and the self-check by default, every test with
  `E2E_PAUSE_TRAP=all`, none under `MEASURE=1`), with the Debugger enabled on each page from its start, pauses a skipped
  page for its stack (`page-stack`) or annotates "no pause: script not running" (fix/e2e-s41-05-popup,
  fix/e2e-freeze-stack; `docs/known-limitations.md`, "Rare page freeze in CI"). One file per acceptance criterion, named after its id (`S0-04.spec.ts`, `S1A-07.spec.ts`). Slice 1a's
  helpers read the model from the e2e data file (`loadModel`) and open a canvas at a given view (`openCanvas`).
  Slice 1b's add a real-mouse drag (`dragTo`), the toolbox (`toolboxAt`), an empty spot (`emptySpot`) and test data
  made through the domain (`asLukasz`, `asUser`); its measurement steps are in `e2e/slice-01b/measure.ts`. Slice 2a's add
  a real-mouse lasso (`lasso`), canvas points on the screen (`screenPoint`), the canvas tab menu (`openCanvasMenu`) and
  `expectDrawnAt` (right after a write or an undo the page may still lag the data: wait before clicking by position). Slice
  2b's add frames as test data made through the domain (`makeFrame`, `place` for a card), frames on the page and in the
  data (`frameEl`, `loadFrames`, `item`), a point on a frame's name or an empty spot inside it (`namePoint`, `emptyIn`),
  `toolboxLabels` (a frame's toolbox items have their own test ids) and the view `FRAMED` (room above a frame's name at
  the top). Slice 2c's add rectangles around the seed's cards (`AROUND`; the e2e data file between tests is not the
  seed, so read positions from the seed), collapsing as test data (`collapse`, `collapsedFrame`), blocks and bundles on
  the page (`blockEl`, `blockHeadPoint`, `bundles`, `bundleWithCount`, `relBundle`, `mappingLines`), a mapping by its
  column and attribute (`mappingId`) and `removeCard`. Slice 3a's add the demo working layer from the data file
  (`loadLabels`, `loadLinks`, `loadPins`, `loadNotes`, `noteWithText`, `rawDb` with deleted rows), the demo notes' texts
  (`DEMO_NOTES`), the Labels field (`labelsField`, `typeLabel`, `chipNames`), a note on the page (`noteEl`, `notePoint`),
  `removeLabel` as test data and `undo`. Slice 3b's write test data as the server does (`liveWrite`: the command, then
  the live step that labels placed cards and syncs live canvases; plain `asUser` skips it), make a label's live canvas
  (`openLiveFor`, `liveUrl`), put a label on an item (`labelItem`), switch the working context on in the browser
  (`contextOn`, its cookie), and read back live cards (`liveCards`), a label's items (`linkedTo`), the newest change
  group (`lastGroup`) and the commit counters (`canvasCommits`, `miniatureCommits`). Slice 4a's read the requirements
  (`loadRequirements`, `loadRequirementLinks`, `requirementByKey`, `tracesOf`), write test data as any person through the
  domain (`asPerson`), switch four-eyes (`setFourEyes`), open the Requirements tab and a requirement's panel
  (`openRequirementsTab`, `requirementRow`, `openRequirement`), wait for the panel to show a requirement's stored version
  before the next edit (`expectPanelVersion`, the panel's `data-version`), read an element panel's Requirements section
  (`sectionRows`) and open an entity from the Model tab (`openEntityFromTree`). Slice 4p's read the canvas's, the
  miniature's and the fading layer's commit counters (`counters`). Slice 4b-2's find requirement cards on the page and in
  the data (`reqCard`, `reqNode`, `reqCardData`), place them and link requirements as test data (`placeReqCards`,
  `linkReq`), and read trace lines (`tracesOfCard`, `traceEnds`); its measuring steps on “Performance test –
  requirements” are in `e2e/slice-04b2/measure.ts` (S4B2-10 keeps its own, as it runs in the `slice-04b1` worktree too).
  Slice 5a's switch the side panels (`togglePanel`, `toggle`, `panel`, `expectShown`, `expectHidden`), drag and read
  the grips (`dragGrip`, `grip`, `guide`, `guideX`, `panelWidth`), read the canvas's width and a card's place on the
  screen (`expectCanvasWidth`, `cardAt`, `expectCardAt`), the layout cookie (`panelsCookie`) and the view's transform
  (`viewportTransform`). Slice 6a's read the view-state bar (`viewBar`, `chip`, `chipOff`, `chipTexts`, `expectChips`,
  `breadcrumbsRow`) and set a card's row filter or collapse as test data (`setCard`). Slice 6b's walk the history
  (`backButton`, `forwardButton`, `altArrow`, `buttonsEnabled`, `expectAt`, `WS_HOME`, `projectPath`) and read the
  selection from the details panel, hidden or not (`selected`, `expectSelected`, `clickCard`; a system panel reads
  `system:<name>` since slice 7a). Slice 7a's open the wizard (`openWizard`), pick its target (`target`), hand a file to
  a drop zone (`giveFile`), go to the review (`reviewFile`), import (`importNow`), read the filters and rows
  (`filterCount`, `reviewRow`), the test files (`sample`, from `src/domain/import/samples/`; `crmPartial`) and the
  imports (`imports`, `systemNamed`). Slice 7c's open a column's or a table's panel (`openColumn`, `openTable`), press
  and read the classification toggles (`toggle`, `groups`, `expectPressed`), open the list dialog and read a row
  (`openList`, `listRow`), read and write classifications as test data (`classesOf`, `classification`, `classify`,
  `renameBuiltin`, `removeBuiltin`, `columnId`, `tableId`), switch Data Vault 2.0 mode (`setDataVault`) and write a
  file in the standard (`fileOf`). Slice 8's sign in through the start page with an organization's password
  (`signInWithPassword`; the demo password is `DEMO_PASSWORD`, `demo-pass`), write an organization, a person or a role
  as test data through the domain (`createOrganization`, `addPerson`, `changeRoleAs`) and open the People tab
  (`openPeople`, `personRow`); the earlier slices' helpers keep signing in through the test users' list (`signInAs`),
  which unlocks every organization. Slice 9's helpers do the following:
  - record every toast a page shows (`recordToasts`, then `toasts`);
  - read a row's change groups (`groupsOf`);
  - open and read the project home (`projectHome`, `loadProject`, `C360`);
  - wait for hydration (`hydrated`), which matters because typing before it can lose a field's selection. Call it after
    `goto` or `reload` and before typing.

  Slice 10a's helpers do the following:
  - open a line's menu and pick an item (`mappingLine`, `relationshipLine`, `lineMenu`, `toolboxItem`, `menuOn`);
  - read the canvas commits once they settle (`settledCommits`);
  - make a self-relationship as test data (`selfRelationship`) and read an entity's relationships (`relationshipsOf`);
  - click a line or a loop at its middle (`clickLine`) in the view with room for Customer's loops (`LOOP_VIEW`).

  Slice 10b's helpers do the following:
  - find source lines on the page (`sourceLines`, `sourceLine`, `sourceRelationshipId`; `FK_ORDER` is the seeded key on
    "Customer & orders") and read a line's ends, arrow and cards on the screen (`sourceShape`);
  - find a point of a source line that is not under a card, to hover or click it (`freePointOn`);
  - import keys into ERP as test data (`keysFile` with named keys, `employeesFile` for keys to itself, `importKeys`) and
    set a card's width (`setWidth`).

  Slice 10c's helpers do the following:
  - read an attribute by its entity and name (`attributeOf`), an entity's attributes in order (`attributesOf`) and a
    stored row, deleted or not (`rawAttribute`);
  - write copies as test data through the domain: a paste (`pasteAs`), a length the copies follow (`setLengthAs`) and a
    delete (`deleteAs`);
  - press “Copy” on a row (`copyRow`, its toast `COPY_TOAST`) and “Paste attribute” on a card's header (`pasteOn`,
    `headOf`), and read what the attribute panel shows (`attributeShown`, `expectAttributeShown`);
  - hold back a server action's answer (`holdAnswer`): a Playwright route on the test's page passes the request to the
    server at once and gives the browser its answer later, so a second save starts before the first one's answer
    arrives (S10C-09). It lives in the test only: the app has no switch for it in any build.

  Slice 11's helpers do the following:
  - write aliases and names as test data through the domain: an entity's or an attribute's alias (`setEntityAlias`,
    `setAttributeAlias`), a canvas's mode (`setNamesAs`) and a card's exception (`setException`); read them back
    (`canvasRow`, `exceptionsOf`);
  - find a card by its canvas item, since its header may show an alias (`cardOf`, `headerOf`, `rowTextOf`, `idsOf`);
  - read the check boxes (`entityBox`, `attributeBox`, `expectBox` with the DOM's `checked` and `indeterminate`), pick a
    card menu's segment (`pickSegment`) and read the tints (`tintOf`);
  - views: `HALF` (50 %, every card's rows drawn) and `FULL` (100 %).

  Slice 11's specs run in a 1,536 × 864 window (`e2e/slice-11/fixtures.ts`). Since slice 38 the check boxes are in
  “Names ▾” (in “More” below 635 px of the toolbar's room): `clickBox` opens it first; their states are read shut. Its measuring steps (`e2e/slice-11/measure.ts`) alias every entity and attribute of “Performance test” in the
  e2e data file (`aliasEverything`, prefix `PL `).

  Slice 12a's helpers do the following:
  - press the top bar's Undo and Redo (`undoButton`, `redoButton`) and the keys outside a field (`key`);
  - move a card up by its header and read its stored y (`moveCardUp`, `yOf`);
  - name Order management's home and canvases (`OM_HOME`, `OM`, `OWN` only its own, `SHARED` with Customer 360) and
    give its own canvas a frame, a note, a requirement card and CR-23's pin as test data (`furnishOrderManagement`);
  - read every row on a canvas, deleted or not (`rowsOn`), and the delete section (`deleteSection`, `deleteButton`,
    `deleteText`).

  Go between a project's pages by the app's links (`tab-home`, tiles) when a test then uses Back: after a typed address
  Back restores a whole earlier document from the browser's back-forward cache, which no page code sees
  (`docs/known-limitations.md`). Toasts of a tab in the background are read with `recordToasts`.

  Slice 12b's helpers do the following:
  - read a tile's thumbnail from the file its `<use>` refers to (`tileOf`, `thumbnailHref`, `thumbnailOf`,
    `parseThumbnail`: kinds, colours, rectangles, lines, the cache header);
  - compare it with the data without the domain's rules: the scale and offset from the outer edges, every expected
    shape at its place and width (`expectDrawn`, `expectedOf`, `canvasData`, `mappedPairs`, `conceptColorOf`; `CO`,
    `OL`);
  - write test data through the domain: deletes (`deleteEntityAs`, `deleteRequirementAs`, `deleteFrameAs`,
    `deleteNoteAs`) and a free or pinned note (`addNote`).

  "Performance test – 20 canvases" (`scripts/lib/many-canvases.ts`, `addManyCanvases`) is written only into the e2e
  data file or the bench's copy, never into the seed or `.data/dev-db.json`.

  Slice 13's helpers do the following:
  - hold a server action's answer until the test releases it (`holdUntil`: `held`, `release`, `given`; slice 10c's
    `holdAnswer` with a release instead of a fixed time) and read a field's caret (`caretOf`, `expectCaretAtEnd`);
  - write as another session through the domain, so the page does not know: `changeEntityAsAnna`,
    `changeTableNoteAsAnna`, `changeRequirementAsAnna`, `changeProjectAsAnna`, `changeSettingsElsewhere` (as Łukasz,
    since Anna is no admin); read an entity by name (`entityNamed`);
  - read a field's mark (`conflictLine`, `otherValue`, `notSaved`) and press its buttons (`useThis`, `keepMine`).

  Slice 14a's helpers do the following:
  - write as another session through the domain: a frame (`changeFrameAsAnna`: name, colour, kind and concept), a
    card collapsed or expanded (`toggleCardAsAnna`), a note's text, colour or status (`changeNoteAsAnna`), a note's
    delete (`deleteNoteAsAnna`); read a frame's or a note's stored row (`frameRow`, `noteRow`);
  - open a frame's panel from its name (`openFrame`);
  - find a note on the canvas by its id, since its text may be a draft (`noteBox`, `noteMark` for its "Not saved",
    `noteEditor`, `notePanelText`), select it by its header (`selectNote`), edit it with a double-click (`editNote`) and
    write it with Ctrl+Enter (`writeNote`); open the demo canvas with a note in view (`openWithNote`, for the pinned
    note, which lies below `WHOLE_CO`'s view).

  A refusal's fresh page brings the newest versions of every note: to get one refusal per note, Anna changes each note
  just before the page writes it (`S14A-13-layers.spec.ts`). The toast is a drawing layer of its own while visible:
  read LayerTree once `[data-testid="toast"][data-visible="true"]` is gone.

  Slice 14b's helpers do the following:
  - read a canvas's stored row (`canvasStored`); start and write a rename in a tab (`startRename`, `renameInTab`) and
    find the tab being renamed (`renamingTab`);
  - change a canvas as another session through the domain: its name (`renameCanvasElsewhere`) and its look
    (`changeCanvasLookElsewhere`), as Anna;
  - close the page as a closed tab does (`page.close({ runBeforeUnload: true })`) and expect the browser's warning
    (`leaveAsks`, the dialog dismissed so the test goes on) or none (`leaveAsksNothing`, the page closes);
  - wait until the page has a save's answer (`answerOf`: the response read to its end and the card showing the new
    name). The e2e data file is written before the answer reaches the page: a stored row alone does not mean the save
    is no longer on its way (the page still asks before it is left).

  Playwright dismisses a dialog it has no handler for: a spec that reloads or leaves a page with unsaved text (a refused
  draft, a kept draft of a closed panel, a save on its way) handles the `beforeunload` dialog (`S13-14`).

  Slice 15a's fixtures add the Sales star (`addModuleDemoData`: InfoMate's licence, InfoCube on in "Retail Co – DWH",
  the canvas "Sales star" with five facts and dimensions); `test.use({ star: false })` starts from the plain seed every
  earlier spec uses. Its helpers do the following:
  - read InfoCube's rows and the model through the composed store (`cubeStore`, `cubeEntities`, `liveEntityNamed`,
    `workspaceRow`), and the star's ids and view (`STAR`, `starUrl`, `STAR_VIEW`, `entityIdOf`);
  - read the settings' box (`settingsUrl`, `infocubeBox`, `infocubeCheck`) and a card's role (`roleOf`);
  - run a domain command as a person without the page (`refusalAs`, `switchRefusal`), grant the licence as test data
    (`grantLicence`) and delete an entity through its impact dialog (`deleteFromModel`).

  Slice 17's helpers do the following:
  - pick a concept in the concept picker (`pickConcept`, in slice 1b's helpers, for every spec that creates an entity
    outside a concept frame) and read it (`conceptPicker`, `expectConceptPicker`: shown, titled, nothing selected, the
    filter focused);
  - link requirements from an element panel's picker (`linkFromPanel`, with `all` for "Link all attributes…") and
    create one from its footer (`newRequirementFromPanel`; both in slice 4a's helpers, which the earlier specs use);
  - drag with the real mouse from an element by an offset or onto another (`dragBy`, `dragOnto`, which may hold the
    button to read the drag's line and mark), read an entity's attribute order (`attributeOrder`) and a frame's row
    (`frameRow`).
  The seed has REQ-104's card on "Customer & orders" already; a right click inside a frame opens the frame's menu, so a
  create inside a concept frame uses the Entity tool.

  Slice 18's fixtures reseed with the star and its derivations (`addDemoData`). Its helpers do the following:
  - read calculations from the e2e data file (`liveModel`, `attributeNamed`, `inputsOf`) and write them as test data
    through the domain (`addAttributeAs`, `calculateAs`, `deleteMappingAs`);
  - use the section and its picker (`calcSection`, `calcPicker`, `pickItem`, `pickInputs`), wait for the panel's stored
    version (`expectAttributePanelAt`), and read a card's count and the Overview's line (`cardCount`, `overviewLine`).

  Slice 19's fixtures reseed with `addTypesDemoData` (the star, slice 18's derivations and slice 19's types,
  `addInfoCubeTypesDemoData`; slice 15's and 18's fixtures do not). Its
  helpers do the following:
  - read InfoCube's rows (`cubeRow`, `typeEntity`, `GROUPS`) and run a domain command through the composed store
    (`asCube`; slice 1b's `asUser` writes InfoMapper's tables only);
  - write the file's rows back in slice 18's shape (`writeOlderCubeRows`);
  - find the panels' new fields (`factTypeSeg`, `factlessFlag`, `baseSelect`, `kindSeg`, `historySeg`, `periodField`,
    `segment`, `cubeItem`).
  A create's rows are in the data file before its answer reaches the page: wait for what the answer does on the page (the
  new name focused) before the next step (S17-01, slice 19).

  Slice 20's fixtures reseed with `addFullDemoData`: slice 19's demo and slice 20's checks demo (`addChecksDemoData`,
  `src/data/local/seed-checks.ts`: the demo model's keys as copies, Customer.last_order_id, Product.country_code and
  Product_Name, Sales Order.total_amount calculated, Customer Address.country_code no foreign key), which the seed, the
  reset and `npm run demo` also run; no earlier fixture does, and the plain e2e seed has no check line. Its helpers do the
  following:
  - name the demo's objects (`demoAttr`, `demoEntity`, `demoRel`, `OM_HOME`, `C360_HOME`);
  - read the home's section (`checksSection`, `checkGroup`, `checkLines`, `groupCounts`);
  - read a card's marks (`headLine`, `rowType`, `markOf`, `expectMark`, `markTitleOf`: a mark's title is set on hover);
  - read the status bar's count, the details panel's group and the panels' box (`statusChecks`, `canvasChecks`,
    `canvasCheckItems`, `checksBox`, `boxItems`).
  React's development mode runs effects twice: a request handled in an effect is marked handled where it is acted on
  (in its animation frame), or the second run finds it done (the status bar's jump, slice 20).

  Slice 22's fixtures reseed with `addFullDemoData`, as slice 20's. Its helpers do the following:
  - find the section's parts (`unknownFlag`, `unknownSentence`, `unknownItems`, `unknownInput`, `unknownBad` by
    "{star key}.{attribute}") and type a value (`typeValue`);
  - read the stored values (`storedValue`, `rawValues` with deleted rows, `unknownOnOf`) and write them as test data
    through the domain (`setValueAs`, `setUnknownAs`);
  - write the e2e file as slice 21 left it (`writeBeforeSlice22`) and with InfoCube off beside its facts and dimensions
    (`writeInfoCubeOff`, which the app never does: C-7).
  Call `recordToasts` before the page is opened: it is an init script (S22-02).

  Slice 23's fixtures are slice 0's (the plain seed). Its helpers do the following:
  - open the workspace home's Metadata conventions tab (`openConventions`, `conventionsUrl`, `settingsTabUrl`) and find
    a row by code or name (`rowOf`, `rowNamed`), its fields (`nameInput`, `definitionInput`) and add an own one
    (`addOwn`); type and leave a field (`typeAndLeave`);
  - read the e2e data file's classifications and workspaces (`stored`, `workspaceNamed`, `builtinOfWorkspace`).
  Slice 7c's `openList` opens the tab through "Edit the list…" and `backToColumn` returns to a column's panel; the tab
  is a page of its own, so a removal's form is in its own dialog on the page.

  Slice 24's fixtures are slice 0's (S24-07 uses slice 15a's, the star). Its helpers do the following:
  - find the Entity stereotypes box and a row by code (`box`, `stRow`, `stName`, `stDefinition`, `stCodes`), add one
    through the Add row (`addStereotype`) and read an entity card's label (`cardStereotype`);
  - read the e2e data file's stereotypes and entities (`storedStereotypes`, `storedStereotype`, `storedEntity`,
    `expectStoredName`) and set an entity's stereotype as Łukasz through the domain (`setStereotypeAs`).
  A row the Add row writes is in the data file before the page shows it: wait for the page's list (S24-04).

  Slice 25's fixtures reseed with an option `seed`: "docs" (the default: the plain seed and `addDocumentsDemoData`, InfoMate's
  InfoDocumenter licence, the switch on in "Retail Co – DWH", three documents, no star), "plain" (slice 0's seed) or "full"
  (`addSeedDemoData`, the star and the documents). Its helpers do the following:
  - open the tab, the form and the document page (`docsUrl`, `formUrl`, `viewUrl`, `settingsUrl`) and a tab's row
    (`docRow`); sign in by any name, an added person too (`signInByName`);
  - read the e2e data file's documents and their change events (`storedDocuments`, `storedDocument`, `documentEvents`);
  - write test data through the domain: a document from a preset, a save, a share (`createDocumentAs`, `updateDocumentAs`,
    `shareDocumentAs`), the licence (`grantDocLicence`), a workspace's switch or language (`setWorkspace`), an InfoMate
    reader (`addReader`, `READER`) and a person gone (`removeMember`);
  - wait until Paged.js has laid out the pages (`laidOut`, the page count) and read them (`pagesOf`, `sectionText`, and
    `marginContent`: a margin box's computed `content`, which Paged.js draws in `::after`).
  Paged.js lays out a copy of the hidden source in `document-host`; read the laid-out pages there, not the source.

  Slice 26's fixtures are slice 25's (`seed` "docs", "plain" or "full"). Its helpers do the following:
  - open the editor and wait for its first pages (`openEditor`); find a section's row (`sectionRow`, `rowOfType`); read
    the preview (`preview`, `layouts`, `builds`, `shown`, `expectLayouts`);
  - set Auto's threshold before the page loads (`setThreshold`, the test hook `window.__imDocLayoutMs`); probe what the
    preview shows while a layout runs (`probeWhileLaying`, `whileLaying`) and when the tree is built (`probeBuilds`,
    `buildTimes`);
  - write test data: a document's sections (`setSections`), only some on (slice 25's `keepOnly`), slice 25's
    unnumbered look (`unnumbered`), any change of the e2e file (`changeDb`); read a section by type (`sectionOf`) and
    several sections' laid-out text (`sectionsText`; `sectionText` ignores a heading's number).
  The editor shows the quick sheet in Auto after a slow layout: a spec that needs real pages after each change selects
  "Exact pages" (S26-07).

  Slice 27's fixtures are slice 26's (`seed` "docs", "plain" or "full"; S27-05 uses "full", the star). Its helpers do the
  following:
  - name the demo's canvases (`canvasId`) and put a frame around a canvas's first entity card (`frameAroundFirstEntity`);
    write a document whose one section is a Figure section with these figures (`figuresOnly`, `newFigure`);
  - read the figures in the pages and on the quick sheet (`pageFigures`, `quickFigures`), each image's source, region,
    size and caption (`figureImages`) and the SVG an image shows (`svgOf`); the figure editor's entries
    (`figureEntries`, `expectStoredFigures`).
  A figure's image is a blob of the page: read its SVG in the page (`svgOf`), never from a file. The page outline's
  layer has no size of its own: wait for it `attached`, not visible (S27-09).

  Slice 28's fixtures are slice 27's (`seed` "docs", "plain" or "full"; S28-06 and S28-07 use "full"). Its helpers do
  the following:
  - open a demo document's editor by name (`openDocument`, the S2T document by default) and a fold of the Document panel
    (`openFold`, in slice 25's helpers: Cover and Header and footer start shut in a fresh browser, so every spec that
    types there opens its fold first);
  - read the side panels (`sectionsToggle`, `optionsToggle`, `widthOf`, `inertOf`, `expectPanel`: shown with its width
    and handle, or 0 wide, inert, no handle), the preview's scale (`zoomOf`) and the cookie (`panelsCookie`).
  A cookie a spec adds needs the path `/` (`url: origin + "/"`), or the page's own cookie wins.

  Slice 32's fixtures are slice 28's (`seed` "docs", "plain" or "full"; the theme writes nothing). Its helpers do the
  following:
  - open the person's menu and choose a theme (`openUserMenu`, `chooseTheme`, `themeItem`, `expectChecked` with
    `aria-checked`), read `<html>`'s attribute, the tokens, `color-scheme` and the body's background (`themeAttr`,
    `tokenOf`, `expectTokens`, `colorSchemeOf`, `bodyBg`) and the cookie (`themeCookie`);
  - read what the server's HTML and CSS alone paint, in a context with JavaScript off and the test's cookies
    (`withoutScript`), and the e2e data file's counts (`dataFootprint`: a choice writes nothing).
  **The theme in tests:** without the cookie a page is at System and Playwright emulates a light system, so every earlier
  spec sees the page as before; each test's fresh context starts without the cookie. `emulateMedia({ colorScheme })` sets
  System's side only: under Light or Dark it changes nothing. The smoke set has `e2e/slice-29/S32-smoke-theme.spec.ts`
  (it writes nothing, so it runs against any target).

  Slice 33's fixtures are slice 8's (the plain seed). Slice 8's helpers invite and accept through the domain
  (`inviteAs`, `acceptAs`, `linkToken`; `addPerson` is the two, so the specs that use it stay), drive the box and the
  dialog (`inviteInBox`, `closeLinkDialog`) and join by a link locally (`joinByLink`). Slice 33's add a pending row
  (`pendingRow`), the one refused page (`expectGone`), an altered link (`altered`) and the e2e file's invitations and
  changes (`storedInvitations`, `stored`, `changeDb`). Its Postgres specs are `e2e/slice-29/S33-smoke-people.spec.ts`
  and `S33-smoke-screens.spec.ts`: they write Auth accounts, so they run only against a database on this machine (F13);
  each run invites made-up addresses of its own and changes no demo account's password. CI keeps the online screenshots as
  the artifact `smoke-screens`.

  Slice 34's fixtures are slice 28's (`seed` "docs", "plain" or "full"; S34-03 uses "full", the star). Its helpers open
  the dialog and read its text (`markdownButton`, `markdownDialog`, `openMarkdown`, `markdownText`), the Markdown's and
  the PDF's section headings (`sectionHeadings`, `pdfHeadings`, from the preview's source) and the Mermaid blocks, parsed
  in the test's Node process on the three versions (`mermaidBlocks`, `parsedOnEvery`). Windows' clipboard answers CRLF:
  compare a copied text with its line ends as LF. The size's unit in a spec is written in pieces (`${"K"}${"B"}`), as
  the own-model guard writes it.

  Slice 35's fixtures are slice 25's in a 1,440 × 900 window (`seed` "docs", "plain" or "full"; S35-01, S35-02 and S35-04
  use "full", with the demo's "Stage 1 sign-off", `DEMO_BASELINE`). Its helpers open the tab and its rows (`openBaselines`,
  `rows`, `rowNamed`, `tabLabel`), take one in the box (`createInBox`), find the dialogs (`renameDialog`, `deleteDialog`,
  `compareDialog`, `openCompare`, `compareRows`: "Kind | Item | What changed"), read the e2e file's baselines and their
  change events (`storedBaselines`, `storedBaseline`, `baselineEvents`), run a command as a person through the composed
  store (`asPersonHere`) and write a time as the browser shows it (`minute`). A baseline's content is the file
  `baselineFolder(E2E_DB)/<id>.json`; a spec may rewrite it to make a long comparison (S35-04). The test helpers' undo
  (`revertChangeGroup` with the store) skips `runCommand`'s live-canvas step: a redo the app's own controls do is S35-03's
  second case.

  Slice 36's fixtures are slice 35's (`seed` "full" in most specs, "docs" for a workspace without a baseline). Its helpers
  choose "Exact pages" once the page has hydrated (`exactPages`: a choice made before it is lost and the preview shows
  the quick sheet), make test data through the domain (`takeBaseline`, `deleteBaselineAs`, `documentFromBaseline`), change
  the e2e file (`changeDb`, `changeDocument`, `liveEntity` of the demo workspace), make a changes section entry
  (`changesSection`), read Model state (`modelState`, `chosenText`, `optionTexts`) and a changes section's rows on the
  laid-out pages (`changesRows`: "Kind | Item | What changed"). A row's last row of a long list may sit near the top of an
  A4 page taller than the window: scroll to the row, not to the preview's end (S36-02).

  Slice 15b's fixtures are 15a's (the star). Its helpers do the following:
  - read the star's ids and InfoCube's rows (`relId`, `attrId`, `liveKeys`, `liveMeasures`, `cubeRowOf`, `model`,
    `keyOf`) and add a third Dim Date – Fact Sales relationship as test data (`thirdDateRelationship`);
  - open the star and a panel (`openStar`, `openEntity`, `openAttribute`, `openRelationshipFromFact`) and read the
    sections (`factSection`, `hints`, `hintsOk`, `dimensionRows`, `dimensionRow`, `usedByRows`, `measureRows`);
  - read a line's pill and where it starts (`pillOf`, `pillCentre`, `pathStart`).
  A field located by its label matches the whole label: a role's label ("Role at the right end") contains the end's
  ("At the right end", S10A-10).

  Slice 39's fixtures reseed the plain seed (`seed` "plain"), or with InfoDocumenter's demo (`seed` "docs", for the
  drawer's documents); no seed grants `infocatalog` (C5), so a test grants it as test data (`grantCatalogLicence`). Its
  helpers do the following:
  - sign in to the landing zone or a workspace (`signInTo`, `signInWithOrganization`), read the landing zone, "All apps"
    and the not-found page (`landing`, `allApps`, `notFoundPage`), the switch's box (`catalogBox`, `catalogCheck`,
    `storedWorkspace`, `catalogEvents`);
  - make S39-02's cases through the domain (`makeMember`, `workspaceWithoutAnna`, `addEntity`, `showInCatalog`,
    `renameEntity`, `addPerformanceTest`, `inWorkspace`, `itemsOf`);
  - search (`catalogUrl`, `searchField`, `searchFor`, `resultRows`, `resultNames`, `kindTab`, `scopeSelect`) and use the
    drawer (`drawer`, `drawerIn`: until its right edge is the window's, `drawerName`, `drawerLink`, `factOf`, `itemRef`,
    `rowNamed`, `openRow`, `expectDrawerAt`, `demoId`).
  The page's `<main>` says which answer it shows (`data-query`, `data-kind`, `data-scope`, `data-item`): the address
  changes before the answer arrives, so a spec waits for the answer, not the address.

  Slice 40's fixtures reseed the full demo (`seed` "full" by default: the star and the documents, `addSeedDemoData`), so
  REQ-210's chain and Impact's documents are there; a test grants `infocatalog` as test data (slice 39's
  `grantCatalogLicence`). Its helpers open an item (`openItem`), read Lineage and Impact (`lineage`, `impact`,
  `layerOf`, `nodes`, `countOf`), tick a facet's value (`tick`, `expectFilters`, `filtersText`, `tabCount`), add and read
  conditions (`addCondition`, `conditionChips`, `conditionDialog`, `expectConditions`, `queryText`) and make a reader
  without a role (`annaWithoutRole`). `<main>`'s `data-filters` (joined by `|`) and `data-conditions` (by `;`) say which
  answer the page shows.

  Slice 41's fixtures are slice 40's (`seed` "full" by default). Its helpers open the tab and the table (`viewTab`,
  `openTable`, `expectTable` with `tableKey`: `<main>`'s `data-tab` and `data-table`, never the address, which changes
  before the answer), read its settings and rows (`startSelect`, `pickButton`, `columnCheck`, `showCheck`, `rowFilter`,
  `summary`, `rowCount`, `tableRows`, `cellsOf`, `cellTexts`, `headers`, `sortButton`, `emptyBox`) and check the page's
  width (`expectPageNotWider`). A table's row holding the drawer's item has `data-current`; a cell its item's `data-ref`
  (repeated cells too). S41-02 tells the table's own server action from the item's by the `next-action` header of a
  table change. S41-05 drives the details window as a second page of the same context (`page.waitForEvent("popup")`)
  and a blocked one by stubbing `window.open` in an init script; it waits until the window has hydrated
  (`windowHydrated`: React's props on its pin button) before a click in it, since a click on a server-rendered button
  before hydration is lost (step 8's flake). Downloads are read from Playwright's `download` event.

  Slice 42's fixtures reseed with `seed` "full" by default: `addAllDemoData` (slice 40's demo and InfoCatalog's four demo
  entries: Customer, Customer.email, the table customers and the system CRM, written by Anna), which `npm run seed`,
  `reset-dev-data` and `demo` also write; `pg:seed` and every earlier fixture do not. A test grants `infocatalog` as test
  data. Its helpers find a system and its tables (`systemId`, `tablesOf`), read the box (`catalogSection`, `editButton`,
  `boxDescription`, `boxBy`, `boxTags`, `boxExamples`), drive the dialog (`openEntryDialog`, which waits for the button's
  hydration, `hydratedButton`, and for the organization's tags, `data-loaded`; `descriptionField`, `tagsField`,
  `exampleRows`, `fillExample`, `orgTag`, `dialogError`, `saveButton`, `saveEntry`) and read and write the e2e file
  (`storedEntries`, `liveEntryOn`, `setPersonalData`, `classificationOf`, `starRows`). A result's path is
  `text-result-path` and its tags `text-result-tags`, both in the cell `cell-result-details`.

  Slice 43's fixtures reseed with `seed` "plain" by default (slice 0's seed: no concept has a definition) or "full"
  (`addLatestDemoData`: slice 42's demo and Customer's definition, which the demo baseline does not hold). Its helpers
  find a concept's group, head and ⋯ menu (`conceptGroup`, `conceptHead`, `conceptMenuButton`, `openConceptMenu`, which
  answers the items' texts), open the definition dialog (`openDefinition`, `rteDialog`, `rteEditor`, `rteSave`), read a
  stored concept (`storedConcept`) and add a concept with a definition to the archived "Bank X – Risk DWH"
  (`bankConcept`, `bankCanvasUrl`). The e2e file is written before a save's answer reaches the page: a spec waits for the
  tooltip's attribute, not the stored row (S43-02). S43-03 uses slices 25 to 36's document helpers.

  Slice 44's fixtures reseed with `seed` "full" by default (`addNewestDemoData`: slice 43's demo and slice 44's
  owners, stewards and catalog editor: CRM's owner Piotr Wiśniewski and steward Anna Nowak, Sales Order's owner
  Finance team, order_header's steward Ewa Zielińska, Customer.email's owner Łukasz, Piotr a catalog editor of
  InfoMate) or "plain"; a test grants `infocatalog` as test data. Its helpers read the drawer's Responsibility
  (`respSection`, `role`, `roleName`, `roleFrom`, `roleSource`, `respButton`, `shown`), open the dialog at the people
  (`openPeopleDialog`, which waits for the names' `<datalist>`, `data-loaded`; `ownerField`, `stewardField`,
  `peopleHint`, `suggestions`) and write test data into the e2e file (`makeEditor`, `archive`, `mappingOf`,
  `crmParts`). A `<datalist>` is never visible: wait for it attached. The organization settings dialog is
  `dialog-organization-settings` (its check boxes `check-catalog-editor` by `data-user`), InfoCatalog's list
  `dialog-catalog-editors`.

  Slice 45's fixtures are slice 44's (`seed` "full" by default: `addNewestDemoData`); a test grants `infocatalog` as test
  data. Its helpers read the drawer's completeness (`meter`, `compSection`, `checkRows`: "✓ {check}" or "○ {check} · {where
  it is filled}", `sectionOrder`), download an export (`exportButton`, `download`, `exportText`) and compute what the
  domain says of the e2e file's "Retail Co – DWH" (`retailCompleteness`: the bands, the complete items by kind, a tag's
  items, the entries), which the facets' and the condition's counts are compared with. S45-06 is the measuring spec
  `e2e/slice-29/S45-measure.spec.ts` (MEASURE=1, the demo accounts, `dev`'s preview).

  Slice 46's fixtures reseed with `seed` "plain" (the default), "docs" (InfoDocumenter's demo) or "full"
  (`addLatestDemoData`). Its helpers watch what the details panel shows on every frame (`watchPanel`, `panelSeen`), read
  the page's text selection (`selectedText`, `doubleClickOn`), read a server action's revalidation (`revalidationOf`:
  Next.js's `x-action-revalidated`, 0 without a fresh page) and make a column an input of a mapping without settling its
  change, as before slice 46 (`inputWithoutSettling`). Its measuring specs (`S46-05-names`, `S46-08-markdown`) run in the
  measurement build only and keep their results in `.data/measure/s46/` (Playwright empties `test-results/` on every run).

  Slice 47's fixtures reseed with `seed` "full" (the default: `addLatestDemoData`, the star on Order management's "Sales
  star") or "plain". Its helpers name the demo's objects by name (`entityId`, `attributeId`, `tableId`, `columnId`,
  `itemOf`), open a canvas with an arrival (`arrive`, `CO_C360`, `CO_OM`, `STAR`), read the view React Flow holds and
  wait for it to settle (`viewOf`, `settledView`, `expectZoom`), the button and the panel shown (`showButton`,
  `panelShows`, `expectPanel`), the flashes (`rowFlash`, `cardFlash`) and an object's distance from the middle below the
  toolbar (`offCentre`). An arrival is shown by the same function as the button: a spec that needs the button's own
  effect first moves the view (the fit) after the arrival.

  Slice 48's fixtures reseed slice 0's plain seed: the example is no row of the e2e file but the committed seed, served
  beside it. Its helpers name the example's objects (`EXAMPLE`, `exampleCanvasUrl`, `EXAMPLE_OVERVIEW`,
  `cubeMappingInto`), open it from the workspace menu (`openExampleFromMenu`, the window as a popup page), hash the e2e
  file to show that nothing was written (`fileHash`) and send a server action straight (`sendAction`, the example's
  refusals). A licensed tile's sign-in lands on the apps' page: use slice 39's `signInTo` there, not `signInAs`.

  The undo history lives in the server's memory and is empty again after each reseed.
- In development the canvas counts its commits in `window.__imCanvasCommits` (slice 2c): `S2C-12.spec.ts` checks that
  nothing re-renders a canvas with collapsed frames while it is idle or panned and zoomed, `S3A-14-idle.spec.ts` the same
  with notes below 40 % zoom (a note measured while drawn plain once grew on every round), `S3B-15-idle.spec.ts` on a
  live canvas. Keep it when changing `ModelCanvas.tsx`; a render loop once cost a collapsed canvas a third of its frames.
  The Overview's miniature counts its commits in `window.__imMiniatureCommits` (slice 3b): `S3B-13.spec.ts` checks that
  panning and zooming do not redraw it and a note's drag redraws it once, on the drop. Since slice 11 the Overview keys
  its lists on a string of what it draws (each node's rectangle and fill, `drawnKey`), not on React Flow's nodes array:
  a card change that moves or recolours nothing (a names switch) does not redraw it (S11-13: one canvas commit, no
  miniature commit).
- **Test hooks** (slice 4p): the canvas page installs them only where `areTestHooksOn()` (the e2e dev server, which sets
  `INFOMAPPER_TEST_HOOKS=1`, and the measurement build): `window.__imFade({ focus } | { lit, key } | null)` switches
  fading (`focus`: an entity id, or a `FocusTarget` such as `{ t: "requirement", id }`; slice 4b-1 removed `{ lens }`), `window.__imCanvasThrow()` throws inside the canvas's error boundary, `window.__imIndexTiming("page" |
  "synthetic")` times the requirement index. A plain `npm run dev` and a normal production build never have them.
- **Overlay and fading** (slice 4p, AD-24; slice 4b-1): the hover, the row marks, the selection marks and the lasso are
  drawn in `OverlayLayer` (its own compositing layer); the hover and the lasso rectangle are value stores, so they never
  re-render `ModelCanvas`. Fading is `FadeLayer` (F4, slice 4b-1): one veil with holes at the lit cards, blocks,
  pinned notes and requirement cards, as one SVG path in the overlay, and the lit lines and lit trace lines (solid, slice 4b-2) above it; since
  slice 4b-2 (T3) the veil has no layer of its own and paints into the overlay's layer (Focus adds one drawing layer, not
  two); switch it with `requestFade` (`src/canvas/fade.ts`), never through the nodes array. **Focus** (`src/canvas/Focus.tsx`) is the store
  `focusOn`; `FocusDriver` turns it and the selection into the request, so switching Focus never re-renders
  `ModelCanvas`. **Coverage colours** of a selected requirement are `CoverageLayer`, in the overlay: a faint fill (text
  keeps 4.5:1, the overlay lies above it) and a bar in the full colour; below 40 % a dot. `window.__imFadeCommits`
  (development) counts the fading's commits; `S4P-12.spec.ts` and `S4B1-06.spec.ts` check that switching, panning,
  zooming and dragging with fading on, and switching Focus, add no canvas or miniature commit.
- Measure with tracing only in a diagnosis, never in a timed sitting: traced runs are slower and drift (slice 4p's notes
  trial looked like a gain traced and was none untraced). **Except to the screen** (slice 4b-1, step 0's method):
  interactions are measured from a settled screen (1.2 s pause) to the first GPU present after the compositor activates
  their commit, and pans as presented frames, both traced and both sides traced alike; the in-page time and the untraced
  rAF pan stay as the breakdown and the trace's own cost. `TO_SCREEN=1` switches the measuring specs (S1A-14, S1B-10,
  S2A-14's lasso, S4P-fading, S4P-10) to it; the shared code is `e2e/measure/` (`trace.ts`, `switches.ts`) and
  `scripts/lib/to-screen.ts` (anchor, settled check, split, presented frames; `tests/to-screen.test.ts`). Raw traces go
  to `.data/measure/` (git-ignored, never committed).
- **Side panels** (slice 5a; on canvas pages only since slice 38): `src/app/_components/side-panels.tsx`; the layout
  is a cookie per person
  (`im-panels.<userId>`, `src/ui/side-panels-cookie.ts`) the server reads, so the first paint is right. Hiding,
  showing or resizing the left panel moves the view in the same event (`ui.shiftView`); `ModelCanvas` does not
  subscribe to the pane's size (S5A-07 checks zero commits). Never set a CSS variable or a page-wide class on an
  element that contains the canvas: it restyles every card (S5A-08 found 75–140 ms per switch in the dense view); the
  grid gets its columns directly. Actions that lead to details on purpose call `openDetails()`; a selection never does.
  A canvas's remembered view (`infomapper:view:<canvas id>`) carries the canvas's left edge on the screen (`left`,
  slice 6a); on open the one `setViewport` moves `x` by the difference, so a view opens in place beside another left
  panel; a view without `left` opens as stored.
- **View-state bar** (slice 6a, D-39): `src/app/_components/view-state-bar.tsx`, at the end of the breadcrumbs row on
  canvas pages (`AppShell`'s `viewState`). It reads the canvas through stores and the canvas context (`focusOn`,
  `viewCounts` in `src/canvas/view-counts.ts`, which `ModelCanvas` publishes from an effect, `ui.mode`), never re-renders
  `ModelCanvas` (S6A-08), and never reads layout in a commit: the fold into “+{n}” takes its widths from a
  `ResizeObserver` (`src/ui/fit-chips.ts`, 16 px hysteresis). The breadcrumbs row is `contain: strict` (static). The
  filter and collapsed-card chips and the layout part of “Show all” are one undo step each through `resetCanvasView`
  (`src/domain/commands/canvas.ts`). Since slice 38 the canvas's controls and “More” (`src/canvas/MoreTools.tsx`) are in the canvas
  toolbar, by its own room (“The canvas toolbar” under “UI components”); the top bar's steps are classes on its own
  elements (the switchers up to 1,500 and 1,000 px, the working context's label at 1,300 and 1,000 px, the phone at 600
  px). Tailwind's `min-[N]` and `max-[N]` meet at N: the app writes the prototype's “up to N px” as `max-[N+1px]`, and
  a container query's “below N px of room” as `@max-[N]`.
- **Nothing above the canvas reads layout during a commit** (slice 6a, S6A-09-hand): no `offsetWidth`,
  `getBoundingClientRect` or similar in a render or a layout effect of anything that sits above or beside the canvas
  (bars, rows, panels). When the canvas restyles in the same commit (a tool's class), the read forces that restyle (about
  20,000 elements in the dense view) and a layout of the page synchronously. Take sizes from a `ResizeObserver`, which
  reports after the browser's own layout. Later PRDs: say so for every element they add above the canvas.
- **Back and forward** (slice 6b, D-38): the browser's own history is the only one. Pages are the entries Next.js
  makes; a single selection on a canvas is an entry pushed **without a URL** (`history.pushState(null, "")`: no route, no
  request, no render) and its place is kept in `sessionStorage` under the Navigation API's entry key
  (`src/ui/history-places.ts`), **never in `history.state`**, which Next.js rewrites after every router update.
  `src/app/_components/history-nav.tsx` draws Back and Forward (from `canGoBack`/`canGoForward`; hidden without the API),
  handles Alt+←/→ outside text fields, and keeps the tab's one traversal watcher (`currententrychange`, “traverse”): a
  listener on a page does not hear the traversal that leaves it (Next.js draws the next page first). It blurs a focused
  text field **on traversals only** (the `navigate` event, `navigationType` “traverse”): a traversal blurs the field
  itself when it starts and that blur never reaches the save, while a push (a selection) must not take the focus (a new
  element's name is typed straight away). `src/canvas/SelectionHistory.tsx` records and applies places through
  `ui.showPlace` (`ModelCanvas`), which selects as a click does, centres off-screen items at the same zoom and reports a
  place that no longer exists. **A later slice that adds something selectable:** decide whether it is a place (a single
  item usually is; extend `placeOf` if not), whether `showPlace` centres it (it has a place on the canvas) and how it
  checks it still exists, and add its toast to `GONE` in `SelectionHistory.tsx`; its specs walk it back and forward.
- **A few milliseconds: compare phase traces, not medians** (slice 6a, S6A-09): once a UI addition costs a few
  milliseconds, compare phase traces with and without it (script, style with its element count, layout with its dirty
  and total objects, paint, layerize; as `S6A-09-hand.spec.ts` does) rather than unprepared medians to the screen, whose
  run-to-run spread (up to 12 ms in slice 6a) is larger than what is measured.
- Never run `npm run e2e` while your own dev server runs: stop it first.
- **The full run in twenty-eight parts** (chore e2e reliability, P2 B; seven since chore CI e2e; eight since chore e2e eight
  parts; recut by chore recut e2e parts; nine since chore ninth e2e part; ten since chore e2e recut,
  `docs/prd/chore-e2e-recut.md`; eleven since chore e2e parts recut, `docs/prd/chore-e2e-parts-recut.md`; recut after
  slice 39 by chore e2e recut parts, `docs/prd/chore-e2e-recut-parts.md`; recut after slice 40 by chore e2e part 11
  heap, the same doc's "After slice 40"; twelve since chore e2e part 12, `docs/prd/chore-e2e-part-12.md`; recut after
  slice 47 by chore recut e2e parts 47, `docs/prd/chore-e2e-recut-parts-47.md`; thirteen since chore e2e part 9 heap after
  slice 45, `docs/prd/chore-e2e-part-9-heap.md`; sixteen since slice 48's step 3a, parts 5, 7 and 13 cut in two at
  `slice-09`, `slice-15a` and `slice-45` after peaks of 1,717 to 1,879 MB, and seventeen since its step 4b, the last part cut at `slice-47` after it grew to
  1,699 MB with slice 48's own specs, and nineteen since its step 5, parts 7 and 10 cut at `slice-11` and `slice-19` after
  two runs in a row above 1,700 MB, `docs/prd/slice-48-acceptance.md`, and twenty since slice 49's step 4, part 3 cut at
  `slice-04b1` after a peak of 1,882 MB, `docs/prd/slice-49-acceptance.md`, and twenty-one since fix/12px-rest, part 16 cut
  at `slice-35` after 1,820 and 1,705 MB in two runs in a row, and twenty-two since chore/e2e-part-5, part 5 cut at
  `slice-07a` after 1,706 and 1,717 MB, and twenty-three since chore/e2e-part-22, part 22 cut at `slice-48` after 1,742
  and 1,731 MB, and twenty-four since chore/e2e-part-23-heap, part 23 cut at `slice-54` after 1,806 and 1,894 MB, and twenty-five since
  chore/e2e-part-24-heap, part 24 cut at `slice-58` after 1,801 and 1,719 MB, and twenty-seven since chore/e2e-part-25-heap,
  part 25 cut at `slice-63` after 1,753 and 1,752 MB and part 2 at `slice-02c` after 1,778 and 1,869 MB, and twenty-eight since
  chore/e2e-part-27-heap, part 27 cut at `slice-66` after 2,091 MB): `npm run e2e`
  (`scripts/e2e.ts`) runs the folders in twenty-eight parts (`e2e/parts.ts`, `PART_STARTS`: from `slice-02a`, `slice-02c`, `slice-03b`,
  `slice-04b1`, `slice-06a`, `slice-07a`, `slice-07c`, `slice-09`, `slice-10a`, `slice-11`, `slice-12b`, `slice-15a`, `slice-16`, `slice-19`, `slice-22`,
  `slice-25`, `slice-27`, `slice-35`,
  `slice-36`, `slice-41`, `slice-45`, `slice-47`, `slice-48`, `slice-54`, `slice-58`, `slice-63`, `slice-66`;
  `tests/e2e-parts.test.ts`),
  each with its own fresh dev server, one
  after another locally and side by side in CI, and merges their blob reports into one result (`playwright-report/`);
  failure traces and the server's output (`server.log`, `scripts/e2e-server.ts`) are in `test-results/part-<n>/`.
  `npm run e2e -- --list` prints each part's files (`--part <n>`: one part); CI runs exactly these. A server's heap
  grows about 6 MB a test, and on 8 GB RAM a heap of 2 GB or more under paging timed out sign-ins; Next.js restarts the
  server at 80 % of its heap limit (half the RAM: 3,255 MB on the laptop, 6,431 MB on GitHub's 16 GB runner). In chore
  CI e2e's runs each part peaked at about 0.9 to 1.4 GB and took 5 to 11 minutes on the runner. When a part's heap
  (`E2E_MEMORY_LOG=1`; the summary in CI) comes near 2 GB, move the cuts or add a part. **Heap rules** (Łukasz and Claude,
  slice 48): a part whose peak passes 1,900 MB in a full run is cut at once; a part above 1,700 MB in two full runs in a
  row is cut in two where its heap grows most (the folders' growth in its memory log), in folder order. Apply the heap rule to any part without asking (cut a part above 1,700 MB in two full runs in a row, or above 1,900 MB at once), on its own chore/ branch from dev, merged on a clean full run; just report it (Łukasz, 11 December 2026). The local full run refuses to
  start while port 3200 is in use. **Recut rule** (Łukasz, 9 November 2026): a new slice's folder joins the last part;
  when the last part is the longest by more than about a minute on the median of the last three full runs (the tests'
  times in each part's memory log), recut `PART_STARTS` in folder order.
- **Fonts** (P3 B): IBM Plex is hosted in `src/app/fonts/ibm-plex/` (IBM's unmodified WOFF2 files, OFL 1.1, `README.md`
  with their checksums) and loaded through `next/font/local`; no build or start fetches fonts. "Plex" is a Reserved Font
  Name: never subset or change the files; replace them only with other unmodified files from IBM.
- Measure canvas performance only with `MEASURE=1` (headed Chrome, visible window), on the dev server or, with
  `MEASURE_BUILD=production` after `npm run measure:build`, on the measurement-only production build (AD-31: starts only
  with `INFOMAPPER_MEASURE=1`, on 127.0.0.1; a normal production build still refuses the local adapter). Keep the AD-24
  CSS rules, including no `overflow: hidden` on repeated card elements unless the text may not fit
  (`src/canvas/text-fit.ts`). The `DIAG` switches (`?diag=nolines`, `blocks`, `noframes`, `nolabels`, `collapsed`,
  `nonotes`, `nolabelmarks`) work only in that measurement build (`isMeasurementBuild()`, `INFOMAPPER_MEASURE=1`); a dev
  or normal production run ignores them. Every element in the viewport costs paint and layerize time on each pan and
  zoom frame: keep repeated marks to one element (slice 3a's label marks are CSS masks); `S3B-15-elements.spec.ts`
  counts them against the previous tag. It compares the viewport's counts; the page totals it prints include `<head>`.
  **Since slice 8 the page total is one higher than `slice-07b`'s baseline** (5,994 / 20,791 / 2,861 / 6,303): one more
  JavaScript chunk's `<script>` in `<head>` (the top bar's new code), nothing drawn (Łukasz, slice 8 step 5); read a
  later total against that. A sitting is balanced (`--rounds 2`, each side first once) and starts with one
  discarded warm-up run after the builds, before the counted rounds (e.g. `npm run measure:canvas -- --prepare-only`,
  then one `--quick --rounds 1` sitting that is not counted): the first side measured after the builds ran slow in
  slice 3b, and the laptop's state drifted within a sitting in slice 3a (`docs/prd/slice-03b-acceptance.md`).
- e2e servers use their own build folders (`.next-e2e`, `.next-e2e-restart`) via `NEXT_DIST_DIR`, because Next.js
  refuses a second dev server on the same folder. Next.js adds them to `tsconfig.json`'s `include`; keep that.
  They run without Turbopack's dev cache and start empty each run (`scripts/clean-e2e-build.ts`); the global setup
  warms the server up. See `docs/known-limitations.md` (end-to-end tests).
- Next.js 16 notes for agents are in `AGENTS.md` (managed by `next dev`; keep it committed). Read
  `node_modules/next/dist/docs/` before using a Next.js API you have not used here yet (e.g. `proxy.ts`, not middleware).
- shadcn/ui components go to `src/ui/components` (`npx shadcn add <name>`); colours come from the prototype palette in
  `src/app/globals.css` (`bg-im-surface`, `text-im-ink-2`, …).
- **Source import** (slice 7a, D-55): the readers and the engine are pure domain code (`src/domain/import/`:
  `standard.ts`, `ddl.ts`, `plan.ts`, `apply.ts`, `compare.ts`); the wizard (`src/app/_panels/import/`) reads and plans in
  the browser; “Import into” sends the text and the choices to the upload route `POST /w/{workspace}/import`
  (`src/app/_lib/import-sources.ts`, `runCommand` and `importSources`), where the server reads and plans again and writes
  only when the plan's fingerprint matches the review's (P8). Anything that changes how a file is read (a reader's
  option, such as the query channel's vendor) must be sent too, or the server plans differently and refuses. The test
  files in `src/domain/import/samples/` are read only by tests (an ESLint rule; P10: no samples in the app). Missing
  marks on the canvas are classes on existing elements (`row.gone`, `path.s.gone`; AD-24); a source system is a
  selection `{ t: "element", kind: "source_system" }` and a history place (`GONE.source_system`).
- **Line kinds in the line layer** (slice 10b, D-62): `buildLines` (`line-data.ts`) returns mappings, relationships and,
  as a list of their own, `sources` (relationships between source tables with both table cards on the canvas; absent
  without one). Code that does not know `sources` leaves them out (the miniature, bundles, the line menu, Delete).
  `bundleLines` keeps the list and drops a line with a card in a collapsed frame; Mappings hides it. `SourcePath`
  (`LineLayer.tsx`) draws one with `relGeom` (the loop for a key to itself): 4 elements (group, hit target, path, the
  arrow from `arrowHead`), class `lnk srel` (`src` is the source card's), painted first. Their shared `<g>` is drawn
  only when the canvas has a source line: an empty group was one element more in every canvas's viewport (S10B-10). A
  click selects the table with the key (`{ t: "card" }`). Under Focus and in the Changes view `litSources`
  (`fade-canvas.tsx`) lights a line whose two cards are lit, drawn again in `LitLines`; no domain change.
- **Copies of attributes** (slice 10c, D-63): `attribute.copied_from_attribute_id` links a copy to the attribute it was
  pasted from (a copy itself or not); the local data file's format 10 added it as null. **One rule in one place:**
  `followOriginals` (`src/domain/model/copies.ts`) brings every live copy below the written attributes in step with its
  own original (type, parameters, Personal data: `FOLLOWED_COLUMNS`), in the same change group; `updateAttribute` and
  `revertChangeGroup` (undo and redo) call it, so an undo never leaves a copy out of step. The copies only following
  wrote are the write set's `followers`, which the working context leaves out (`contextTargets`). `updateAttribute`
  refuses a followed field on a copy with a link (its original live or deleted) and clears the link on `stopFollowing`.
  The link is not in undo's `PARENTS`. `model.load` returns `lostOriginals` (a deleted original's name and its entity's)
  for the copy's panel. In the browser: the clipboard is a value store of the page (`src/app/_components/
  attribute-clipboard.ts`: workspace and attribute id only); the panel saves a followed field through `saveRows` with the
  attribute checked and every copy below it held (`copiesBelow`), and `updateAttributeAction` answers with every version
  written. An attribute's delete asks a second click when it has mappings or copies (`ConfirmDelete`'s `then`,
  `armedDeleteText`, `copiesStopFollowing`); D-47's dialog has the row `copiesImpactRow`. **A later command that writes
  an attribute's type or Personal data:** pass its write set through `followOriginals`.
  **Slice 67 (D-113):** a primary key is never empty: `updateAttribute` holds the rule, the import its own part in
  `planLdm`. **A later command that writes `is_primary_key` or `is_nullable`** keeps it. `linkAsCopy` and
  `turnOffCanBeEmpty` are in `attribute.ts`, the dialog's choices, differences and texts in
  `src/domain/model/copy-link.ts`. A chain of copies never closes: `leadsTo` (`copies.ts`) is asked by the dialog, the
  command and undo (`copyCircle`); **a later write that sets `copied_from_attribute_id`** asks it too. Which primary keys a
  copy stands for is `keysOfCopy` (every one on its chain).
- **Names and aliases** (slice 11, D-64): `entity.alias` and `attribute.alias` (format 11 added them and the four mode
  columns as null; a paste copies the alias once, it is not followed). A canvas's modes are `canvas.entity_names` and
  `attribute_names` (null = name; names stored as null), a card's exceptions `canvas_item.entity_names` and
  `attribute_names` (null = follow; a choice equal to the mode is stored as null; entity cards only). **The rules in one
  place:** `src/domain/model/aliases.ts` (`canvasMode`, `cardMode`, `exceptionFor`, `namesControl`, `cardShownNames`).
  The commands: the alias in `updateEntity`/`updateAttribute`; `setCanvasNames` (`canvas.ts`, shaped like
  `resetCanvasView`: clears every exception in that dimension, checks the cards' versions, not the canvas row's); the
  exceptions in `updateCanvasItem`. Undo names come from the write set's `label`. **What a card shows:** cards keep
  `name` for toasts and questions; `CardData`/`CardRow` carry `alias` and, only when it differs, `shown`, and a card its
  exceptions only when set; `applyNames(card, canvasNames)` (`card-data.ts`) sets the shown texts and the clips again
  (`withClips` reads `shownText`), returning the same card when nothing changes. `buildCards` applies it for the first
  paint, `ModelCanvas` on node builds, `patchCard`, fresh pages and a switch. **Read `shownText`, never `name`, for
  anything drawn on a card** (header, rows, low-zoom block, a collapsed frame's list, their titles, fit width, the drop
  hint). **The switch:** `ui.setNames` → `ModelCanvas.setNames` shows the modes and the cleared exceptions in one
  commit, then `setCanvasNamesAction` on the canvas's queue (`enqueueGroup`), holding the canvas's row on the save
  chain while it is on its way (`rowSaves.saveRows`, slice 14b); its answer's versions go to the chain. A fresh page brings the names keyed on the canvas row's version too
  (`names.version`): the switch's own page may be replaced by a later one. The check boxes (`NamesSwitch.tsx`, in “Names ▾” and “More”)
  read `namesState` (`names-state.ts`), which `ModelCanvas` publishes from an effect with `namesControl`, as
  `viewCounts`. The tint is the class `alt` on `.c-head` and on `.c-body`/`.c-lod` (`--im-alias-soft`). The search
  matches aliases in `tree-data.ts` (`show`; the hint “alias {alias}” or “attribute {name} · {alias}”).
- **Undo on the home pages and a project's delete** (slice 12a, D-65): both homes wrap their page in `UndoProvider`
  (no canvas) and show `UndoButtons` as the top bar's only tool (`AppShell`'s `tools`); the loaders read the history.
  One undo queue serves the tab; toasts take "Undo" from the canvas, else from `useUndoNow` (a stable context, so
  nothing re-renders when the undo state changes). `deleteProject` (`project.ts`) shares a canvas's soft-delete with
  `deleteCanvas` (`canvasDeletionWrites`); steps are named by their commands (`writeSet.label`: "Create project",
  "Delete project {name}", "Pin label {label}"). Undo refuses a revert that leaves no live project, and the local
  adapter counts again (`workspaceWithoutProject`). **One place for a missing project or canvas:** `missingCanvasWay`
  (`src/app/_lib/missing-canvas.ts`) through `leaveMissingCanvas` (`shell.ts`), used by `loadShell` and by the canvas
  page when its own read misses the canvas; your own action that removed the project (the delete, an undo or a redo)
  remembers it for a minute (`gone-project.ts`, like `next-canvas.ts`), so its page goes to the workspace home without
  "That project no longer exists.". A step that writes a project is not "on" a canvas in the undo toast
  (`changeCanvasId`).
- **Canvas thumbnails** (slice 12b, D-29, AD-32):
  - **The rules in one place:** `src/domain/model/thumbnail.ts` (`thumbnailIndex` once per page, `canvasThumbnail`,
    `canvasThumbnails`, `thumbnailDrawing`: one path per kind and colour in 400 units). Card heights are the canvas's
    (`cardHeightOf`, `liveMembership`, `blockHeight`); `tests/thumbnail-heights.test.ts` compares them with
    `cardHeight(buildCards(…))`.
  - **Drawn from a route:** a home computes the drawings and their keys (`src/app/_lib/thumbnails.ts`) and the tile
    draws `<svg><use href="/w/{ws}/thumbnail/{canvas}?v={key}#t"/></svg>` (`src/ui/canvas-thumbnail.tsx`). The route
    (`src/app/w/[workspaceId]/thumbnail/[canvasId]/route.ts`) answers `thumbnailSymbolFile` (`src/ui/thumbnail-svg.ts`),
    painted with the page's tokens, which the `<use>` inherits; never copy token values into it.
  - **Access** is `workspaceAccess` (`shell.ts`), shared with `loadShellFor`.
  - **The proxy's exception:** without a session a thumbnail's path answers 401 instead of the redirect, and the proxy
    writes no preference cookie on it (`THUMBNAIL_PATH` in `src/proxy.ts`). A later resource the browser fetches for a
    page follows AD-32 and needs the same exception, as InfoCatalog's export does since slice 41 (`EXPORT_PATH`,
    `/catalog/export`).
  - **F3:** nothing of the thumbnails goes into `loadProjectView` or the canvas page.
  - `NOTE_MINI` is in `src/ui/note-colors.ts` and `NO_CONCEPT_COLOR` in `src/domain/model/concept-colors.ts`, shared
    with the canvas.
- **InfoCube** (slice 15a, AD-33 to AD-35):
  - **The level** (`entity.model_level`, set on create, never changed) and its rules are InfoMapper's
    (`src/domain/model/levels.ts`): relationships and paste within a level, names compared within a level, a mapping's
    target a logical attribute, and while InfoCube is off nothing creates or brings back a dimensional entity (C-7 as
    changed: it is turned off only without facts or dimensions; the local adapter counts again). The texts are there.
  - **InfoMapper's lists and counts are logical only** (Q4): the Model tab, the stats, consistency, the import review,
    the pickers; canvas tiles and tab counts count every card. **A later list or count that reads entities decides its
    level** and says so in its PRD.
  - **The role on a card** is `CardData.role` (`buildCards`' roles from `ModuleView`): the text where the stereotype
    stands, the cube a CSS mask on `.stereo.role.cube::before`, a fact's edge a class (`dimn fact`); `withClips` counts
    the mark's 14 px (`ROLE_MARK`). No element more (S15-layers).
  - **15b** (D-68): the actions are in `src/modules/infocube/app/actions.ts`, the sections in `sections.tsx` (they derive
    their rows in the browser from the model and `ModuleView.data` with `cubeIndex`, once per data version), the page's
    rows in `view.ts` (`cubePageRows`, `measureMarks`, `attributeDeletes`). The Σ marks are the row's classes `meas add`,
    `meas semi`, `meas non` and a `::before` on its type span (`infocube.css`), no element (S15B-layers). Roles are
    InfoMapper's (`relationship.from_role`, `to_role`; `roleLabel` and the sentences in `relationship-panel.tsx`, the
    pill `pillText` in `line-data.ts`); a key link (`cube_key`) is written only to an existing foreign key and kept,
    inactive, while its attribute is no foreign key. Parallel relationships and nested loops are `RELATIONSHIP_GAP`
    (20 px) apart; source relationships keep 16 px.
  - **15c** (AD-36, D-69): dimensional mappings are `cube_mapping` and `cube_mapping_input` (logical attribute(s) →
    dimensional attribute), their commands in `src/modules/infocube/domain/mappings.ts` (one undo step each; the header
    drop is "Create attribute and its mapping", Create dimension "Create dimension"), the lines in `canvas/lines.ts`,
    the hook `useCubeCanvas` (`app/canvas-ext.tsx`: the row drag and drops, the veil, the menu, "Create dimension from
    this…"), the panel `mapping-panel.tsx`, the attribute sections `feeds.tsx`. D-51's first rule and four-eyes are
    InfoMapper's (`BACK_TO_REVIEW_MESSAGE`, `checkFourEyes`, `CUBE_MAPPING_LOG`). A dimensional attribute has no source
    mapping; its "Mapped" filter, dot and coverage read `rowFeeds`. A new card beside another goes in the canvas's free
    spot (`ui.besideSpot`, `besideSpots`).
  - **15d** (D-70): the coverage rule and the reasons in `requirements.ts` (`lookupModel`'s `coverageOf`, `gapReason`;
    `hasTypeConflict` in the module, 15c's `typesDiffer`), the lens in `coverage-colours.ts` (`scope.feeding`) and
    `lit.ts` (`Lit.lines`), "Fed from concepts" (`fedFromConcepts`, `CubeEntityFeeds` in `app/feeds.tsx`), the bus
    matrix (`domain/bus-matrix.ts`, `busMatrixAction`, `app/bus-matrix-dialog.tsx`; a snapshot when it opens), REQ-210
    in `addSalesStar` (its key as given, the counter untouched).
  - **The star** is written only by `npm run seed`, `npm run reset-dev-data`, `npm run demo` and slice 15a's fixtures,
    never by the e2e reseed of earlier slices, so their specs and the element guard stay comparable.
- **InfoMapper's canvas and menus** (slice 16, D-71):
  - **Add attribute** in an entity card header's menu (`addAttributeTo`, `canvas-host.tsx`), directly before "Paste
    attribute": the panel's command, the row selected, `openDetails()`, the name focused (`setNameFocus`).
  - **Tab order:** `moveCanvas` (`src/domain/commands/canvas.ts`, `movedOrder`; `moveCanvasAction`): the project's links
    numbered 0…n−1 in the new order, only the changed ones written, label "Move canvas", `canvas.edit_projects`. **Undo
    reverts an update of a link-table row** as a rule for every link table (`revertChangeGroup`, `undo.ts`: both images,
    the row as the step left it, its earlier columns back; the local adapter compares the whole row). The menu
    (`canvas-menu.tsx`) is the tab's and the project home tile's.
  - **Relationship lines by kind:** `canvas.look`'s `hideEntityRelationships` and `hideSourceRelationships`, present as
    `true` only while hidden, so older looks and the SQL default read as shown. **The rules in one place:**
    `src/domain/model/canvas-look.ts` (`applyLookPatch`, `isHidden`, `sameLook`), used by `setCanvasLook`, `look.tsx`
    (reviewers and readers change the layer and the kinds in their browser only), the menu and the chips
    (`HIDDEN_KINDS` in `view-state-bar.tsx`; "Show all" clears them with the layer in one patch). The canvas filters them
    in the layer's `useMemo` (`ModelCanvas.tsx`), so bundles, Focus, the Changes view, hover and the miniature follow.
  - **No browser menu:** `keepsBrowserMenu` (`src/ui/browser-menu.ts`: text fields, selects, `contenteditable`, links,
    selected text) is the one rule for `NoBrowserMenu` (the root layout's document listener), the canvas's
    `onContextMenu` and the toolbox. **A new surface with a menu of its own** opens it on `contextmenu` and calls
    `preventDefault` itself; a new text field needs nothing.
  - **The right button** (`CanvasModes.tsx`): a `contextmenu` while the right button is down waits for its `pointerup`
    (`rightPending`); Windows, the keyboard and touch keep the old path.
  - **The view's save** (`storeView`, `ModelCanvas.tsx`): the view and the left edge of one moment; the app's own changes
    store at once; `onMoveEnd` stores only a changed view (`lastStored`); `pagehide` and the unmount store a changed
    view; nothing before the first view, once the canvas is gone, or while the fit animates (`animatingUntil`). **A later view change made by the app** calls
    `storeView` with the view it sets.
- **Modelling ergonomics** (slice 17, D-72):
  - **The picker** (`src/ui/pick.ts` for its rules, `src/ui/pick-popover.tsx`): one for the page, opened with
    `openPick` and drawn by `PickHost` in the root layout; it opens hidden, a `ResizeObserver` on itself keeps it on the
    screen, then it shows and its filter takes the focus (no layout read in a commit). The concept picker is
    `pickConcept` (`src/app/_panels/concept-pick.ts`), used by `createEntityAt` (`canvas-host.tsx`, the click's or the
    toolbox's screen point) and `createFromTab` (`left-panel.tsx`, under the button). No concept is remembered. Since slice 21 (D-76) a picker may have a create item (`PickOptions.create`, `createText`,
    test id `picker-create`): last, while the typed text names no item (case and extra spaces ignored, `pickNorm`, which
    the filter uses too); Enter takes it only when no item is left (D-72's Enter). The concept picker's makes the concept
    with the entity (`createEntity`'s `newConcept`, shared with `createConcept` through `newConcept()`).
  - **Several links:** `linkRequirements` (`requirement.ts`): every pair without a live link, one change group, "Link
    requirements" for more than one; `allOf` for "Link all attributes…" (its toast and "Every attribute is linked
    already."). The menus' "Link to requirements…" opens the panel's picker through `focusDetails` (`data-pop`).
  - **The link drag** (`LinkDrag.tsx`, `startLinkDrag` in `ModelCanvas.tsx`): the handle `.rq-lk.nodrag` (one element,
    a mask, full detail, editors); the line and the target are value stores (`linkStore`, the left panel's `dropStore`),
    drawn in the overlay; the drop links through `linkDropped`, shared with the left panel's drop.
  - **A found row:** the tree keeps attribute ids (`fieldIds`, `FieldAlias.id`); `show` returns `hitId`; `open`
    (`left-panel.tsx`) calls `ui.showRow`, which opens a collapsed card or a hiding filter as one step "Show row"
    (`updateCanvasItem`'s `showRow`) and selects the row; `ui.place` answers the placed card's id.
  - **Frame handles:** the bottom-right one on every frame, the others on the selected frame only (`FrameLayer.tsx`);
    `resizedRect` (`frame-resize.ts`); `resizeFrame` takes `x` and `y`, writes the offsets of notes pinned to the frame
    so they keep their place (D-20), and is named "Resize frame".
  - **"Add attribute below":** `addAttribute`'s `below` renumbers the entity's attributes in the same group ("Create
    attribute"); the client holds them all (`saveRows`).
- **Derivations** (slice 18, D-73):
  - **The rules in one place:** `src/domain/model/derivations.ts`: the index (`derivationIndex`: a calculated
    attribute's live inputs of its own entity, in order, and its users), cycles (`reaches`, `closesCycle`), counting
    through a calculation (`throughCalculation`, `countsAsMapped`; the direct rule is the caller's), the gaps, the rows'
    squares (`derivedRows`, `rowCounts`) and the texts. `attribute.is_calculated` and `calc_rule`, `attribute_input`
    (format 14).
  - **The commands** (`src/domain/commands/derivation.ts`): "Calculate attribute", "Add calculation inputs", "Remove
    calculation input", "Change calculation rule", "Stop calculating"; undo and redo refuse a revert that closes a cycle
    (`calculationCycle`, `undo.ts`); `deleteAttribute` and `entityCascade` take the input rows (their states require
    `attributeInputs`).
  - **Two rules** (acceptance F1, F2): "mapped" and "fed" count any mapping or feed, any status (the row's dot, its
    square, `CardData.mapped`, the filters, frames, the Overview, the status bar, the project home, the thumbnails, all
    through `rowCounts` or `countsAsMapped`); "covered" is `lookupModel.coverageOf` (requirements), both through a
    calculation. **A later count of mapped or fed rows** uses them, never a mapping count of its own.
  - **The canvas:** `CardRow.calc` (rule, square) from `buildCards` on the server; the "=" mark is one element on
    calculated rows only (`text-fit`'s `CALC_MARK`), the square classes on the dot. Focus on an attribute lights its
    inputs' and users' mappings and the logical cards that feed them (`targetLit`'s `feeds`). The lens colours
    `scope.inputs`.
  - **InfoCube's lookups:** `cube_mapping.kind` `lookup`, `lookup_relationship_id` (may point to a deleted
    relationship), `lookup_default`; `lookupRelationships`, `lookupSentence`, `lookupRelationshipGone`, the chip "L".
  - **The demo:** `addDemoData` (`src/compose/seed.ts`) adds `addStarDerivations` after the star, for the seed, the reset,
    `npm run demo` and slice 18's fixtures; slice 15's fixtures keep `addModuleDemoData`.
- **InfoCube types** (slice 19, D-74): `cube_entity`'s `fact_type`, `is_factless`, `base_fact_entity_id`, `dim_kind`,
  `history` (replacing `scd_type`) and `snapshot_period`. **The rules in one place:** `aggregates.ts` (`aggregateIndex`:
  a base that is not a live fact reads as none; `reaches`, `baseChoices`), `outriggers.ts` (1:N the "1" end, 1:1 the
  `from` end, M:N none), `view.ts` (`historyLabel`, `tabMeta`, `cubeTitle`, `roleTitle`, `typeContext`) and `factHints`'
  four new hints (`TYPE_HINTS`). One command, `updateCubeEntity`, with an undo name per field. The role chip is
  `moduleView`'s `roles` text and title; a long one is cut in CSS (`infocube.css`; flex shrink factors of at least 1,
  since a factor below 1 hands out only that fraction of the overflow). **A later reader of a dimension's history** uses
  `historyLabel`, never an "SCD n" of its own.
- **InfoCube's unknown member** (slice 22, D-77): `cube_entity.has_unknown_member` (true for a dimension, null for a
  fact; older rows through `upgradeCubeEntity`) and the table `cube_attribute` (one live row per attribute while it
  holds a typed value; parent `attribute`, so it goes with its attribute and undo refuses it on a deleted one). **The
  rules in one place:** `src/modules/infocube/domain/unknown-member.ts` (`unknownDefault`, `unknownFit` for the eight
  types, `unknownValueOf`, `lookupPlaceholder`, the texts); the cube index answers `unknownOn` and `unknownOf` when it
  is built with `cubeAttributes`. The flag is `updateCubeEntity`'s; a value is `setUnknownValue`: it checks the row the
  page knows, its id and version, or that there is none, and a row gone or replaced is a stale version (so D-66's line
  shows). The panel (`UnknownMember` in `sections.tsx`) saves a value with its attribute held (`saveRows`) and sends the
  row of the last answer while the page still shows what it showed then. `TextField` has an optional `invalid`
  (`aria-invalid`, the warning border, its title). The checks `unkval` and `nounk` read the stored values from the
  rows (`CubeCheckRows.cubeAttributes`), not from a cube index passed in. A fact's Dimensions show the no-match part on
  a line of its own under the shared row, in that list only. **A later reader of the unknown member's value** uses
  `unknownValueOf`, never a default of its own.
- **Changes to resolve** (slice 7b, D-56): `source_change` rows, raised and settled by the import engine
  (`src/domain/import/`) and by the action commands (`src/domain/commands/source-change.ts`, the rules in
  `src/domain/source-changes/`); any command that deletes or decides the object of an open change settles it with a
  resolution (`settle.ts`), never silently. The cards are `src/app/_panels/source-changes.tsx`. Historical means every
  input retired (`isHistorical`): out of coverage, type problems and model consistency. Model consistency
  (`consistency.ts`) is computed on the project home's every load; its lines open objects with `?map=`, `?row=`,
  `?system=`. The Changes view (`src/canvas/Changes.tsx`, `changes-view.ts`; what it lights: `touched.ts`) is a fade
  request like Focus, and the two turn each other off; each driver clears only its own request (`lit:changes:` keys).
- **Classifications** (slice 7c, D-57): `src/domain/model/classifications.ts` holds the codes the rules read
  (`CLASSIFICATION_CODES`: `BK`, `PII`, `LK`, `DCK`, `DK`, `MAK`, `EFF`, `TECH`, `LDTS`, `RSRC`, `T_HUB`…), the 19
  built-in rows, the name rule and the index: `classificationIndex(list, links)`, built once per load (`ModelIndex`, the
  canvas's `buildCards`, the plan), answers `of(id)` and `has(id, code)`. Rules read codes only, never a name or the
  dropped column flags (`is_business_key`, `is_pii` on `source_column` are gone; the attribute's stay); their texts
  name the role. A new rule on a classification adds its "what stops" text (`WHAT_STOPS`). The only canvas mark is the
  BK badge on source rows; the PII badge is the attribute's. The local data file's format 8 (`src/data/local/upgrade-8.ts`)
  wrote the 19 rows per workspace, turned the flags into links and moved hand-typed column comments into notes; it lists
  them in `.data/upgrade-8-<file>.txt` (column paths only) with one log line. Notes are plain text like a mapping's
  (`setSourceNote`); a column's comment is the source's and read-only.
  **Slice 23 (D-78):** built-in ones are told by `origin` (`isBuiltin`), never by having a code: an own one may have a code
  (set by `addClassification` only), unique as the import compares (`codeRefusal`: every code of the workspace, removed
  and deleted rows included, and the names of its scope; `nameTakenBy` compares names with every code). The built-in
  texts per documentation language are `BUILTIN_TEXTS` (`builtinClassificationRows(ctx, workspace, language)`). The list
  is edited in the workspace home's Metadata conventions tab (`src/app/w/[workspaceId]/_components/conventions.tsx`; the
  page sends the rows and their use counts, the removal reads its impact with `classificationImpactAction`); the naming
  conventions are `workspace.naming_conventions`, outside undo (`setNamingConventions`, `model.edit`).
- **Entity stereotypes** (slice 24, D-79): the table `stereotype` (format 16) and `entity.stereotype` holding a code.
  **The rules in one place:** `src/domain/model/stereotypes.ts` (the five built-in codes and their texts per language,
  `builtinStereotypeRows`, the order, `proposedCode`, `stereotypeNameTakenBy` and `stereotypeCodeRefusal` in D-78's
  comparison in either direction, `stereotypeIndex` for names and definitions, `stereotypeUses`, the write rule). The
  commands are `src/domain/commands/stereotype.ts`; `updateEntity` takes the list (required). **Every write** is checked by
  `stereotypeWritesRefusal` in `runCommand` (an own code must be live; a built-in code always is: the five rows exist and
  are never deleted, the CHECK `stereotype_builtin_kept_ck`), and undo by `stereotypeGone` and `stereotypeNameClash`. The
  SQL has a composite key on `(workspace_id, code)`; the local adapter none (`known-limitations.md`). **Read a stereotype's
  name through `stereotypeIndex`, never the code capitalised**; the card's `line1Title` is the definition (an attribute, no
  element). The box is `src/app/w/[workspaceId]/_components/stereotypes-box.tsx`.
- **Session and unlocked organizations** (slice 8, D-58, F1, F3): the session is a signed cookie
  (`src/app/_lib/dev-session.ts`, HMAC with `INFOMAPPER_SESSION_SECRET` or `.data/session-secret`) holding the person
  and the organizations unlocked in it; `getSession()` (`src/app/_lib/session.ts`) refuses an unsigned or edited
  cookie. The test users' list unlocks every organization of that user; a password unlocks one. A page of a locked
  organization the person belongs to redirects to its link's form (`loadShell`), then back to the page if
  `safeReturnPath` accepts it (F14); `runCommand`, undo and the impact reads refuse a locked organization's writes
  ("Unlock {organization} first: …"). "Belongs" means has a workspace there. The hash lives in `organization_access`
  only, never reaches the browser and never a change event (`SECRET_COLUMNS`); pages send only the shown workspace's
  people (`workspacePeople`, F10). The last owner is checked again inside the local adapter's write.
- Writes: a server action calls `runCommand()` (`src/app/_lib/run-command.ts`), which runs the domain command and
  applies its write set through the adapter; refusals come back with the domain's message and are shown as toasts.
- **Saving in panels** (slice 9, P3): a field that saves an object's row calls `saveRow(row, (expectedVersion) => action(…))`
  (`useAction`, `src/app/_components/use-action.ts`), never `run` with `row.version`. `rowSaves` (`src/ui/row-saves.ts`)
  sends one save per object at a time, each with the newest version known when it is sent (the last answered, or the
  shown one if newer); a stale version, a permission or the archive cuts the saves waiting behind it (one toast), an
  invalid input does not. Every panel save action returns `Saved<T>` (`{ version, … }`); undo and redo run as
  `rowSaves.exclusive` and feed back the versions they wrote. A command takes only the fields that changed (an
  attribute's type: absent keeps, `null` clears). Fields are keyed by object and field (`fieldKey(id, field)`), never
  by their stored value (slice 13).
  **Slice 10a:**
  - **Canvas writes are on the chain:** a line's status, split, swap and delete, an attribute's delete, a column dropped
    on a mapping, "move to the frame's concept", and the panels' writes on rows their fields save (deletes, "Mark as
    needed", a classification's remove and restore, archive and unarchive) go through `saveRow`.
  - **`saveRows(rows, send)`** is for a write over several rows known before it is sent: an attribute's move (its
    siblings are renumbered), a merge, a concept deleted with "move to", the D-05 drop. A row with `shown` is checked:
    `send` gets its newest version. A row without it is held: its version is not sent. All listed rows wait for the
    write, and the answer's `versions` (`runCommand`'s option `{ versions: true }`, `writtenVersions`) reach every row.
  - **Held rows:** a cut on a held row does not stop a several-row save; only a cut on a checked row does. Since slice
    14b a refusal cuts only its checked rows' waiting saves, not the held rows' (their version was not sent; a held
    row's save is sent after it with the newest version known). A held row's version is not sent and the server reads it as it stands, so the save cannot overwrite anyone's change; the move
    (or a concept's "move to") is a separate intent of the person (Łukasz, slice 10a).
  - **Cuts:** "not found" cuts like a stale version, and a write with `{ deletes: true }` that succeeds cuts the saves
    of its rows waiting behind it, with no toast (they would be refused as not found). A cut delete shows no Undo toast.
  - **Rows only the server knows:** the change-to-resolve actions return `versions`, and since slice 14b run through
    `saveRows` (`useChangeRun` in `source-changes.tsx`): the change's row checked, the rows of its table held
    (`src/domain/source-changes/held.ts`, below). Still off the chain: only the role select (`docs/known-limitations.md`).
  - **The selection after a delete** (fix/selection-after-delete): a write's answer carries `deleted` (every row it
    soft-deleted, cascades included; `deletedIds`), and a delete clears the selection only through
    `ui.deselectDeleted(result.deleted)` (the rule `selectionDeleted`, `src/canvas/selection.ts`): a selection made
    while the delete was on its way stays unless the delete took it along. **A later delete** calls it, never
    `ui.select(null)` after its answer. Since fix/late-selection-canvas the removals on the canvas's queue (a card, a
    requirement card, a selection, a frame) pass the ids they removed in the browser (`removedSelectionIds`).
  - **The selection after a create** (fix/late-selection-after-create): an answer that selects what it made calls
    `ui.selectMade(sent, made)` with `sent` read from `ui.selectionNow()` when the action is sent, after any question
    that comes first (the rule `selectionAfterAnswer`, `src/canvas/selection.ts`): a selection made meanwhile stays.
    Since fix/late-selection-remaining it answers whether it took, and the answer's other effects follow it: the
    details panel, a name's focus and a view move happen only when it took; the toast shows either way. The provider
    keeps the selection in one holder (`selection-now.ts`) that every `ui.select` goes through, so `selectionNow()` is
    never behind a click. Since fix/late-selection-canvas the canvas's own sites (placing cards, frames, a note's first
    save) follow the same rule, with `sent` read when the person acts. **A later write whose answer selects its
    result** calls it, never `ui.select` after the answer.

  **Slice 13 (D-66):**
  - **The draft:** a text field is uncontrolled and keeps what was typed (`useDraft` in `src/app/_panels/fields.tsx`; the
    rules in `src/ui/field-draft.ts`, `FieldDraft`). A stored value is written into the element in an effect only
    while the field has neither the focus nor a draft. Leaving it compares with the value on its way, else with the
    stored one (no "Nothing to change."). Every field's `onSave` returns its save's answer (`FieldSave`). **A new text
    field that saves a row uses `TextField`, `TextArea` or `useDraft`, returns the save and passes the shown version of
    the row it saves (`version`, required on `TextField` and `TextArea`; `null` only where the row has none).** Since
    fix/field-draft-after-undo the draft also ends by its save's answer: once the field shows the version that save
    wrote or a newer one, still holds the text it sent and has no focus, it takes the stored value (`FieldDraft.settle`),
    so an Undo drawn in one commit with the save's page, or a command's trimmed form, shows; a save's answer must give
    that row's version (`Saved`'s `value.version`, a canvas save's `version`). Choice fields use
    `useChoice`: no draft, the newest stored value after a refusal. Since fix/choice-after-undo a choice field passes its
    row's version (`useChoice(stored, save, version)`, `null` only where the row or its save's answer has none): the
    choice ends once the field shows its save's version or a newer one (`choiceSettled`).
  - **A refusal that cuts brings the fresh page:** `runCommand` revalidates after `stale_version`, `forbidden`,
    `archived` and `not_found`, and `useAction`'s `saveRow` and `saveRows` answer such a refusal only once the transition
    that applies its page has committed (`afterPage`), so the field sees the newest value and version; a plain `run`
    answers at once (a paste's refusal empties the clipboard with its toast, S10C-08). A locked organization's refusal
    has its own code `locked` (`lockedRefusal`): it cuts, but brings no fresh page (the password form).
  - **The mark** (`DraftLine`): after a stale or cut refusal, the conflict line ("Changed meanwhile to: …", "Use this",
    "Keep mine") when the field's stored value differs from its draft's base, else "Not saved"; while the line shows,
    leaving the field saves nothing. A permission or archive refusal: read-only, "Not saved. You can still copy it.";
    `locked`: "Not saved", editable; `not_found`: the draft goes. Escape puts the stored value back. Rich-text fields
    show the line in their dialog (`RichConflict`, the editor's `notice` and `replace`). Folds use `line-clamp`, never
    a measured height.
  - **Typing before the save** (slice 26, F1 a): `useDraft`, `TextField` and `TextArea` take an optional `onType(text)`,
    called on the element's own `input` event and when the field writes its element itself (a stored value taken,
    Escape, "Use this", a trim). It never saves or renders; InfoDocumenter's preview reads it.
  - **A closed panel's draft:** a field with `keep` (`DraftKeep`: its `fieldKey`, field and object names) leaves its
    draft in `src/ui/field-drafts.ts`, the page's memory for its path; it comes back when the field mounts again.

  **Slice 14a (D-66 on the canvas's queue):**
  - **The canvas's queue and refusals:** the note and frame actions answer `ActionResult` with its code (`runCommand`,
    slice 13's fresh page after a cutting refusal); the canvas's result types keep `code`. Only a note's saves
    (`useNotes.save`) and a frame's `updateFrame` use it (`src/canvas/save-cuts.ts`): they answer `CanvasSave`
    (`{ ok }` or `{ ok: false, code }`), a cutting refusal (stale, forbidden, archived, not found, `locked`) cuts the same
    note's or frame's saves waiting behind it (`SaveCuts`: `cut`, not sent, no toast), and a refusal that brings the
    fresh page is answered once its rows are merged (`FreshWaits`, 3 s at most, as `afterPage`). `enqueue`,
    `enqueueGroup` and every other canvas write are unchanged.
  - **A note's text draft:** `src/canvas/note-drafts.ts` (`NoteDrafts`, one per note for the page; `draftRefusal`,
    `inConflict`, `onLeave`; `useNoteDraft`, a per-note subscription). A note's text never goes into its data before it
    is stored (`saveText`); a refusal keeps the draft with its kind, a stored save ends it, a deleted note drops it
    (`retain`). The status, colour, width, moves and pins stay optimistic with their rollback. **Read a note's text
    through its draft wherever it is shown** (the note, its panel, `NoteRow`); `NoteData.text` is the stored text.
  - **The mark:** `NoteLayer`'s `.nt-mark` button "Not saved" in the note's header, drawn only on a refused draft
    (titles `MARK_TITLE`, `MARK_TITLE_READ_ONLY`); its click selects the note and opens details (`CanvasHost.openDetails`).
    Escape in the note's editor drops a refused draft; leaving it during a conflict keeps the text unsaved.
  - **The panel:** `useDraft`'s option `outside` (`OutsideDraft`: a draft kept elsewhere, shown with its refusal's mark
    while the field has neither the focus nor its own text; "Use this" and Escape call its `drop`); the note panel's
    `TextArea` passes `ui.noteDrafts()`'s draft. The lists ("Notes on this canvas", a card's or frame's "Notes", the
    selection's) render `NoteRow` (`src/app/_panels/note-row.tsx`): each row reads only its own note's draft and says
    "Not saved" for a refused one. A frame's name has `keep`.

  **Slice 14b (the canvas's row, the source hold, leaving a page):**
  - **The canvas's row is one chain:** the look of the open canvas (`look.tsx`, `rowSaves.save` with the newest page's
    version; after a refusal the newest page's look shows), a non-open canvas's look and its delete from the tab menu
    (`saveRow`), "Use this look on all canvases" (`saveRows` over every canvas, `{ versions: true }`), the names switch
    (holds the row, above) and the tab's rename. A label's rename and delete answer with the versions they wrote (the
    live canvas's).
  - **The rename in the tab** (`TabRename`, `canvas-tabs.tsx`): `useDraft` (trimmed, `required`: an empty name goes
    back with "Enter a name."), saved with `saveRow`; the field stays until its answer and shows the line inside the
    tab, on one row after the field: `DraftLine`'s compact form (`inline`, `InlineDraftLine`: the same texts and test
    ids, the other value cut to 180 px with its title, 22 px buttons). A click in the tab's menu (a portal) reaches the
    tab's `onClick` through React's tree: only a click on the tab itself opens its canvas.
  - **The source hold** (`held.ts`): `tableRowIds` (the change's tables, their columns, the mappings reading them with
    all their inputs) and `mappingRowIds`. The whole source was over the 20 ms bar on 20,000 columns
    (`scripts/bench-source-hold.ts`); a later rule that holds more rows measures it the same way.
  - **Leaving a page** (`src/ui/leave-guard.ts`): a source holds the guard under its own key while it has unsaved text
    (`hold`, `release`, `guard(key, unsaved)`, `track(key, promise)` for saves); the `beforeunload` listener is on
    `window` only while something holds; nothing renders for it. Sources: `useDraft` (a refused draft, or the focus with
    typed text, from the element's own `input`, `focus` and `blur` events), kept drafts for the page shown
    (`field-drafts.ts`), `NoteDrafts` (released by `close` with the canvas), the note editor, the rich-text editor, and
    every save on `rowSaves` (with undo and redo) and on the canvas's queue. **A new text field that saves a row** gets
    it through `useDraft`; a new store of unsaved text calls `guard`; a new kind of write outside the chain and the
    canvas's queue is `track`ed. Fields that create something, search boxes and the zoom do not hold.
  - **A draft that leaves with its page is not kept** (`useDraft`'s unmount compares the address with the one it
    mounted on): Next.js changes the address before the old page's fields unmount, so a draft kept then would count as
    the next page's. No "Not saved: ... Open it again" toast for it (D-66: the draft goes with the page).
  - **The app never navigates after a save's answer** (`router.push`, `router.replace` in a save's callback): by then
    the person may have clicked a link, and the address still shows the old page until the link's page commits, so no
    check of `window.location` can tell. Example, S0-06 in slice 14b: the tab's rename dropped `?rename=1` with
    `router.replace` when its answer came; a person who had already clicked Home was taken back to the canvas. The drop
    now happens when the field is first left, before the save is sent (`leftRename`). Do what a page change needs
    before the save is sent, or leave it to the server's answer (its fresh page). Next.js's own late page is a separate
    case: `docs/known-limitations.md`, "Back right after a save can lose Forward".

