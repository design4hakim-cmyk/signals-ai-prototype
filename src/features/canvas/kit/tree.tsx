import { Children, isValidElement, type HTMLAttributes, type ReactNode } from 'react';
import { FieldAtom } from './atoms';
import { Checkbox, DragHandle, KitButton, Message, MoreButton, AddButton } from './controls';
import { DRAG_TILT, dropStyle, editorRing, type DropState, type EditorState } from './editorRing';
import type { LogicWord } from './data';
import { useEditorMode, useEditorState } from './useEditorState';
import type { Joinable } from './ConditionBlock';

/*
  How blocks hang together (COMPONENTS.md §6–7, atoms-2 §5–6).
    Rows     — a plain stack, no connecting lines (decided 8 Dec)
    LogicGroup — dashed box, ONE node (All of / Any of / None of) on its top edge.
                 Hover/selected: ☐ + node top-left, ⋯ + ⋮⋮ top-right.
                 Logic menu open: only the node is selected; the box stays neutral.
    SectionShell — Entry / Exit. No border and no hover or selected ring (decided 8 Dec):
                 ⋮⋮ shows on hover and turns blue when selected. Keyboard focus still rings.
*/

/* ── Rows ──────────────────────────────────────────────────────── */

export function Rows({ children, insertAt }: { children: ReactNode; /** blue insert line before this row (drag) */ insertAt?: number }) {
  const rows = Children.toArray(children);
  return (
    <div className="flex flex-col gap-2.5">
      {rows.map((row, i) => (
        // data-flip: rows glide to their new place when the tree changes (smart animate)
        <div key={isValidElement(row) ? row.key : i} data-flip={isValidElement(row) && row.key ? String(row.key).replace(/^\.\$/, '') : undefined} className="relative">
          {insertAt === i && <span aria-hidden="true" className="absolute -top-[6px] left-0 h-[2px] w-[260px] rounded-full bg-brand" />}
          {row}
        </div>
      ))}
      {insertAt === rows.length && <span aria-hidden="true" className="h-[2px] w-full max-w-[260px] rounded-full bg-brand" />}
    </div>
  );
}

/* ── Logic group ───────────────────────────────────────────────── */

export interface LogicGroupProps {
  word?: LogicWord;
  children: ReactNode;
  selected?: boolean;
  /** logic menu open: the node is selected, the group stays neutral */
  nodeOpen?: boolean;
  joinable?: Joinable;
  drop?: DropState;
  /** invalid drop: the reason in words */
  dropReason?: string;
  dragging?: boolean;
  force?: EditorState;
  /** app slots: the live logic node (with its menu), ⋯ (with its menu), ⋮⋮ (with drag listeners) */
  nodeSlot?: ReactNode;
  moreSlot?: ReactNode;
  handleSlot?: ReactNode;
  keepControls?: boolean;
  onToggleSelect?: (v: boolean) => void;
  insertAt?: number;
  nodeId?: string;
  /** why it can't join the selection (shown on hover) */
  cantJoinReason?: string;
}

export function LogicGroup({
  word = 'Any of',
  children,
  selected = false,
  nodeOpen = false,
  joinable = 'none',
  drop = 'none',
  dropReason,
  dragging = false,
  force,
  nodeSlot,
  moreSlot,
  handleSlot,
  keepControls = false,
  onToggleSelect,
  insertAt,
  nodeId,
  cantJoinReason,
}: LogicGroupProps) {
  const { state, mode, props } = useEditorState({ ...force, selected: selected || dragging || force?.selected, lifted: dragging });
  const editor = mode === 'editor';
  const engaged = state.inter !== 'default' || !!state.selected;
  return (
    <div className={`inline-flex flex-col gap-1.5 ${joinable === 'cantJoin' ? 'opacity-50' : ''}`} title={joinable === 'cantJoin' ? cantJoinReason : undefined}>
      <div
        data-node-id={nodeId}
        role="group"
        aria-label={`${word} group`}
        tabIndex={0}
        {...props}
        style={{
          boxShadow: drop !== 'none' ? '' : editorRing(state, mode),
          transform: dragging ? DRAG_TILT : undefined,
          ...dropStyle(drop, mode),
        }}
        className="relative mt-3 rounded-block border border-dashed border-group-edge bg-group-bg px-3 pt-5 pb-3 outline-none transition-shadow duration-100"
      >
        {/* top edge: ☐ + node on the left, ⋯ + ⋮⋮ on the right */}
        <div className="absolute -top-3.5 left-2.5 flex items-center gap-1.5 bg-group-bg px-1">
          {editor && (engaged || joinable === 'canJoin') && (
            <Checkbox label={`Select ${word} group`} checked={!!state.selected && !dragging} onChange={onToggleSelect} />
          )}
          {nodeSlot ?? <FieldAtom kind="logic" label={word} open={nodeOpen} />}
        </div>
        {editor && (engaged || keepControls) && !dragging && (
          <div className="absolute -top-3 right-2.5 flex items-center gap-0.5 bg-group-bg px-1">
            {moreSlot ?? <MoreButton label="Group actions" />}
            {handleSlot ?? <DragHandle />}
          </div>
        )}
        <Rows insertAt={insertAt}>{children}</Rows>
      </div>
      {drop === 'invalid' && dropReason && <Message tone="error">{dropReason}</Message>}
    </div>
  );
}

/* ── Section shell: Entry / Exit ───────────────────────────────── */

export interface SectionShellProps {
  side: 'entry' | 'exit';
  /** section root logic, shown only with 2+ conditions */
  word?: LogicWord;
  children?: ReactNode;
  selected?: boolean;
  drop?: DropState;
  force?: EditorState;
  /** app slot: the live root logic node (with its menu) */
  logicSlot?: ReactNode;
  onAdd?: () => void;
  /** e.g. pointer handlers that drag the whole section by its header */
  headerProps?: HTMLAttributes<HTMLDivElement>;
  insertAt?: number;
}

export function SectionShell({ side, word = 'All of', children, selected = false, drop = 'none', force, logicSlot, onAdd, headerProps, insertAt }: SectionShellProps) {
  const { state, mode, props } = useEditorState({ ...force, selected: selected || force?.selected });
  const rows = Children.toArray(children);
  const title = side === 'entry' ? 'Entry' : 'Exit';
  const editor = useEditorMode() === 'editor';
  return (
    <section
      aria-label={`${title} conditions`}
      tabIndex={0}
      {...props}
      style={{ boxShadow: drop !== 'none' ? '' : editorRing({ focused: state.focused }, mode), ...dropStyle(drop, mode) }}
      // empty: as wide as a new condition, so adding the first one doesn't push Exit
      className={`group/section inline-flex ${rows.length ? '' : 'min-w-[346px]'} flex-col gap-3 rounded-card px-5 py-4 outline-none transition-shadow duration-100`}
    >
      <div {...headerProps} className={`relative ${headerProps?.className ?? ''}`}>
        {/* ⋮⋮ sits in the left margin, so the title lines up with the blocks. Shows on hover, focus or selection. */}
        {editor && (
          <svg
            width="12"
            height="14"
            viewBox="0 0 12 14"
            aria-hidden="true"
            className={`absolute top-1/2 -left-4 -translate-y-1/2 transition-opacity ${
              state.selected ? 'text-brand' : `text-text-subtle group-hover/section:opacity-100 group-focus-visible/section:opacity-100 ${state.inter === 'hover' ? '' : 'opacity-0'}`
            }`}
          >
            {[3, 7, 11].flatMap((y) => [3, 9].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.4" fill="currentColor" />))}
          </svg>
        )}
        <h3 className="m-0 text-title font-semibold">{title}</h3>
      </div>
      {rows.length > 0 && (
        <div className="flex flex-col items-start gap-2.5">
          {rows.length >= 2 && (logicSlot ?? <FieldAtom kind="logic" label={word} />)}
          <Rows insertAt={insertAt}>{rows}</Rows>
        </div>
      )}
      {drop === 'valid' && (
        <div className="flex h-9 items-center self-start rounded-block border border-dashed border-brand bg-surface px-3 text-label font-medium text-brand-text">
          Drop here to add it to {title}
        </div>
      )}
      {editor && (
        <div className="flex">
          {rows.length > 0 ? (
            <AddButton label={`Add ${title.toLowerCase()} condition`} onClick={onAdd} />
          ) : (
            <KitButton variant="outlined" onClick={onAdd}>+ Add {title} Condition</KitButton>
          )}
        </div>
      )}
    </section>
  );
}

/* ── Selection bar and toast (white, same surface as popovers — no dark bars) ── */

export interface SelectionBarProps {
  count: number;
  onGroup?: (w: LogicWord) => void;
  onDuplicate?: () => void;
  onDelete?: () => void;
  onClear?: () => void;
  /** grouping would go past 2 levels */
  groupBlocked?: string;
}

export function SelectionBar({ count, onGroup, onDuplicate, onDelete, onClear, groupBlocked }: SelectionBarProps) {
  const canGroup = count >= 2 && !groupBlocked;
  return (
    <div role="toolbar" aria-label="Selection" className="inline-flex items-center gap-1 rounded-block border border-border-control bg-surface py-1.5 pr-1.5 pl-3 text-body whitespace-nowrap shadow-surface">
      <span className="font-medium">{count} selected</span>
      <span className="mx-1.5 h-4 w-px bg-border-control" />
      <span className="mr-1 text-hint text-text-tertiary">Group as</span>
      {(['All of', 'Any of', 'None of'] as const).map((w) => (
        <KitButton key={w} variant="secondary" disabled={!canGroup} onClick={() => onGroup?.(w)}>{w}</KitButton>
      ))}
      {!canGroup && <span className="ml-1 text-hint text-text-subtle">{groupBlocked ?? 'Tick one more to group'}</span>}
      <span className="mx-1.5 h-4 w-px bg-border-control" />
      <KitButton variant="tertiary" onClick={onDuplicate}>Duplicate</KitButton>
      <KitButton variant="destructive" onClick={onDelete}>Delete</KitButton>
      <button type="button" aria-label="Clear selection" onClick={onClear} className="flex size-7 items-center justify-center rounded-chip text-text-tertiary hover:bg-surface-selected">✕</button>
    </div>
  );
}

/** Toast: [✦ for Copilot · </> after your own Run] + text + Undo as a secondary button (FIXES.md 7). */
export function CanvasToast({ text, onUndo, icon }: { text: string; onUndo?: () => void; icon?: 'ai' | 'code' }) {
  return (
    <div role="status" className="inline-flex items-center gap-3 rounded-block border border-border-control bg-surface py-1.5 pr-1.5 pl-3 text-body whitespace-nowrap shadow-surface">
      {icon === 'ai' && (
        <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true" className="-mr-1 shrink-0 fill-ai">
          <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" />
        </svg>
      )}
      {icon === 'code' && <span aria-hidden="true" className="-mr-1 font-mono text-[11px] font-semibold text-text-secondary">&lt;/&gt;</span>}
      {text}
      {onUndo !== undefined && <KitButton variant="secondary" className="!h-7 !px-3 font-medium" onClick={onUndo}>Undo</KitButton>}
    </div>
  );
}
