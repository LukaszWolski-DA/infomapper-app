"use client";

// The top bar as in the prototype: brand, Organization ▾ / Workspace ▾ / Project ▾ switchers and the user indicator.
// Slice 38 (S38-02, DS3.1): the canvas's controls are in its toolbar; the bar keeps the path, the working context and
// Undo and Redo (`tools`), the save pair, the panels' toggles and the account. With that room the switchers are up to
// 280 px wide (240 px up to 1,500 px, the prototype's `.bar .projbtn`), so no name in the path is cut to a few letters
// at 1,280 and 1,440 px; a long name ends with an ellipsis, the full name in the menu. The window steps left are the
// brand (up to 1,600 px), the user's role (up to 1,500 px) and the narrow one (up to 1,000 px), each a class on the
// element itself (AD-24 rule 4: nothing on the page or its grid). Pages with side panels get the buttons that show and
// hide them at the bar's two ends (slice 5a, prototype #tLeft, #tRight).

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { Fragment, useCallback, useEffect, useState, type ReactNode } from "react";
import type { DocLanguage } from "@/domain/types";
import { DOC_LANGUAGE_LABEL, DOC_LANGUAGE_OPTIONS, DOC_LANGUAGE_SHORT } from "@/ui/doc-languages";
import { cn } from "@/ui/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/ui/components/dropdown-menu";
import { createProjectAction, createWorkspaceAction } from "../_actions/workspace";
import { useAction } from "./use-action";
import { ThemeChoice } from "./theme-choice";
import { AccessTokensDialog, TOKEN_TEXTS } from "./access-tokens";
import { AskAgentButton } from "./ask-agent-button";
import { ChangePasswordDialog } from "./change-password";
import { signOutHere } from "./sign-out";
import type { ActionResult } from "../_lib/run-command";
import type { ShellData } from "../_lib/shell";
import type { Trail } from "./breadcrumbs";
import { OPEN_PARAM, OPEN_TOKENS, projectHref, START_PAGE_HREF, workspaceHref } from "../_lib/paths";
import { ROLE_CAN, ROLE_LABEL } from "../_lib/roles";
import { NewOrganizationDialog } from "./new-organization-dialog";
import { OrganizationSettingsDialog } from "./organization-settings";
import { ORGANIZATION_SETTINGS_TEXTS, SETTINGS_PARAM, SETTINGS_VALUE } from "@/compose/organization-settings";
import { SavePair } from "./save-indicator";
import { PanelToggle } from "./side-panels";
import { Segmented } from "@/ui/components/segmented";
import { inputVariants } from "@/ui/components/input";
import { MENU_CONTENT, MENU_ITEM, MENU_LABEL, MENU_SEPARATOR } from "@/ui/components/menu";
import { toolButtonVariants } from "@/ui/components/tool-button";
import { iconButtonVariants } from "@/ui/components/icon-button";
import { chipVariants } from "@/ui/components/chip";
import { useToast } from "@/ui/components/toast";
import { EXAMPLE_WINDOW_TEXTS, openExampleWindow } from "@/ui/example-window";
import { openHelp } from "@/ui/help-store";

/**
 * `savePair`: the save indicator and the server badge (slice 30), before the details panel's button, else before the
 * user indicator; off on a page that draws them in a bar of its own (the document editor, F16).
 */
export function TopBar({
  shell,
  tools,
  panelToggles = false,
  savePair = true,
  trail,
}: {
  shell: ShellData;
  tools?: ReactNode;
  panelToggles?: boolean;
  savePair?: boolean;
  /** Slice 49 (B7): a workspace page's own parts after the workspace (Documentation › the document). */
  trail?: Trail;
}) {
  // slice 49 (S49-04, B8): one path, ending where the person is; on a workspace's own pages it ends at the workspace (or
  // its trail), without a project and without the project switcher
  const onWorkspace = shell.page === "workspace";
  return (
    <header
      data-testid="bar-top"
      className="flex h-12 min-w-0 flex-none items-center gap-2.5 overflow-hidden border-b border-im-line bg-im-surface px-2.5 max-[1301px]:gap-1.5 max-[1001px]:px-1.5"
    >
      {panelToggles && <PanelToggle side="left" />}
      {/* slice 30: hidden up to 1,600 px, as the prototype, to make room for the save pair */}
      <div className="mr-1.5 whitespace-nowrap max-[1601px]:hidden">
        <b className="text-sm font-semibold">InfoMapper</b>
      </div>
      {/* slice 39 (S39-01, C6): back to the start page, on the phone too; since slice 54 (D-P1 (b)) for everyone signed in,
          never in the example's window. A fixed 28 px: the working context's label gives the room first, then the switchers */}
      {shell.allApps && <AllApps />}
      {/* slice 48 (step 2c): in the help's example window the path has no menus, so nothing leads to the person's work; the mark from
          1,202 px (the window opens 1,400 px wide), giving way first */}
      {shell.example ? <PathName testId="path-organization">{shell.organization.name}</PathName> : <OrganizationSwitcher shell={shell} />}
      <PathSep />
      {shell.example ? <PathName testId="path-workspace">{shell.workspace.name}</PathName> : <WorkspaceSwitcher shell={shell} />}
      {!onWorkspace && (
        <>
          <PathSep />
          <ProjectSwitcher shell={shell} />
        </>
      )}
      {onWorkspace &&
        trail?.map((part, i) => (
          <Fragment key={part.href + i}>
            <PathSep />
            <Link
              href={part.href}
              title={part.label}
              data-testid="path-trail"
              aria-current={i === trail.length - 1 ? "page" : undefined}
              className="min-w-[56px] max-w-[280px] flex-initial truncate rounded-md px-2 py-1 text-sm font-medium hover:bg-im-hover max-[1501px]:max-w-[240px] max-[1501px]:px-1.5 max-[1001px]:min-w-[44px]"
            >
              {part.label}
            </Link>
          </Fragment>
        ))}
      {shell.example && (
        <span data-testid="mark-example" title={EXAMPLE_WINDOW_TEXTS.markTitle} className={cn(chipVariants({ tone: "sel" }), "ml-1 block min-w-[72px] shrink-[20] truncate leading-[22px] max-[1201px]:hidden")}>
          {EXAMPLE_WINDOW_TEXTS.mark}
        </span>
      )}
      <div className="flex-1" />
      {/* slice 54 (Łukasz's (B), D-90's note): the working context's label gives way first, down to its 40 px (slice 16,
          item 5), so a long organization name keeps 180 px at 1,280 px beside "All apps"; then the switchers' names
          shorten, so nothing is cut off from 800 to 2,560 px. The tools' large shrink weight takes the room from the label
          before the switchers (slice 38 had it the other way round) */}
      {/* slice 70: with a context on, the tools stop at their least width (Undo, Redo and the label's 40 px), and the
          switchers give the rest: with «Ask the agent» there was no room left for both at 800 px. At 1,280 px the bar's
          smaller gaps (up to 1,300 px, before up to 1,000) leave a long organization name its 180 px */}
      {/* the phone (slice 38, S38-06): up to 600 px the bar keeps the toggles, the path and the account */}
      {tools && <div data-testid="bar-tools" className="flex min-w-0 shrink-[1000] items-center gap-2 has-[[aria-pressed=true]]:min-w-[134px] max-[1001px]:has-[[aria-pressed=true]]:min-w-[122px] max-[1001px]:gap-1 max-[601px]:hidden">{tools}</div>}
      {savePair && (
        <span className="contents max-[601px]:hidden">
          <SavePair server={shell.server} />
        </span>
      )}
      {/* slice 70 (D-S6): the chat about this workspace's model, only while this server lets agents read */}
      {shell.agentRead && <AskAgentButton workspaceId={shell.workspace.id} personId={shell.user.id} />}
      <HelpButton />
      {panelToggles && <PanelToggle side="right" />}
      <UserIndicator shell={shell} />
    </header>
  );
}

/** "All apps" (slice 39): the prototype's four squares, a link to the start page (slice 54: for everyone, `?to=apps`). */
export function AllApps() {
  return (
    <Link href={START_PAGE_HREF} data-testid="button-all-apps" aria-label="All apps" title="All apps" className={cn(iconButtonVariants(), "flex-none hover:bg-im-hover hover:text-im-ink")}>
      <svg viewBox="0 0 16 16" className="size-4 fill-none stroke-current stroke-[1.4]" aria-hidden>
        <rect x="2" y="2" width="4.5" height="4.5" rx="1" />
        <rect x="9.5" y="2" width="4.5" height="4.5" rx="1" />
        <rect x="2" y="9.5" width="4.5" height="4.5" rx="1" />
        <rect x="9.5" y="9.5" width="4.5" height="4.5" rx="1" />
      </svg>
    </Link>
  );
}

const PathSep = () => <span className="-mx-0.5 text-im-ink-3 max-[1001px]:hidden">/</span>;

/** A name in the path without a menu (slice 48: the help's example window), as wide as a switcher's. */
function PathName({ testId, children }: { testId: string; children: string }) {
  return (
    <span data-testid={testId} title={children} className="min-w-[56px] max-w-[280px] flex-initial truncate px-2 text-sm font-medium max-[1501px]:max-w-[240px] max-[1501px]:px-1.5 max-[1001px]:min-w-[44px]">
      {children}
    </span>
  );
}

/** "Help" (slice 48, step 3a): the help over the page, on its first topic; the word hidden up to 1,500 px. */
function HelpButton() {
  return (
    <button type="button" onClick={() => openHelp()} data-testid="button-help" title={HELP_BUTTON_TITLE} aria-label="Help" className={cn(toolButtonVariants(), "flex-none gap-1.5 px-1.5")}>
      <svg viewBox="0 0 16 16" className="size-4 fill-none stroke-current stroke-[1.4] [stroke-linecap:round]" aria-hidden>
        <circle cx="8" cy="8" r="6.2" />
        <path d="M6.3 6.2a1.8 1.8 0 113 1.4c-.7.5-1.3.9-1.3 1.8M8 11.3v.2" />
      </svg>
      <span className="max-[1501px]:hidden">Help</span>
    </button>
  );
}
const HELP_BUTTON_TITLE = "Help and examples: the app's terms with a worked example";

/** "Help and examples" (slice 48, step 3a) in the workspace menu: the help on its first topic. */
function HelpMenuItem() {
  return (
    <DropdownMenuItem className={itemClass} data-testid="menu-item-help" onSelect={() => openHelp()}>
      Help and examples
    </DropdownMenuItem>
  );
}

/** "Open the example" (slice 48, step 2c): the help's example in its own window, never in this one. */
function OpenExampleItem({ href }: { href: string }) {
  const toast = useToast();
  return (
    <DropdownMenuItem className={itemClass} data-testid="menu-item-open-example" onSelect={() => openExampleWindow(href, toast)}>
      <span className="min-w-0 flex-1 truncate">{EXAMPLE_WINDOW_TEXTS.openExample}</span>
      <kbd className="text-[12px] font-normal text-im-ink-3">{EXAMPLE_WINDOW_TEXTS.newWindow}</kbd>
    </DropdownMenuItem>
  );
}

/** A switcher: its name cut with an ellipsis when long; the full name starts its title (slice 38). */
function SwitcherButton({ testId, title, children }: { testId: string; title: string; children: ReactNode }) {
  return (
    <DropdownMenuTrigger
      data-testid={testId}
      title={title}
      className={cn(toolButtonVariants(), "min-w-[56px] max-w-[280px] flex-initial px-2 font-medium max-[1501px]:max-w-[240px] max-[1501px]:px-1.5 max-[1001px]:min-w-[44px]")}
    >
      <span className="min-w-0 truncate">{children}</span>
      <svg viewBox="0 0 16 16" className="size-3 flex-none fill-none stroke-current stroke-[1.6]" aria-hidden>
        <path d="M4.5 6.5L8 10l3.5-3.5" />
      </svg>
    </DropdownMenuTrigger>
  );
}

// slice 37 (step 4): the menus' shared look (menu.ts)
const menuClass = cn("min-w-[230px] max-w-[300px]", MENU_CONTENT);
const sectionClass = cn(MENU_LABEL, "truncate");
const itemClass = cn(MENU_ITEM, "justify-between gap-4");

function MenuLink({
  href,
  current,
  hint,
  locked,
  testId,
  children,
}: {
  href: string;
  current?: boolean;
  hint?: string;
  /** An organization not yet unlocked in this session: its page asks for the password (slice 8, item 5, F15). */
  locked?: boolean;
  testId?: string;
  children: ReactNode;
}) {
  return (
    <DropdownMenuItem asChild className={itemClass}>
      <Link href={href} data-testid={testId} aria-current={current ? "true" : undefined} data-locked={locked ? "true" : undefined}>
        <span className="truncate">{children}</span>
        <span className="flex items-center gap-2">
          {locked && (
            <span title="Asks for the password once" aria-label="Asks for the password once" data-testid="icon-locked" className="text-im-ink-3">
              <Lock className="size-3" aria-hidden />
            </span>
          )}
          {hint && <kbd className="text-[12px] font-normal text-im-ink-3">{hint}</kbd>}
          {current && <span className="font-semibold text-im-logical">✓</span>}
        </span>
      </Link>
    </DropdownMenuItem>
  );
}

function OrganizationSwitcher({ shell }: { shell: ShellData }) {
  const [creating, setCreating] = useState(false);
  // slice 44 (S44-03): "Organization settings…", for the organization's owners and admins while a section is shown
  const [settings, setSettings] = useState(false);
  const hasSettings = shell.organizationSettings.length > 0;
  // InfoCatalog's "Change in organization settings" arrives with `?settings=organization`: the dialog opens once and the
  // parameter leaves the address before anything is saved
  // (React's development mode runs an effect twice: both the address's change and the opening wait for the timer, so the
  // second run finds the parameter still there)
  useEffect(() => {
    if (new URL(window.location.href).searchParams.get(SETTINGS_PARAM) !== SETTINGS_VALUE) return;
    const t = window.setTimeout(() => {
      const url = new URL(window.location.href);
      url.searchParams.delete(SETTINGS_PARAM);
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
      if (hasSettings) setSettings(true);
    });
    return () => window.clearTimeout(t);
  }, [hasSettings]);
  return (
    <>
      <DropdownMenu>
        <SwitcherButton testId="switcher-organization" title={`${shell.organization.name}: switch organization`}>
          {shell.organization.name}
        </SwitcherButton>
        <DropdownMenuContent align="start" className={menuClass}>
          <DropdownMenuLabel className={sectionClass}>Organizations</DropdownMenuLabel>
          {shell.organizations.map((o) =>
            o.firstWorkspaceId ? (
              <MenuLink
                key={o.id}
                href={workspaceHref(o.firstWorkspaceId)}
                current={o.id === shell.organization.id}
                hint={o.guest ? "guest" : `${o.workspaceCount} workspace${o.workspaceCount === 1 ? "" : "s"}`}
                locked={o.locked}
                testId="menu-item-organization"
              >
                {o.name}
              </MenuLink>
            ) : null,
          )}
          {hasSettings && (
            <>
              <DropdownMenuSeparator className={MENU_SEPARATOR} />
              <DropdownMenuItem className={itemClass} data-testid="menu-item-organization-settings" onSelect={() => setSettings(true)}>
                <span className="min-w-0 flex-1 truncate">{ORGANIZATION_SETTINGS_TEXTS.menu}</span>
                <kbd className="max-w-[45%] truncate text-[12px] font-normal text-im-ink-3">{shell.organization.name}</kbd>
              </DropdownMenuItem>
            </>
          )}
          {/* slice 29 (DB10), slice 30: no new organization online; scripts make them there until the people slice */}
          {shell.server.kind === "local" && (
            <>
              <DropdownMenuSeparator className={MENU_SEPARATOR} />
              <DropdownMenuItem className={itemClass} data-testid="menu-item-new-organization" onSelect={() => setCreating(true)}>
                New organization…
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {creating && <NewOrganizationDialog onClose={() => setCreating(false)} />}
      {settings && hasSettings && (
        <OrganizationSettingsDialog organization={shell.organization} workspaceId={shell.workspace.id} sections={shell.organizationSettings} onClose={() => setSettings(false)} />
      )}
    </>
  );
}

function WorkspaceSwitcher({ shell }: { shell: ShellData }) {
  return (
    <DropdownMenu>
      <SwitcherButton
        testId="switcher-workspace"
        title={`${shell.workspace.name}: switch workspace, open the workspace home or create a workspace`}
      >
        {shell.workspace.name}
      </SwitcherButton>
      <DropdownMenuContent align="start" className={menuClass}>
        <DropdownMenuLabel className={sectionClass}>Workspaces in {shell.organization.name}</DropdownMenuLabel>
        {shell.workspaces.map((w) => (
          <MenuLink
            key={w.id}
            href={workspaceHref(w.id)}
            current={w.id === shell.workspace.id}
            hint={w.archived ? "archived" : ROLE_LABEL[w.role]}
            testId="menu-item-workspace"
          >
            {w.name}
          </MenuLink>
        ))}
        <DropdownMenuSeparator className={MENU_SEPARATOR} />
        <MenuLink href={workspaceHref(shell.workspace.id)}>Workspace home</MenuLink>
        <HelpMenuItem />
        {shell.exampleHref && <OpenExampleItem href={shell.exampleHref} />}
        {shell.canCreateWorkspace && (
          <NewWorkspaceField organizationId={shell.organization.id} />
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ProjectSwitcher({ shell }: { shell: ShellData }) {
  const { workspace, project, projects } = shell;
  return (
    <DropdownMenu>
      <SwitcherButton testId="switcher-project" title={`${project?.name ?? "Project"}: switch project, open the project home or create a project`}>
        {project?.name ?? "Project"}
      </SwitcherButton>
      <DropdownMenuContent align="start" className={menuClass}>
        <DropdownMenuLabel className={sectionClass}>Projects</DropdownMenuLabel>
        {projects.map((p) => (
          <MenuLink
            key={p.id}
            href={projectHref(workspace.id, p.id)}
            current={p.id === project?.id}
            hint={`${p.canvasCount} canvas${p.canvasCount === 1 ? "" : "es"}`}
            testId="menu-item-project"
          >
            {p.name}
          </MenuLink>
        ))}
        {project && (
          <>
            <DropdownMenuSeparator className={MENU_SEPARATOR} />
            <MenuLink href={projectHref(workspace.id, project.id)}>Project home</MenuLink>
          </>
        )}
        {shell.canCreateProject && (
          <NameThenEnter
            testId="input-new-project"
            placeholder="New project name, then Enter"
            create={(name) => createProjectAction({ workspaceId: workspace.id, name })}
            success={(name) => `Created the project ${name}.`}
          />
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** "Name, then Enter" field at the bottom of a switcher menu: creates the thing and opens it. */
/**
 * "New workspace" with its documentation language (slice 23, F1: a deliberate difference from the prototype, whose field
 * takes a name only): the built-in classifications get their names and definitions in it; English by default.
 */
function NewWorkspaceField({ organizationId }: { organizationId: string }) {
  const [language, setLanguage] = useState<DocLanguage>("en");
  return (
    <div className="flex items-center gap-1 pr-1.5">
      <NameThenEnter
        testId="input-new-workspace"
        className="mb-0.5 ml-1.5 mt-1 min-w-0 flex-1"
        placeholder="New workspace, press Enter"
        create={(name) => createWorkspaceAction({ organizationId, name, docLanguage: language })}
        success={(name) => `Created the workspace ${name}.`}
      />
      {/* slice 49 (T2): three short segments, the full name as each one's title; the menu's type-ahead and arrow keys
          stay out of them */}
      <div className="mb-0.5 mt-1 flex-none" onKeyDown={(e) => e.stopPropagation()}>
        <Segmented
          testId="seg-new-workspace-language"
          ariaLabel={DOC_LANGUAGE_LABEL}
          value={language}
          onChange={setLanguage}
          options={DOC_LANGUAGE_SHORT}
          titles={Object.fromEntries(DOC_LANGUAGE_OPTIONS)}
        />
      </div>
    </div>
  );
}

function NameThenEnter({
  testId,
  placeholder,
  create,
  success,
  className = "mx-1.5 mb-0.5 mt-1 w-[calc(100%-12px)]",
}: {
  className?: string;
  testId: string;
  placeholder: string;
  create: (name: string) => Promise<ActionResult<{ href: string }>>;
  success: (name: string) => string;
}) {
  const { run, pending } = useAction();
  const router = useRouter();
  return (
    <input
      data-testid={testId}
      placeholder={placeholder}
      autoComplete="off"
      spellCheck={false}
      disabled={pending}
      className={cn(inputVariants({ size: "sm" }), className)}
      onKeyDown={async (e) => {
        e.stopPropagation(); // keep the menu's type-ahead out of the field
        const name = e.currentTarget.value.trim();
        if (e.key !== "Enter" || !name) return;
        const result = await run(() => create(name), success(name));
        if (result.ok) router.push(result.value.href);
      }}
    />
  );
}

/** Initials, role and colour by what the role allows: neutral, amber (review) or red (read-only or archived). */
function UserIndicator({ shell }: { shell: ShellData }) {
  const { user, workspace, role, guest, standing, agentRead } = shell;
  const initials = user.name
    .split(/\s+/)
    .filter(Boolean)
    .map((x) => x[0]!)
    .join("")
    .slice(0, 2)
    .toUpperCase();
  // slice 29 (Q5, L5): a server that takes no writes says so, not "Archived"
  const label = workspace.archived ? "Archived" : ROLE_LABEL[role] + (guest ? " · guest" : "");
  const guestFrom = user.homeOrganizations.join(", ");
  // slice 33 (PT4): "Change password…" online only, a dialog of its own outside the menu
  const [changingPassword, setChangingPassword] = useState(false);
  // slice 65: «Access tokens…», the same way
  const [tokens, setTokens] = useState(false);
  const closeTokens = useCallback(() => setTokens(false), []);
  // slice 70: `?open=access-tokens` opens them once (the chat's «Use your own AI tool»), as `?settings=organization` its dialog
  useEffect(() => {
    if (new URL(window.location.href).searchParams.get(OPEN_PARAM) !== OPEN_TOKENS) return;
    const t = window.setTimeout(() => {
      const url = new URL(window.location.href);
      url.searchParams.delete(OPEN_PARAM);
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
      if (agentRead) setTokens(true);
    });
    return () => window.clearTimeout(t);
  }, [agentRead]);
  const title = `${user.name}: ${workspace.archived ? "this workspace is archived (read-only)" : `${ROLE_LABEL[role]} in ${workspace.name}`}${guest ? `, guest from ${guestFrom}` : ""}`;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        data-testid="indicator-user"
        data-standing={standing}
        title={title}
        className={cn(
          "ml-1 inline-flex h-control-bar flex-none items-center gap-1.5 rounded-full py-0 pl-[3px] pr-2 outline-none hover:shadow-[0_0_0_1px_var(--im-line)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-im-logical",
          standing === "full" && "bg-im-hover text-im-ink-2 hover:text-im-ink",
          standing === "review" && "bg-im-review-soft text-im-review",
          standing === "none" && "bg-im-warn-soft text-im-warn",
        )}
      >
        <span
          className={cn(
            "grid size-6 place-items-center rounded-full text-[12px] font-semibold text-white",
            standing === "full" && "bg-im-logical",
            standing === "review" && "bg-im-review-strong",
            standing === "none" && "bg-im-warn",
          )}
        >
          {initials}
        </span>
        <span data-testid="indicator-user-role" className="whitespace-nowrap text-xs font-medium max-[1501px]:hidden">
          {label}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={menuClass} data-testid="menu-user">
        <div className="mb-1 border-b border-im-line px-2.5 pb-2 pt-1">
          <b className="block text-[13px] font-semibold">{user.name}</b>
          <span className="text-xs text-im-ink-3">{user.email}</span>
        </div>
        <div data-testid="menu-user-role" className="max-w-[280px] px-2.5 py-1.5 text-[12.5px] leading-[1.45]">
          In <b className="font-semibold">{workspace.name}</b> you are <b className="font-semibold">{ROLE_LABEL[role]}</b>
          {guest ? (
            <>
              , a guest from {guestFrom}
            </>
          ) : null}
          .<br />
          {workspace.archived ? "The workspace is archived, so everything is read-only." : ROLE_CAN[role]}
        </div>
        <DropdownMenuSeparator className={MENU_SEPARATOR} />
        <MenuLink href={workspaceHref(workspace.id, "people")}>People and roles</MenuLink>
        <MenuLink href={workspaceHref(workspace.id)}>Workspace home</MenuLink>
        <DropdownMenuSeparator className={MENU_SEPARATOR} />
        {/* slice 32 (D-85): Light, Dark or System */}
        <ThemeChoice headingClass={sectionClass} />
        <DropdownMenuSeparator className={MENU_SEPARATOR} />
        {shell.server.kind === "online" && (
          <DropdownMenuItem asChild className={itemClass} onSelect={() => setChangingPassword(true)}>
            <button type="button" data-testid="button-change-password" className="w-full">
              Change password…
            </button>
          </DropdownMenuItem>
        )}
        {/* slice 65 (step 3b): only while this server lets agents read */}
        {agentRead && (
          <DropdownMenuItem asChild className={itemClass} onSelect={() => setTokens(true)}>
            <button type="button" data-testid="button-access-tokens" className="w-full">
              {TOKEN_TEXTS.menuItem}
            </button>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem asChild className={itemClass}>
          <button type="button" data-testid="button-sign-out" className="w-full" onClick={() => void signOutHere(user.id)}>
            Sign out
          </button>
        </DropdownMenuItem>
      </DropdownMenuContent>
      {changingPassword && <ChangePasswordDialog email={user.email} onClose={() => setChangingPassword(false)} />}
      {tokens && <AccessTokensDialog workspaceId={workspace.id} onClose={closeTokens} />}
    </DropdownMenu>
  );
}
