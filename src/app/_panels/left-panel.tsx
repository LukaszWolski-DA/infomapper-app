"use client";

// The left panel (prototype #side): Model and Sources tabs, search over names and fields, “Only what this project
// uses”, “Only on this canvas”, folding groups with sticky headers, collapse all and expand all (D-35). A click on an item places it in a free spot of the view (or shows its card);
// dragging it onto the canvas places it there. Model tab, for those who may edit: “+” per concept, “New concept”,
// rename a concept by double-click, and its ⋯ menu (D-46, D-47). Sources tab: “New source table”. Requirements tab
// (slice 4a): groups by kind with their coverage bars; a click opens the requirement's panel; slice 4b-2: “Only on
// this canvas” and the on-canvas dot for requirement cards; editors drag a requirement onto an element to link it or
// onto the canvas to place its card (items 17–19); “New requirement” for those who may edit. Slice 7a: “Import
// sources…” (item 20); a table missing from source struck through with a dot, a table with missing columns with the
// dot (item 33); each system's open button selects the system and opens its panel.

import { newCardHeight } from "@/canvas/geometry";
import { useCallback, useContext, useEffect, useRef, useState, type DragEvent, type ReactNode } from "react";
import { TAB_DIALOGS } from "@/compose/tab-dialogs";
import { createConceptAction, createEntityAction, renameConceptAction, setConceptDefinitionAction } from "@/app/_actions/model";
import { RichTextEditDialog } from "@/ui/rich-text/rich-text-edit-dialog";
import { createRequirementAction } from "@/app/_actions/requirement";
import { KIND_NAMES } from "@/domain/model/requirements";
import { useAction } from "@/app/_components/use-action";
import type { ActionResult } from "@/app/_lib/run-command";
import { MENU_SEPARATOR } from "@/ui/components/menu";
import { DotsIcon, itemClass, menuClass, sectionClass } from "@/app/w/[workspaceId]/p/[projectId]/_components/canvas-menu";
import { readPreference, writePreference } from "@/canvas/CanvasProvider";
import { CanvasUiCtx, CARD_DRAG_TYPE, REQ_DRAG_TYPE, type CardTarget } from "@/canvas/context";
import { requirementDrag } from "@/canvas/requirement-drop";
import { sameSelection } from "@/canvas/selection";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/ui/components/dropdown-menu";
import { buttonVariants } from "@/ui/components/button";
import { iconButtonVariants } from "@/ui/components/icon-button";
import { inputVariants } from "@/ui/components/input";
import { tabsListVariants, tabVariants } from "@/ui/components/tabs";
import { useToast } from "@/ui/components/toast";
import { cn } from "@/ui/lib/utils";
import { DeleteConceptDialog } from "./delete-concept-dialog";
import { ImportWizard } from "./import/import-wizard";
import type { ImportData } from "./import/wizard-model";
import { NewSourceTableDialog } from "./new-source-table-dialog";
import { useImported } from "./import/use-imported";
import { usePanels, type LeftTab } from "./panels-context";
import { pickConcept } from "./concept-pick";
import { useModules } from "../_components/modules";
import { useSidePanels } from "../_components/side-panels";
import { CoverageBar, coverageTitle, KindIcon, ReqDot } from "./requirement-ui";
import { requirementNameFocus } from "./requirements-section";
import {
  allGroups,
  conceptGroup,
  conceptTip,
  filterConcepts,
  filterRequirements,
  filterSystems,
  hasDefinition,
  isOpen,
  requirementGroup,
  schemaGroup,
  systemGroup,
  tabConceptGroup,
  tabSectionGroup,
  type Presence,
  type TreeConcept,
  type TreeData,
  type TreeFilter,
  type TreeTab,
} from "./tree-data";

/** A module's create answers as `createEntityAction` does (`EntityCreateResult` is its shape in `src/ui`). */
type CreateResult = ActionResult<{ entityId: string; canvasItemId: string | null; name: string; concept: { id: string; name: string } }>;

const SHUT_KEY = "infomapper:tree-shut";
const CANVAS_ONLY_KEY = "infomapper:tree-canvas-only";
const PROJECT_ONLY_KEY = "infomapper:tree-project-only";

type Tab = LeftTab;
const TAB_NAMES: Record<string, string> = { model: "Model", sources: "Sources", requirements: "Requirements" };

export interface LeftPanelProps {
  workspaceId: string;
  canvasId: string;
  tree: TreeData;
  /** Owner, admin or modeler in a workspace that is not archived. */
  editable: boolean;
  /** How many concept frames each concept has on all canvases (slice 2b, the delete dialog). */
  conceptFrames?: Record<string, number>;
  /** What the import wizard reads (slice 7a); without it there is no “Import sources…”. */
  importData?: ImportData;
}

export function LeftPanel({ workspaceId, canvasId, tree, editable, conceptFrames = {}, importData }: LeftPanelProps) {
  const ui = useContext(CanvasUiCtx);
  const toast = useToast();
  const { run, saveRow } = useAction();
  const { setNameFocus, leftTab: chosenTab, setLeftTab: setTab } = usePanels();
  const imported = useImported();
  const modules = useModules();
  // slice 5a (Q4): creating something whose name is typed in the details panel, and a requirement's click, open it
  // when hidden; an entity's or a table's click selects or places its card and, on a narrow screen, closes this panel
  const { openDetails, closeLeftOverlay } = useSidePanels();
  const [q, setQ] = useState("");
  const [canvasOnly, setCanvasOnly] = useState(false);
  const [projectOnly, setProjectOnly] = useState(false);
  const [shut, setShut] = useState<ReadonlySet<string>>(new Set());
  const [renaming, setRenaming] = useState<string | null>(null);
  const [addingConcept, setAddingConcept] = useState(false);
  const [deleting, setDeleting] = useState<TreeConcept | null>(null);
  /** The concept whose definition is being written (slice 43): its id, so the dialog reads the newest row after a refusal. */
  const [defining, setDefining] = useState<string | null>(null);
  const definingConcept = defining ? (tree.concepts.find((c) => c.id === defining) ?? null) : null;
  const [addingTable, setAddingTable] = useState(false);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    // Read once after mount: localStorage is not available on the server.
    let saved: string[] = [];
    try {
      saved = JSON.parse(readPreference(SHUT_KEY) ?? "[]") as string[];
    } catch {
      // a broken preference is ignored
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only preferences
    if (Array.isArray(saved)) setShut(new Set(saved.filter((k) => typeof k === "string")));
    if (readPreference(CANVAS_ONLY_KEY) === "1") setCanvasOnly(true);
    if (readPreference(PROJECT_ONLY_KEY) === "1") setProjectOnly(true);
  }, []);

  // a module's tab that is gone (InfoCube turned off) shows the Model tab
  const tab: Tab = ["model", "sources", "requirements"].includes(chosenTab) || tree.tabs.some((t) => t.id === chosenTab) ? chosenTab : "model";
  const filter: TreeFilter = { q, canvasOnly, projectOnly };
  const searching = !!q.trim();

  const saveShut = (next: Set<string>) => {
    writePreference(SHUT_KEY, JSON.stringify([...next]));
    setShut(next);
  };
  const fold = (key: string) => {
    if (searching) {
      toast("Clear the search to fold groups.");
      return;
    }
    const next = new Set(shut);
    if (!next.delete(key)) next.add(key);
    saveShut(next);
  };
  const unfold = (key: string) => {
    if (!shut.has(key)) return;
    const next = new Set(shut);
    next.delete(key);
    saveShut(next);
  };

  const onCanvasOnly = (on: boolean) => {
    writePreference(CANVAS_ONLY_KEY, on ? "1" : "0");
    setCanvasOnly(on);
  };
  const onProjectOnly = (on: boolean) => {
    writePreference(PROJECT_ONLY_KEY, on ? "1" : "0");
    setProjectOnly(on);
  };
  /** Collapse all and expand all: every group of the open tab. */
  const foldAll = (fold: boolean) => {
    const next = new Set(shut);
    for (const k of allGroups(tree, tab)) {
      if (fold) next.add(k);
      else next.delete(k);
    }
    saveShut(next);
  };

  /**
   * A click: show the card that is here, else place the element in a free spot of the view. An entity found by one of
   * its attributes (`hitId`, slice 17, D-72) then shows that row, selected (a collapsed card or a hiding filter opens).
   */
  const open = async (target: CardTarget, cardId: string | null, rows: number, hitId?: string) => {
    closeLeftOverlay();
    if (cardId) {
      // a hit selects the row only: one history place, so Back returns to what was selected before
      if (hitId) ui.showRow(cardId, hitId);
      else ui.select({ t: "card", id: cardId });
      ui.centerOn(cardId);
      return;
    }
    const placed = await ui.place(target, rows);
    // the found row only while the placed card is still what is selected (fix/late-selection-remaining)
    if (placed && hitId && sameSelection(ui.selectionNow(), { t: "card", id: placed })) ui.showRow(placed, hitId);
  };

  async function addEntity(c: TreeConcept) {
    unfold(conceptGroup(c.id));
    const spot = ui.freeSpot();
    const sent = ui.selectionNow();
    const result = await run(() =>
      createEntityAction(workspaceId, { conceptId: c.id, placement: { canvasId, ...spot, height: newCardHeight(0), frames: ui.frameRefs() } }),
    );
    if (!result.ok) return;
    toast(`Created ${result.value.name} in ${c.name}. Type its name now; change the concept in the panel.`);
    const cardId = result.value.canvasItemId;
    // a selection made while the create was on its way stays, and so do the panel and the focus
    if (cardId && ui.selectMade(sent, { t: "card", id: cardId })) {
      openDetails();
      setNameFocus(cardId);
    }
  }

  /** The field stays open until the answer; a refused name stays in it to try again or cancel (slice 13, F13). */
  async function renameConcept(c: TreeConcept, name: string): Promise<boolean> {
    const trimmed = name.trim();
    if (!trimmed || trimmed === c.name) {
      setRenaming(null);
      return true;
    }
    const result = await saveRow(c, (v) => renameConceptAction(workspaceId, { conceptId: c.id, expectedVersion: v, name: trimmed }));
    if (result.ok) setRenaming((r) => (r === c.id ? null : r));
    return result.ok;
  }

  async function createConcept(name: string) {
    setAddingConcept(false);
    const result = await run(() => createConceptAction(workspaceId, { name }));
    if (!result.ok) return;
    toast(`Created the concept ${name}. Use + next to it to add entities.`);
  }

  // ---- the Model tab ----
  const modelTree = () => {
    const groups = filterConcepts(tree.concepts, filter);
    if (!groups.length && !(editable && !searching)) return null;
    return (
      <>
        {groups.map(({ concept: c, items }) => {
          const key = conceptGroup(c.id);
          const opened = isOpen(shut, key, q);
          return (
            <div key={c.id} data-testid="tree-concept" data-concept-id={c.id}>
              <div className="group/head sticky top-0 z-[2] flex items-center bg-im-surface">
                {renaming === c.id ? (
                  <NameInput
                    initial={c.name}
                    label="Concept name"
                    saveOnBlur
                    onDone={(name) => (name === null ? setRenaming(null) : renameConcept(c, name))}
                  />
                ) : (
                  <>
                    <GroupHead
                      open={opened}
                      count={items.length}
                      dot={<i className="size-2 flex-none rounded-[2px]" style={{ background: c.color }} />}
                      onClick={() => fold(key)}
                      onDoubleClick={editable ? () => setRenaming(c.id) : undefined}
                      testId="tree-concept-head"
                      title={conceptTip(c, editable)}
                    >
                      {c.name}
                    </GroupHead>
                    {editable && (
                      <>
                        <button
                          type="button"
                          className={addClass}
                          title={`New entity in ${c.name}`}
                          aria-label={`New entity in ${c.name}`}
                          data-testid="button-concept-add"
                          onClick={() => void addEntity(c)}
                        >
                          +
                        </button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              type="button"
                              className={addClass}
                              title="Concept options"
                              aria-label={`Options for ${c.name}`}
                              data-testid="button-concept-menu"
                            >
                              <DotsIcon />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="start"
                            className={menuClass}
                            // the rename field takes the focus; the menu must not hand it back to its button
                            onCloseAutoFocus={(e) => e.preventDefault()}
                          >
                            <DropdownMenuLabel className={sectionClass}>{c.name}</DropdownMenuLabel>
                            <DropdownMenuItem className={itemClass} onSelect={() => void addEntity(c)}>
                              New entity in {c.name}
                            </DropdownMenuItem>
                            <DropdownMenuItem className={itemClass} onSelect={() => setRenaming(c.id)}>
                              Rename <kbd className="text-small text-im-ink-3">Dbl-click</kbd>
                            </DropdownMenuItem>
                            <DropdownMenuItem className={itemClass} onSelect={() => setDefining(c.id)} data-testid="menu-concept-definition">
                              {hasDefinition(c) ? "Edit definition…" : "Write a definition…"}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator className={MENU_SEPARATOR} />
                            <DropdownMenuItem className={cn(itemClass, "text-im-warn")} onSelect={() => setDeleting(c)}>
                              Delete concept…
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </>
                    )}
                  </>
                )}
              </div>
              {opened &&
                (items.length ? (
                  items.map(({ item: e, hint, hitId }) => (
                    <TreeItem
                      key={e.id}
                      kind="ent"
                      name={e.name}
                      hint={hint}
                      meta={e.stereotype}
                      presence={e.presence}
                      dragData={{ target: { entityId: e.id }, rows: e.fields.length }}
                      onClick={() => void open({ entityId: e.id }, e.cardId, e.fields.length, hitId)}
                    />
                  ))
                ) : (
                  <div className="py-1 pl-[30px] pr-3 pb-2 text-xs text-im-ink-3">
                    No entities yet.{editable ? " Use + to add one." : ""}
                  </div>
                ))}
            </div>
          );
        })}
        {editable && !searching && (
          <div className="px-2 py-2.5">
            {addingConcept ? (
              <NameInput
                initial=""
                label="New concept name"
                placeholder="Concept name, then Enter"
                onDone={(name) => (name?.trim() ? void createConcept(name.trim()) : setAddingConcept(false))}
              />
            ) : (
              <button type="button" className={smallButton} data-testid="button-new-concept" onClick={() => setAddingConcept(true)}>
                New concept
              </button>
            )}
          </div>
        )}
      </>
    );
  };

  // ---- the Sources tab ----
  const newTable = editable && !searching && (
    <div className="px-2 py-2.5">
      <button type="button" className={smallButton} data-testid="button-new-source-table" onClick={() => setAddingTable(true)}>
        New source table
      </button>
    </div>
  );
  // “Import sources…” at the top of the Sources tab (slice 7a, item 20)
  const importButton = editable && !searching && importData && (
    <div className="px-2 pt-2.5">
      <button type="button" className={smallButton} data-testid="button-import-sources" onClick={() => setImporting(true)}>
        Import sources…
      </button>
    </div>
  );
  const sourceTree = () => {
    const systems = filterSystems(tree.systems, filter);
    if (!systems.length) return importButton || newTable ? [<div key="import">{importButton}</div>, <div key="new-table">{newTable}</div>] : null;
    return [<div key="import">{importButton}</div>, ...systems.map(({ system: s, total, schemas }) => {
      const key = systemGroup(s.id);
      return (
        <div key={s.id} data-testid="tree-system" data-system-id={s.id}>
          <div className="group/head sticky top-0 z-[2] flex items-center bg-im-surface">
            <GroupHead open={isOpen(shut, key, q)} count={total} dot={<i className="size-2 flex-none rounded-[2px] bg-im-physical" />} onClick={() => fold(key)} testId="tree-system-head">
              {s.name}
              {/* its open changes to resolve (slice 7b, item 22): one element per system */}
              {s.openChanges > 0 && (
                <span
                  className="ml-1 inline-grid h-4 min-w-4 place-items-center rounded-lg bg-im-warn px-1 text-[10.5px] font-semibold text-im-surface"
                  title={`${s.openChanges} change${s.openChanges === 1 ? "" : "s"} to resolve`}
                  data-testid="tree-system-changes"
                >
                  {s.openChanges}
                </span>
              )}
            </GroupHead>
            {/* the system's panel: counts, re-import, changes to resolve and its imports (slice 7a, items 33, 38; 7b) */}
            <button
              type="button"
              className={addClass}
              title={`Open ${s.name}: imports and changes to resolve`}
              aria-label={`Open ${s.name}`}
              data-testid="button-open-system"
              onClick={() => {
                closeLeftOverlay();
                openDetails();
                ui.select({ t: "element", kind: "source_system", id: s.id });
              }}
            >
              <DotsIcon />
            </button>
          </div>
          {isOpen(shut, key, q) &&
            schemas.map(({ name, items }) => {
              const sub = schemaGroup(s.id, name);
              return (
                <div key={name}>
                  <button
                    type="button"
                    className={`sticky top-7 z-[1] flex min-h-target w-full items-center gap-1.5 bg-im-surface py-[5px] pl-[18px] pr-1.5 pb-[3px] text-left font-mono text-[11px] text-im-ink-3 hover:text-im-ink`}
                    aria-expanded={isOpen(shut, sub, q)}
                    data-testid="tree-schema-head"
                    onClick={() => fold(sub)}
                  >
                    <Chevron open={isOpen(shut, sub, q)} />
                    <span>{name}</span>
                    <span className="ml-auto font-sans">{items.length}</span>
                  </button>
                  {isOpen(shut, sub, q) &&
                    items.map(({ item: t, hint }) => (
                      <TreeItem
                        key={t.id}
                        kind="src"
                        name={t.name}
                        hint={hint}
                        meta={t.meta}
                        missing={t.retired ? "retired" : t.missing ? "table" : t.columnsMissing ? "columns" : null}
                        presence={t.presence}
                        dragData={{ target: { sourceTableId: t.id }, rows: t.fields.length }}
                        onClick={() => void open({ sourceTableId: t.id }, t.cardId, t.fields.length)}
                      />
                    ))}
                </div>
              );
            })}
        </div>
      );
    }), <div key="new-table">{newTable}</div>];
  };

  // ---- the Requirements tab (slice 4a) ----
  async function newRequirement() {
    const sent = ui.selectionNow();
    const result = await run(() => createRequirementAction(workspaceId, {}));
    // a selection made while the create was on its way stays, and so do the panel and the focus
    if (!result.ok || !ui.selectMade(sent, { t: "req", id: result.value.requirementId })) return;
    openDetails();
    setNameFocus(requirementNameFocus(result.value.requirementId));
  }
  const newRequirementButton = editable && !searching && (
    <div className="mx-2 my-2.5">
      <button type="button" className={smallButton} data-testid="button-new-requirement" onClick={() => void newRequirement()}>
        New requirement
      </button>
    </div>
  );
  const requirementTree = () => {
    const groups = filterRequirements(tree.requirements, filter);
    if (!groups.length && canvasOnly && !searching) return <p className="p-3 text-im-ink-3" data-testid="text-req-empty">No requirement has a card on this canvas yet.</p>;
    if (!groups.length) {
      if (searching || tree.requirements.length) return null;
      return (
        <>
          <p className="p-3 text-im-ink-3" data-testid="text-req-empty">
            No requirements yet.
          </p>
          {newRequirementButton}
        </>
      );
    }
    return [
      ...groups.map(({ kind, items }) => {
        const key = requirementGroup(kind);
        return (
          <div key={kind} data-testid="tree-req-group" data-kind={kind}>
            <GroupHead open={isOpen(shut, key, q)} count={items.length} dot={<ReqDot />} onClick={() => fold(key)} sticky testId="tree-req-head">
              {KIND_NAMES[kind]}
            </GroupHead>
            {isOpen(shut, key, q) &&
              items.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    openDetails();
                    ui.select({ t: "req", id: r.id });
                  }}
                  // slice 4b-2, item 17 (prototype reqTree): editors drag it onto an element to link it, or onto the canvas
                  draggable={editable || undefined}
                  onDragStart={
                    editable
                      ? (e) => {
                          requirementDrag.current = { requirementId: r.id, key: r.key };
                          e.dataTransfer.setData(REQ_DRAG_TYPE, JSON.stringify({ requirementId: r.id, key: r.key }));
                          e.dataTransfer.effectAllowed = "copy";
                        }
                      : undefined
                  }
                  onDragEnd={editable ? () => (requirementDrag.current = null) : undefined}
                  title={
                    editable
                      ? "Click for details. Drag onto an entity, attribute, mapping, table or column to link it, or onto empty canvas to place its card."
                      : r.presence === "here"
                        ? "Its card is on this canvas. Click for details."
                        : "Click for details."
                  }
                  data-testid="tree-req"
                  data-key={r.key}
                  data-presence={r.presence}
                  className="flex min-h-target w-full items-center gap-2 rounded-md py-[5px] pl-3.5 pr-2 text-left hover:bg-im-hover"
                >
                  {/* its card's presence (slice 4b-2, J; prototype .oncanvas), as the Model tab's items */}
                  <span className={`size-[7px] flex-none rounded-full ${r.presence === "here" ? "bg-im-req" : r.presence === "elsewhere" ? "shadow-[inset_0_0_0_1.5px_var(--im-ink-3)]" : "opacity-0"}`} />
                  <span className="flex flex-none items-center gap-1 text-im-req">
                    <KindIcon kind={r.kind} />
                    <span className="font-mono text-[11.5px]">{r.key}</span>
                  </span>
                  <span className="min-w-0 flex-1 truncate">{r.name}</span>
                  <CoverageBar ok={r.covered} total={r.total} parts={r.parts} testId="bar-req-coverage" />
                  <span className="sr-only">{coverageTitle(r.covered, r.total, r.parts)}</span>
                </button>
              ))}
          </div>
        );
      }),
      <div key="new-requirement">{newRequirementButton}</div>,
    ];
  };

  // ---- a module's dialog from its tab (slice 15d, D11, D13): the inspector's go-to rule, not the tree's place ----
  const [tabDialog, setTabDialog] = useState<string | null>(null);
  const closeTabDialog = useCallback(() => setTabDialog(null), []);
  const cardOfEntity = (entityId: string): string | null => {
    for (const c of tree.concepts) for (const e of c.entities) if (e.id === entityId) return e.cardId;
    for (const t of tree.tabs) for (const sec of t.sections) for (const c of sec.concepts) for (const e of c.entities) if (e.id === entityId) return e.cardId;
    return null;
  };
  const openEntity = (entityId: string) => {
    closeLeftOverlay();
    const cardId = cardOfEntity(entityId);
    if (cardId) {
      ui.select({ t: "card", id: cardId });
      ui.centerOn(cardId);
    } else ui.select({ t: "element", kind: "entity", id: entityId });
    openDetails();
  };
  const openRelationship = (relationshipId: string) => {
    closeLeftOverlay();
    ui.select({ t: "rel", id: relationshipId });
    openDetails();
  };
  const TabDialog = tabDialog ? TAB_DIALOGS[tabDialog] : undefined;

  // ---- a module's tab (slice 15a, B-1; prototype cubeTree): its creates, then each group's entities by concept ----
  // the concept is chosen in a picker under the button (slice 17, D-72; prototype: the Cube tab's anchor)
  function createFromTab(createKey: string, button: HTMLElement) {
    const create = modules.creates.find((c) => c.key === createKey);
    if (!create) return;
    const r = button.getBoundingClientRect();
    pickConcept(
      { x: r.left, y: r.bottom + 4 },
      create.key === "fact" ? "fact" : "dimension",
      tree.concepts,
      (concept) => void createIn(create, { conceptId: concept.id }),
      // slice 21 (D-76): a fact or a dimension in a new concept, one undo step
      (name) => void createIn(create, { newConcept: { name } }),
    );
  }
  async function createIn(create: (typeof modules.creates)[number], into: { conceptId: string } | { newConcept: { name: string } }) {
    const spot = ui.freeSpot();
    const sent = ui.selectionNow();
    const result = await run(() => create.action(workspaceId, { ...into, placement: { canvasId, ...spot, height: newCardHeight(0), frames: ui.frameRefs() } }) as Promise<CreateResult>);
    if (!result.ok) return;
    toast(`Created ${result.value.name} in ${"newConcept" in into ? "the new concept " : ""}${result.value.concept.name}. Type its name now; change the concept in the panel.`);
    const cardId = result.value.canvasItemId;
    // a selection made while the create was on its way stays, and so do the panel and the focus
    if (cardId && ui.selectMade(sent, { t: "card", id: cardId })) {
      openDetails();
      setNameFocus(cardId);
    }
  }
  const moduleTree = (t: TreeTab) => {
    const creates = editable && !searching ? modules.creates.filter((c) => t.creates.includes(c.key)) : [];
    const filtering = searching || canvasOnly || projectOnly;
    const sections = t.sections
      .map((sec) => ({ sec, groups: filterConcepts(sec.concepts, filter).filter((g) => g.items.length > 0) }))
      .filter(({ groups }) => groups.length > 0 || !filtering);
    // slice 15d (D11): a module's dialogs ("Bus matrix"), for every role, not while searching (prototype cubeTree)
    const actions = !searching ? t.actions.filter((a) => TAB_DIALOGS[a.key]) : [];
    if (!sections.length && !creates.length && !actions.length) return null;
    return (
      <>
        {(creates.length > 0 || actions.length > 0) && (
          <div className="flex flex-wrap gap-1.5 px-2.5 pb-0.5 pt-1.5">
            {creates.map((c) => (
              <button key={c.key} type="button" className={smallButton} data-testid={c.testId} onClick={(e) => createFromTab(c.key, e.currentTarget)}>
                {c.button}
              </button>
            ))}
            {actions.map((a) => (
              <button key={a.key} type="button" className={smallButton} title={a.title} data-testid={a.testId} onClick={() => setTabDialog(a.key)}>
                {a.label}
              </button>
            ))}
          </div>
        )}
        {sections.map(({ sec, groups }) => {
          const key = tabSectionGroup(sec.key);
          const opened = isOpen(shut, key, q);
          const count = groups.reduce((n, g) => n + g.items.length, 0);
          return (
            <div key={sec.key} data-testid="tree-tab-section" data-section={sec.key}>
              <GroupHead open={opened} count={filtering ? count : sec.total} dot={<span className={`im-mark ${sec.mark}`} aria-hidden />} onClick={() => fold(key)} sticky testId="tree-section-head">
                {sec.title}
              </GroupHead>
              {opened &&
                (groups.length ? (
                  groups.map(({ concept: c, items }) => {
                    const sub = tabConceptGroup(sec.key, c.id);
                    return (
                      <div key={c.id} data-testid="tree-concept" data-concept-id={c.id}>
                        {/* a concept inside a group, one step in (prototype cubeTree's sub-heads) */}
                        <div className="flex items-center pl-3">
                          <GroupHead open={isOpen(shut, sub, q)} count={items.length} dot={<i className="size-2 flex-none rounded-[2px]" style={{ background: c.color }} />} onClick={() => fold(sub)} testId="tree-concept-head">
                            {c.name}
                          </GroupHead>
                        </div>
                        {isOpen(shut, sub, q) &&
                          items.map(({ item: e, hint, hitId }) => (
                            <TreeItem
                              key={e.id}
                              kind="ent"
                              name={e.name}
                              hint={hint}
                              meta={e.stereotype}
                              presence={e.presence}
                              dragData={{ target: { entityId: e.id }, rows: e.fields.length }}
                              onClick={() => void open({ entityId: e.id }, e.cardId, e.fields.length, hitId)}
                            />
                          ))}
                      </div>
                    );
                  })
                ) : (
                  <div className="py-1 pl-[30px] pr-3 pb-2 text-xs text-im-ink-3" data-testid="text-section-empty">
                    {sec.empty}
                    {editable ? sec.emptyCreate : ""}
                  </div>
                ))}
            </div>
          );
        })}
      </>
    );
  };

  const moduleTab = tree.tabs.find((t) => t.id === tab);
  const content = moduleTab ? moduleTree(moduleTab) : tab === "model" ? modelTree() : tab === "sources" ? sourceTree() : requirementTree();
  const tabIds: string[] = ["model", "sources", "requirements", ...tree.tabs.map((t) => t.id)];

  return (
    <>
      <div className={cn(tabsListVariants({ density: "panel" }), "px-3 pt-2.5")} role="tablist">
        {tabIds.map((t) => {
          const moduleOne = tree.tabs.find((x) => x.id === t);
          return (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              data-testid={`tab-${t}`}
              title={moduleOne?.title}
              onClick={() => setTab(t)}
              // at their natural width, 14 px apart (slice 37, F8): four tabs fit a 264 px panel; more scroll sideways
              className={tabVariants({ density: "panel" })}
            >
              {moduleOne?.name ?? TAB_NAMES[t]}
            </button>
          );
        })}
      </div>
      <div className="relative m-2.5">
        <svg viewBox="0 0 16 16" className="pointer-events-none absolute left-[9px] top-2 size-4 fill-none stroke-im-ink-3 stroke-[1.6]" aria-hidden>
          <circle cx="7" cy="7" r="4.5" />
          <path d="M10.5 10.5l3.5 3.5" />
        </svg>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search names and fields"
          autoComplete="off"
          aria-label="Search names and fields"
          data-testid="input-tree-search"
          className={cn(inputVariants(), "pl-[30px]")}
        />
      </div>
      <label className="mx-3 mb-1.5 flex items-center gap-2 text-xs text-im-ink-2">
        <input type="checkbox" checked={projectOnly} onChange={(e) => onProjectOnly(e.target.checked)} data-testid="check-project-only" />
        Only what this project uses
      </label>
      <div className="mb-1 ml-3 mr-2 flex items-center gap-1">
        <label className="flex items-center gap-2 text-xs text-im-ink-2">
          <input type="checkbox" checked={canvasOnly} onChange={(e) => onCanvasOnly(e.target.checked)} data-testid="check-canvas-only" />
          Only on this canvas
        </label>
        <span className="flex-1" />
        <button type="button" className={barButton} title="Collapse all groups" aria-label="Collapse all groups" data-testid="button-collapse-all" onClick={() => foldAll(true)}>
          <svg viewBox="0 0 16 16" className={barIcon} aria-hidden>
            <path d="M4 6l4-3 4 3M4 13l4-3 4 3" />
          </svg>
        </button>
        <button type="button" className={barButton} title="Expand all groups" aria-label="Expand all groups" data-testid="button-expand-all" onClick={() => foldAll(false)}>
          <svg viewBox="0 0 16 16" className={barIcon} aria-hidden>
            <path d="M4 3l4 3 4-3M4 10l4 3 4-3" />
          </svg>
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-auto px-1.5 pb-4" data-testid="tree">
        {content ?? (
          <p className="p-3 text-im-ink-3">
            {searching ? `Nothing matches “${q}”.` : canvasOnly ? "Nothing of this kind on this canvas yet." : "Nothing here yet."}
          </p>
        )}
      </div>
      {tab !== "requirements" && (
        <div className="border-t border-im-line px-3 py-2.5 text-[11.5px] text-im-ink-3">
          Drag onto the canvas, or click to add. A filled dot means it is on this canvas, a ring means it is on another one.
        </div>
      )}
      {addingTable && <NewSourceTableDialog workspaceId={workspaceId} systems={tree.systems.map((s) => s.name)} onClose={() => setAddingTable(false)} />}
      {TabDialog && <TabDialog workspaceId={workspaceId} openEntity={openEntity} openRelationship={openRelationship} onClose={closeTabDialog} />}
      {importing && importData && <ImportWizard workspaceId={workspaceId} data={importData} onClose={() => setImporting(false)} onImported={imported} />}
      {definingConcept && (
        <RichTextEditDialog
          subtitle="Concept definition"
          title={definingConcept.name}
          html={definingConcept.definitionHtml ?? null}
          text={definingConcept.definitionText ?? null}
          onSave={(html) =>
            saveRow(definingConcept, (v) => setConceptDefinitionAction(workspaceId, { conceptId: definingConcept.id, expectedVersion: v, definition: html }))
          }
          onClose={() => setDefining(null)}
        />
      )}
      {deleting && (
        <DeleteConceptDialog
          workspaceId={workspaceId}
          // every entity of the concept, both levels: a concept with only facts is not empty (slice 15a, Q4)
          concept={{ ...deleting, entities: [...deleting.entities, ...tree.tabs.flatMap((t) => t.sections.flatMap((sec) => sec.concepts.filter((x) => x.id === deleting.id).flatMap((x) => x.entities)))] }}
          others={tree.concepts.filter((c) => c.id !== deleting.id)}
          frames={conceptFrames[deleting.id] ?? 0}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}

// slice 37 (step 3b): the shared look; "+" and "⋯" show on the head's hover, 24 px in a head of at least 28
const addClass = cn(
  iconButtonVariants({ size: "xs" }),
  "mr-1 text-[15px] leading-none text-im-ink-3 opacity-0 hover:text-im-logical focus-visible:opacity-100 group-hover/head:opacity-100 data-[state=open]:opacity-100",
);
const barButton = iconButtonVariants();
const barIcon = "size-4 fill-none stroke-current stroke-[1.6]";
const smallButton = buttonVariants({ size: "sm" });

const Chevron = ({ open }: { open: boolean }) => (
  <svg
    viewBox="0 0 16 16"
    aria-hidden
    className={`size-2.5 flex-none fill-none stroke-current stroke-[1.8] transition-transform duration-100 ${open ? "" : "-rotate-90"}`}
  >
    <path d="M4 6l4 4 4-4" />
  </svg>
);

function GroupHead({
  open,
  count,
  dot,
  children,
  onClick,
  onDoubleClick,
  sticky,
  testId,
  title,
}: {
  open: boolean;
  count: number;
  dot: ReactNode;
  children: ReactNode;
  onClick: () => void;
  onDoubleClick?: () => void;
  sticky?: boolean;
  testId: string;
  /** The browser's tooltip (slice 43: a concept's definition). */
  title?: string;
}) {
  return (
    <button
      type="button"
      aria-expanded={open}
      data-testid={testId}
      title={title}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      className={`flex min-h-target min-w-0 flex-1 items-center gap-[7px] bg-im-surface px-1.5 pb-[5px] pt-2 text-left text-[11.5px] text-im-ink-3 hover:text-im-ink ${sticky ? "sticky top-0 z-[2] w-full" : ""}`}
    >
      <Chevron open={open} />
      {dot}
      <span className="min-w-0 truncate">{children}</span>
      <span className="ml-auto text-[11px] tabular-nums text-im-ink-3">{count}</span>
    </button>
  );
}

const PRESENCE_TITLE: Record<Presence, string> = {
  here: "On this canvas. Click to show it.",
  elsewhere: "On another canvas. Click or drag to add it here too.",
  none: "Click or drag to add to the canvas",
};

/** The tooltip's first sentence for a table missing from source, or with columns missing (slice 7a, item 33). */
const MISSING_TITLE = { table: "Missing from source. ", columns: "Some columns are missing from source. ", retired: "Retired, historical. " } as const;

function TreeItem({
  kind,
  name,
  hint,
  meta,
  missing = null,
  presence,
  dragData,
  onClick,
}: {
  kind: "ent" | "src";
  name: string;
  hint: string | null;
  meta: string;
  missing?: keyof typeof MISSING_TITLE | null;
  presence: Presence;
  dragData: { target: CardTarget; rows: number };
  onClick: () => void;
}) {
  const onDragStart = (e: DragEvent) => {
    e.dataTransfer.setData(CARD_DRAG_TYPE, JSON.stringify({ ...dragData, name }));
    e.dataTransfer.effectAllowed = "copy";
  };
  const dot =
    presence === "here"
      ? kind === "ent"
        ? "bg-im-logical"
        : "bg-im-physical"
      : presence === "elsewhere"
        ? "shadow-[inset_0_0_0_1.5px_var(--im-ink-3)]"
        : "opacity-0";
  return (
    <button
      type="button"
      draggable
      onDragStart={onDragStart}
      onClick={onClick}
      title={`${missing ? MISSING_TITLE[missing] : ""}${PRESENCE_TITLE[presence]}`}
      data-testid="tree-item"
      data-presence={presence}
      data-missing={missing ?? undefined}
      className="flex min-h-target w-full cursor-grab items-center gap-2 rounded-md py-[5px] pl-3.5 pr-2 text-left hover:bg-im-hover"
    >
      <span className={`size-[7px] flex-none rounded-full ${dot}`} />
      <span className="min-w-0 flex-1">
        {/* the strike-through is a class on the name's own span; only a missing mark adds an element (the dot) */}
        <span
          className={`block truncate ${kind === "src" ? "font-mono text-xs" : ""} ${missing === "table" ? "line-through decoration-im-warn" : missing === "retired" ? "text-im-ink-3 line-through decoration-im-ink-3" : ""}`}
        >
          {name}
          {(missing === "table" || missing === "columns") && <span className="ml-1.5 inline-block size-1.5 rounded-full bg-im-warn align-middle" aria-label="missing from source" data-testid="dot-missing" />}
        </span>
        {hint && <span className="block truncate text-[11px] text-im-ink-3">{hint}</span>}
      </span>
      <span className="flex-none text-[11px] text-im-ink-3">{meta}</span>
    </button>
  );
}

/** An inline name field: Enter saves (onDone with the text), Escape cancels (onDone with null). */
function NameInput({
  initial,
  label,
  placeholder,
  saveOnBlur,
  onDone,
}: {
  initial: string;
  label: string;
  placeholder?: string;
  /** Leaving the field saves (rename); otherwise it cancels (new concept). */
  saveOnBlur?: boolean;
  /** A promise of false (a refused rename) lets the field be finished again: it keeps the text (slice 13). */
  onDone: (name: string | null) => void | Promise<boolean>;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const finished = useRef(false);
  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);
  const finish = (name: string | null) => {
    if (finished.current) return;
    finished.current = true;
    const done = onDone(name);
    if (done) void done.then((ok) => !ok && (finished.current = false));
  };
  return (
    <input
      ref={ref}
      defaultValue={initial}
      aria-label={label}
      placeholder={placeholder}
      autoComplete="off"
      data-testid="input-tree-name"
      className={cn(inputVariants({ size: "sm" }), "border-im-logical")}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Enter") finish(e.currentTarget.value);
        else if (e.key === "Escape") finish(null);
      }}
      onBlur={(e) => finish(saveOnBlur ? e.currentTarget.value : null)}
    />
  );
}
