import { useLayoutEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { ChangedDot, Checkbox, CopilotBadge, DragHandle, Message, MoreButton } from './controls';
import { DRAG_TILT, editorRing, type EditorState } from './editorRing';
import { useEditorState } from './useEditorState';

/*
  Condition block (COMPONENTS.md §5, atoms-2 §4).
  Own look: white card · 1px border · radius 10 · padding 6 · gap 6.
    copilot  = violet fill + border + ✦ (stays in every editor state)
    error    = red fill + border + the message under the block
    disabled = grey, no editor layer
    dragSource = faded, dashed grey, no ring (the copy you move is `dragging`)
  Controls on hover, press or selection: ☐ ⋯ ⋮⋮ float OUTSIDE the block (decided 8 Dec), so a
  block never changes width on hover and Exit never jumps. Right side first, then left, then top edge.
  Editing a field: only that field gets the selected ring — the block doesn't change.
*/

export type BlockLook = 'normal' | 'error' | 'copilot' | 'disabled' | 'dragSource' | 'ghost' | 'removing';

/** While some blocks are ticked: can this one join? (behaviour §2 "Select and group") */
export type Joinable = 'none' | 'canJoin' | 'cantJoin';

const OWN: Record<BlockLook, string> = {
  normal: 'bg-surface border-border-control',
  error: 'bg-error-bg border-error',
  copilot: 'bg-copilot-bg border-copilot-border',
  disabled: 'bg-disabled-bg border-disabled-border',
  dragSource: 'bg-disabled-bg border-dashed border-border-dashed opacity-50',
  // design/copilot · Canvas states
  ghost: 'bg-surface border-dashed border-ai-border opacity-85',
  removing: 'bg-sell-tint border-dashed border-sell text-sell-text opacity-80',
};

/** Room the floating ☐ ⋯ ⋮⋮ need beside a block. The Entry–Exit safe distance is built on it. */
export const CONTROLS_WIDTH = 84;
type Place = 'right' | 'left' | 'top';
const PLACE: Record<Place, string> = {
  // the padding bridges the gap, so the pointer can travel from the block to the controls
  right: 'left-full top-1/2 -translate-y-1/2 pl-1.5',
  left: 'right-full top-1/2 -translate-y-1/2 pr-1.5',
  top: 'right-2 -top-5',
};

export interface ConditionBlockProps {
  look?: BlockLook;
  /** the field atoms, left to right */
  children: ReactNode;
  selected?: boolean;
  changed?: boolean;
  joinable?: Joinable;
  /** the moving copy while dragging */
  dragging?: boolean;
  error?: string;
  /** Storybook: force hover / pressed / focused */
  force?: EditorState;
  onToggleSelect?: (v: boolean) => void;
  label?: string;
  /** app: the live ⋯ (with its menu) and ⋮⋮ (with drag listeners); stories use the plain ones */
  moreSlot?: ReactNode;
  handleSlot?: ReactNode;
  /** keep ⋯ and ⋮⋮ visible, e.g. while the ⋯ menu is open */
  keepControls?: boolean;
  nodeId?: string;
  blockRef?: Ref<HTMLDivElement>;
  /** Copilot: its card row is hovered, so show this block's hover ring */
  linked?: boolean;
  /** Copilot wants to change this block (dashed blue outline until Apply) */
  pendingChange?: boolean;
  /** a Pine Script Run just changed it: one soft glow */
  glow?: boolean;
}

export function ConditionBlock({
  look = 'normal',
  children,
  selected = false,
  changed = false,
  joinable = 'none',
  dragging = false,
  error,
  force,
  onToggleSelect,
  label = 'Condition',
  moreSlot,
  handleSlot,
  keepControls = false,
  nodeId,
  blockRef,
  linked = false,
  pendingChange = false,
  glow = false,
}: ConditionBlockProps) {
  const disabled = look === 'disabled';
  const source = look === 'dragSource' || look === 'ghost';
  const { state, mode, props } = useEditorState({ ...force, inter: force?.inter ?? (linked ? 'hover' : undefined), selected: selected || dragging || force?.selected, lifted: dragging }, disabled || source);
  const editor = mode === 'editor' && !disabled && !source;
  const engaged = state.inter !== 'default' || !!state.selected;
  // Which side has room on screen? (the canvas clips at its edges)
  const controls = useRef<HTMLSpanElement>(null);
  const [place, setPlace] = useState<Place>('right');
  const findRoom = () => {
    const block = controls.current?.parentElement;
    const canvas = block?.closest('[data-canvas-viewport]')?.getBoundingClientRect();
    if (!block || !canvas) return;
    const r = block.getBoundingClientRect();
    const need = CONTROLS_WIDTH * (r.width / block.offsetWidth);
    setPlace(r.right + need <= canvas.right ? 'right' : r.left - need >= canvas.left ? 'left' : 'top');
  };
  // Controls show while the pointer is anywhere in the block (CSS group-hover), even over a field;
  // the hover RING still marks only the innermost element.
  const pinned = engaged || keepControls;
  const showControls = editor && !dragging;
  const controlsCls = pinned || joinable === 'canJoin' ? 'flex' : 'hidden group-hover/block:flex';
  const menuCls = pinned ? 'flex' : 'hidden group-hover/block:flex';
  useLayoutEffect(findRoom, [pinned, joinable]);

  return (
    <div className={`inline-flex flex-col gap-1.5 ${joinable === 'cantJoin' ? 'opacity-50' : ''}`}>
      <div
        ref={blockRef}
        data-node-id={nodeId}
        role="group"
        aria-label={label}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : 0}
        {...props}
        onPointerEnter={findRoom}
        style={{ boxShadow: editorRing(state, mode, disabled || source), transform: dragging ? DRAG_TILT : undefined, ...(pendingChange ? { outline: '1.5px dashed var(--color-brand)', outlineOffset: 3 } : {}) }}
        className={`group/block relative inline-flex w-max max-w-[640px] flex-wrap items-center gap-1.5 rounded-block border p-1.5 outline-none transition-shadow duration-100 ${OWN[look]} ${
          disabled ? 'cursor-not-allowed text-text-disabled' : ''
        }`}
      >
        {glow && <span aria-hidden="true" className="pointer-events-none absolute -inset-px animate-glow rounded-block" />}
        {(look === 'copilot' || look === 'ghost') && (
          <span className="absolute -top-2 -left-2">
            <CopilotBadge />
          </span>
        )}
        {changed && editor && (
          <span className="absolute -top-1 -right-1">
            <ChangedDot />
          </span>
        )}
        {children}
        {showControls && (
          <span ref={controls} className={`absolute z-10 ${PLACE[place]} ${controlsCls}`}>
            <span className="flex h-7 items-center gap-1 rounded-control border border-border-control bg-surface px-1.5">
              <Checkbox label={`Select ${label}`} checked={!!state.selected} onChange={onToggleSelect} />
              <span className={`items-center gap-0.5 ${menuCls}`}>
                {moreSlot ?? <MoreButton plain />}
                {handleSlot ?? <DragHandle />}
              </span>
            </span>
          </span>
        )}
      </div>
      {error && <Message tone="error">{error}</Message>}
      {look === 'removing' && <span className="text-[11px] font-semibold text-sell-text">Will be removed</span>}
    </div>
  );
}
