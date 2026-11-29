import type { ThemeKey } from 'claude-code'

import type { Held, LeftItem, Message, Screen, Task, TaskKind } from '../types'
import { isPending, isWorking, reportOf } from './side'
import { DONE, LATER, MAX_ASK, MAX_DETAIL, MAX_OPTION, MAX_OPTION_NOTE, PRESSED, SEEN, choseOf, isActive, isSide, optionNotesOf, waitingOf } from './tasks'
import type { Move } from './tasks'
import { ago, agoInWords, cellsOf, clip, clipCells, linesRowsOf, plural, printable, printableLines, rowsOf } from './text'

/**
 * The longest title the pane and the transcript draw. `add_item` takes
 * titles of at most MAX_TITLE characters; this bounds what an older version
 * left in the store, never a title added now.
 */
export const MAX_SHOWN_TITLE = 300

/** The columns between two buttons in a row of them. */
export const BUTTON_GAP = 3

/** The cells a list row is indented under its section's label. */
export const ROW_INDENT = 2

/** The fewest columns the terminal gives a focused field's text, however narrow the pane. */
const MIN_FIELD_COLUMNS = 12

/** How many left items the offer notice names; it counts the rest. */
const MAX_OFFER_LINES = 5

/** The fewest cells an offer line gives its title before it leaves out the age. */
const MIN_OFFER_TITLE = 12

/**
 * What the Open items pane draws from: the items, the screen, and what each
 * row's words depend on. The render hook and `rowsFor` both read it, so the
 * rows asked for are the rows drawn.
 */
export type PaneView = {
  shown: readonly Task[]
  screen: Screen
  held: Held | null
  /** The draft in the reply field of the item on screen. */
  draft: string
  nowMs: number
  /** The surface draws a text field (the mobile app draws none yet). */
  canType: boolean
  isFocused: boolean
  /** The reply field has the keys: the terminal wraps what is typed there. */
  isTyping: boolean
  /** How many items other sessions left that the pane offers to take; none when absent. */
  offered?: number
  /** The offered items the notice lists. */
  offeredItems?: readonly LeftItem[]
  /** No session took this session's hand-off in time: the pane offers its items back. */
  isUnclaimed?: boolean
  isSaveFailing?: boolean
  /** The items another session took while this process ran: the pane says where they went. */
  moved?: readonly Task[]
  /** How many items `take_items` just brought from the previous session. */
  arrived?: number
  /** The items whose reply joined the running main turn as a row that no step has read yet. */
  unreadIds?: readonly number[]
  /** The five-hour window holds side questions: at `percent`, until `resumesAt` (HH:MM) or a later reading under the hold. */
  quota?: { percent: number; resumesAt?: string }
}

const KIND_SECTIONS: readonly { kind: TaskKind; label: string }[] = [
  { kind: 'decision', label: 'DECISIONS' },
  { kind: 'question', label: 'QUESTIONS' },
  { kind: 'action', label: 'ACTIONS' },
  { kind: 'info', label: 'INFO' },
]

/**
 * The list's sections: the open items of `shown` by kind, then LATER, then
 * SIDE QUESTIONS, the empty ones left out, each oldest first. Each item is in
 * one section only.
 */
export function groupsOf(shown: readonly Task[]): { label: string; tasks: Task[] }[] {
  return [
    ...KIND_SECTIONS.map(({ kind, label }) => ({ label, tasks: shown.filter(task => task.state === 'open' && task.kind === kind) })),
    { label: 'LATER', tasks: shown.filter(task => task.state === 'later') },
    { label: 'SIDE QUESTIONS', tasks: shown.filter(task => task.state === 'open' && isSide(task)) },
  ].filter(group => group.tasks.length > 0)
}

/** The head line counts no side question, so a list of only those draws none. */
export function hasHead(shown: readonly Task[]): boolean {
  return shown.some(task => isActive(task) && !isSide(task))
}

export const EMPTY_LINE = 'No items for you right now.'

/** Whether the list has nothing to draw but `EMPTY_LINE` and the new-question field. */
export function isEmptyList(view: Pick<PaneView, 'shown' | 'offered' | 'moved'>): boolean {
  return view.shown.length === 0 && offerOf(view) === undefined && (view.moved ?? []).length === 0
}

/** The list's field for a new side question. The terminal draws its label as `Side question: `. */
export const NEW_SIDE = { key: 'side-new', label: 'Side question', placeholder: 'Enter asks a helper; Claude goes on', submitLabel: 'ask' } as const

/** The items `handing-off`, oldest first: drawn read-only, as no press there could reach the Claude they go to. */
export function movingOf(shown: readonly Task[]): Task[] {
  return shown.filter(task => task.state === 'handing-off')
}

export const MOVING_LABEL = 'Moving to a new session'
export const MOVED_LABEL = 'Moved to a new session'
export const UNCLAIMED_NOTE = 'No session took them in 30 minutes.'
export const TAKE_BACK = { key: 'take-back', label: 'Take' } as const
export const OFFER_BUTTONS = [
  { key: 'take', label: 'Take' },
  { key: 'dismiss', label: 'Dismiss' },
] as const
export const SAVE_FAILED = 'open-items: could not save'

/** `2 items left by an earlier session`; undefined when none are offered. */
export function offerOf(view: Pick<PaneView, 'offered'>): string | undefined {
  return view.offered === undefined || view.offered === 0 ? undefined : `${plural(view.offered, 'item')} left by an earlier session`
}

/**
 * `Decision · Choose a region · 4 days ago`: one line, `columns` wide less the
 * row indent, for each of the first MAX_OFFER_LINES offered items, then
 * `and 2 more` for the rest. The age is left out where it would cut the title
 * to fewer than MIN_OFFER_TITLE cells.
 */
export function offerLinesOf(view: Pick<PaneView, 'offeredItems' | 'nowMs'>, columns: number): string[] {
  const items = view.offeredItems ?? []
  const room = Math.max(1, columns - ROW_INDENT)
  const lines = items.slice(0, MAX_OFFER_LINES).map(item => {
    const label = KIND_LABEL[item.kind]
    const kind = label.charAt(0) + label.slice(1).toLowerCase()
    const name = nameOf(item)
    const age = ` · ${agoInWords(view.nowMs - item.leftMs)}`
    const titleRoom = room - cellsOf(`${kind} · `)
    const roomWithAge = titleRoom - cellsOf(age)
    const shownAge = cellsOf(name) <= roomWithAge || roomWithAge >= MIN_OFFER_TITLE ? age : ''

    return clipCells(`${kind} · ${clipCells(name, Math.max(1, titleRoom - cellsOf(shownAge)))}${shownAge}`, room)
  })
  const more = items.length - lines.length

  return more > 0 ? [...lines, clipCells(`and ${more} more`, room)] : lines
}

/** `2 items moved from the previous session`; undefined when none did. */
export function arrivedOf(view: Pick<PaneView, 'arrived'>): string | undefined {
  return view.arrived === undefined || view.arrived === 0 ? undefined : `${plural(view.arrived, 'item')} moved from the previous session`
}

/** `#5 Merge #787…`: a row drawn read-only, cut to one line of `columns`. */
export function readOnlyRowOf(task: Task, columns: number): string {
  return clipCells(titleOf(task), Math.max(1, columns - ROW_INDENT))
}

/** The keys the list's focus ring walks, in the order drawn: the offer's buttons, each row, the new side question's field where the surface draws it, Take for an unclaimed hand-off, then Hide. */
export function focusOrderOf(shown: readonly Task[], view: Partial<Pick<PaneView, 'offered' | 'isUnclaimed' | 'canType'>> = {}): string[] {
  return [
    ...(offerOf(view) === undefined ? [] : OFFER_BUTTONS.map(button => button.key)),
    ...groupsOf(shown).flatMap(group => group.tasks.map(task => `row-${task.id}`)),
    ...(view.canType === true ? [NEW_SIDE.key] : []),
    ...(view.isUnclaimed === true && movingOf(shown).length > 0 ? [TAKE_BACK.key] : []),
    'hide',
  ]
}

/**
 * Where `by` arrows move the ring from `current` over `keys`, down when
 * positive: `|by|` keys on, no further than the first or the last; none
 * when the ring is there already; the first when it is on none of them.
 */
export function arrowTargetOf(keys: readonly string[], current: string | undefined, by: number): string | undefined {
  const at = current === undefined ? -1 : keys.indexOf(current)

  if (at === -1) {
    return keys[0]
  }

  const to = Math.min(keys.length - 1, Math.max(0, at + by))

  return to === at ? undefined : keys[to]
}

/**
 * The row the ring goes back to on the list from item `id`'s screen: its own,
 * or, the item closed, the row drawn after it, else before it, in `drawn`
 * (the ring's keys as that screen's list had them).
 */
export function rowBackTo(id: number, drawn: readonly string[], now: readonly string[]): string | undefined {
  const own = `row-${id}`
  const at = drawn.indexOf(own)
  const rows = (keys: readonly string[]) => keys.filter(key => key.startsWith('row-') && now.includes(key))

  if (now.includes(own)) {
    return own
  }

  return at === -1 ? undefined : (rows(drawn.slice(at + 1))[0] ?? rows(drawn.slice(0, at)).at(-1))
}

/** The item whose screen the pane shows, while it is the user's to act on; undefined on the list. */
export function openTaskOf(view: Pick<PaneView, 'shown' | 'screen'>): Task | undefined {
  const { screen } = view

  return screen.kind === 'item' ? view.shown.find(task => task.id === screen.id && isActive(task)) : undefined
}

/** A task's whole title, safe to draw. */
export function nameOf(task: Pick<Task, 'title'>): string {
  return printable(task.title, MAX_SHOWN_TITLE)
}

/** `#3 Rotate the token`: a task's number and its whole title. */
function titleOf(task: Task): string {
  return `#${task.id} ${nameOf(task)}`
}

/** `  3m`, an open item's age, and `· waiting for Claude` once the user replied: a helper, not Claude, answers a side question. */
function ageOf(task: Task, view: Pick<PaneView, 'nowMs'>): string {
  return `  ${ago(view.nowMs - task.createdMs)}${task.isWaitingForClaude && !isSide(task) ? ' · waiting for Claude' : ''}`
}

const NEW_REPLY_MARK = '  ●'
const WAITING_MARK = '  ⋯ waiting for Claude'

/** What a list row draws after its title, `newReply` in yellow and `waiting` dim: a side question's one mark goes in the slot of its color. */
export function marksOf(task: Task, view: Pick<PaneView, 'quota'>): { newReply: string; waiting: string } {
  if (isSide(task)) {
    return sideMarksOf(task, view)
  }

  return { newReply: task.hasNewReply ? NEW_REPLY_MARK : '', waiting: task.isWaitingForClaude ? WAITING_MARK : '' }
}

function sideMarksOf(task: Task, view: Pick<PaneView, 'quota'>): { newReply: string; waiting: string } {
  const newest = task.thread.at(-1)
  const none = { newReply: '', waiting: '' }

  if (isPending(task) && view.quota !== undefined) {
    return { ...none, waiting: '  ⏸ held' }
  }

  if (isWorking(task)) {
    return { ...none, waiting: '  ⋯ helper working' }
  }

  if (newest?.author === 'helper' && newest.event === undefined && reportOf(newest.text).asksUser) {
    return { ...none, newReply: '  ? helper asks you' }
  }

  if (task.side?.toMain?.kind === 'question') {
    return { ...none, waiting: '  ⋯ waiting for the session' }
  }

  return { ...none, newReply: task.hasNewReply ? '  ● answered' : '' }
}

/** The cells the widest number of the list's rows takes: each row's number is padded to it. */
export function numberCellsOf(shown: readonly Task[]): number {
  return Math.max(...groupsOf(shown).flatMap(group => group.tasks.map(task => cellsOf(`#${task.id}`))))
}

/**
 * `#5  Merge #787…`: a list row's number, padded to `numberCells`, and its
 * title cut so the row, marks and all, takes one line of `columns`.
 */
export function rowTitleOf(task: Task, numberCells: number, columns: number, view: Pick<PaneView, 'quota'>): string {
  const number = `#${task.id}`.padEnd(numberCells)
  const { newReply, waiting } = marksOf(task, view)
  const room = columns - ROW_INDENT - cellsOf(`${number} `) - cellsOf(newReply) - cellsOf(waiting)

  return `${number} ${clipCells(nameOf(task), Math.max(1, room))}`
}

function rowTextOf(task: Task, numberCells: number, columns: number, view: Pick<PaneView, 'quota'>): string {
  const { newReply, waiting } = marksOf(task, view)

  return `${rowTitleOf(task, numberCells, columns, view)}${newReply}${waiting}`
}

const KIND_LABEL: Record<TaskKind, string> = { decision: 'DECISION', question: 'QUESTION', action: 'ACTION', info: 'INFO', side: 'SIDE QUESTION' }

/** The background of an item's kind label and the color of its ask. */
export const KIND_COLOR: Record<TaskKind, ThemeKey> = { decision: 'warning', question: 'suggestion', action: 'permission', info: 'success', side: 'merged' }

/** The background of the option box with the focus or under the mouse: the theme has no key for one. */
export const FOCUS_BACKGROUND: ThemeKey = 'subtle'

/** Drawn after the recommended option's button in its box, or whole on the row below when it does not fit there. */
export const RECOMMENDED_MARK = '  ★ recommended'

/** Drawn before the ask line, in the kind's color: the ask wraps beside it. */
export const ASK_BAR = '▌ '

/** The header box's first line: the kind `label`, drawn on the kind's color, then `#N`, the age and the waiting mark, drawn dim. */
export function headerLineOf(task: Task, view: Pick<PaneView, 'nowMs'>): { label: string; rest: string } {
  return { label: ` ${KIND_LABEL[task.kind]} `, rest: `  #${task.id}${ageOf(task, view)}` }
}

/** The cells a box with a round border and `paddingX={1}` takes from its text: two on each side. */
const BOX_CELLS = 4

const BOX_ROWS = 2

type Speaker = 'You' | 'Claude' | 'Helper'

/** The color of each speaker's name in a thread head: none is a kind's color. */
export const SPEAKER_COLOR: Record<Speaker, ThemeKey> = { You: 'ide', Claude: 'claude', Helper: 'bashBorder' }

/**
 * A thread entry as the item screen draws it: a message, line breaks kept,
 * under its `head` (`Claude · 4m`), Markdown when Claude wrote it on an item
 * `isMarkdown`; an event on one line.
 */
export function entryOf(message: Message, nowMs: number, isMarkdown: boolean): Omit<Entry, 'i'> {
  const who: Speaker = message.from === 'user' ? 'You' : message.author === 'helper' ? 'Helper' : 'Claude'
  const age = ago(nowMs - message.atMs)

  switch (message.event) {
    case undefined:
      return { head: { who, age }, text: printableLines(message.text, MAX_DETAIL), look: isMarkdown && message.from === 'claude' ? 'markdown' : 'plain' }
    case 'chose':
      return { text: `${who} chose "${printable(message.text, MAX_OPTION)}" · ${age}`, look: 'event' }
    case 'changed':
      return { text: `${who} changed the item · ${age}`, look: 'event' }
    case 'took':
      return { text: `The item moved here from an earlier session · ${age}`, look: 'event' }
    case 'notice':
      return { text: `${printable(message.text, MAX_DETAIL)} · ${age}`, look: 'event' }
    default:
      return { text: `${who} pressed ${PRESSED[message.event]} · ${age}`, look: 'event' }
  }
}

/**
 * The most text the item screen's thread draws: one drawing draws 100,000
 * characters in all (MarkdownLeafProps), and the rest of the screen takes far less.
 */
const THREAD_CHARS = 80_000

export type Entry = { i: number; head?: { who: Speaker; age: string }; text: string; look: 'markdown' | 'plain' | 'event' }

/** `Claude · 4m`: a head's text as drawn. */
function headTextOf(head: NonNullable<Entry['head']>): string {
  return `${head.who} · ${head.age}`
}

/**
 * The entries of `task`'s thread the item screen draws: the detail, with no
 * head as the header shows its age, then the newest that fit in
 * THREAD_CHARS; `hidden` counts those left out between.
 */
export function entriesOf(task: Task, nowMs: number): { entries: Entry[]; hidden: number } {
  const [detail, ...rest] = task.thread.map((message, i): Entry => {
    const { head, text, look } = entryOf(message, nowMs, task.isMarkdown === true)

    // After `printableLines`, which drops the zero-width characters that could join `]` and `(` into a link.
    return { i, ...(i === 0 || head === undefined ? {} : { head }), text: look === 'markdown' ? safeLinksOf(text) : text, look }
  })
  const size = (entry: Entry) => (entry.head === undefined ? 0 : headTextOf(entry.head).length) + entry.text.length

  if (detail === undefined) {
    return { entries: [], hidden: 0 }
  }

  let left = THREAD_CHARS - size(detail)
  let from = rest.length

  for (let entry = rest[from - 1]; entry !== undefined && size(entry) <= left; entry = rest[from - 1]) {
    left -= size(entry)
    from -= 1
  }

  return { entries: [detail, ...rest.slice(from)], hidden: from }
}

/** The line in place of the thread entries `entriesOf` leaves out. */
export function hiddenOf(hidden: number): string {
  return `${hidden} earlier ${hidden === 1 ? 'message is' : 'messages are'} not shown: the thread is too long for the pane.`
}

/** The line under the user's newest reply while it waits for Claude, or a side question's helper: whether it went out, and whether Claude read it. */
export function sentLineOf(task: Task, view: Pick<PaneView, 'unreadIds' | 'quota'>): string | undefined {
  if (!task.isWaitingForClaude) {
    return undefined
  }

  if (isSide(task)) {
    const { quota } = view
    const usage = quota === undefined ? '' : ` · usage at ${quota.percent}%${quota.resumesAt === undefined ? '' : `, resumes at ${quota.resumesAt}`}`

    return isPending(task) ? `Waiting to send${usage}` : '✓ The helper has it'
  }

  if (task.update === 'pending') {
    return 'Waiting to send'
  }

  return view.unreadIds?.includes(task.id) === true ? 'Sent · Claude reads it at its next step' : '✓ Claude has it'
}

export function doneWhenOf(task: Task): string | undefined {
  return task.doneWhen === undefined ? undefined : `Done when: ${printableLines(task.doneWhen, MAX_DETAIL)}`
}

/** The most a `Link`'s href holds (LinkProps). */
const MAX_LINK = 2048

export const LINK_LABEL = 'Details: '

export function linkOf(task: Task): string | undefined {
  return task.link === undefined ? undefined : printable(task.link, MAX_LINK)
}

export type Action = { key: string; hotkey: string; label: string; move: Move }

/** The item screen's buttons for `task`, each with the move it makes: by its kind, then Later while it is open, except on a side question. */
export function actionsOf(task: Task): Action[] {
  const done = { key: 'done', hotkey: 'd', label: 'Done', move: DONE }

  if (task.kind === 'info') {
    return [{ key: 'seen', hotkey: 'd', label: 'Seen', move: SEEN }]
  }

  if (task.kind === 'side') {
    return [done]
  }

  const later = task.state === 'open' ? [{ key: 'later', hotkey: 'l', label: 'Later', move: LATER }] : []

  if (task.kind === 'question') {
    return later
  }

  if (task.kind === 'decision' && task.options !== undefined) {
    const choices = task.options.map((option, i) => ({
      key: `option-${i + 1}`,
      hotkey: String(i + 1),
      label: printable(option, MAX_OPTION),
      move: choseOf(option),
    }))

    return [...choices, ...later]
  }

  return [done, ...later]
}

/**
 * `actionsOf(task)` as the item screen draws them: each option in a box of
 * its own, with its note, safe to draw, and whether Claude recommends it;
 * the other buttons in a row.
 */
export function itemButtonsOf(task: Task): { choices: { action: Action; note: string | undefined; isRecommended: boolean }[]; buttons: Action[] } {
  const actions = actionsOf(task)
  const options = actions.filter(action => action.key.startsWith('option-'))
  const notes = optionNotesOf(task)
  const choices = options.map((action, i) => {
    const note = notes?.[i]

    return { action, note: note === undefined ? undefined : printable(note, MAX_OPTION_NOTE), isRecommended: task.options?.[i] === task.recommended }
  })

  return { choices, buttons: actions.filter(action => !options.includes(action)) }
}

// The terminal draws a field's label as `Reply: `.
export const REPLY_LABEL = 'Reply'
export const REPLY_PLACEHOLDER = 'Enter sends it to Claude'

const FOLLOW_UP = { label: 'Follow up', placeholder: 'Enter sends it to the helper' } as const

/** The label and placeholder of `task`'s reply field: a side question's goes to its helper. */
export function replyFieldOf(task: Task): { label: string; placeholder: string } {
  return isSide(task) ? FOLLOW_UP : { label: REPLY_LABEL, placeholder: REPLY_PLACEHOLDER }
}

/** What Enter does in the reply field, drawn beside it while it has the keys. */
export const SUBMIT_LABEL = 'send'

export const LONG_ANSWER = { key: 'long', label: 'Long answer…' } as const

/** What the user does with an item of `kind` in place of pasting a secret into it, item `id` named when given: an action has Done, the others a reply. */
export function insteadOf(kind: TaskKind, id?: number): string {
  const on = id === undefined ? '' : ` on #${id}`

  return kind === 'action' ? `press Done${on}` : `reply${on} without it`
}

export function heldNoticeOf(task: { id: Held['id']; kind: TaskKind }): string {
  return `This looks like a secret. Claude and the transcript on disk would see it. Put it where it belongs and ${task.id === 'new' ? 'ask without it' : insteadOf(task.kind)} instead.`
}

export const HELD_BUTTONS = ['Edit', 'Send anyway'] as const

/** The key of item `id`'s reply field: its own, so no other item's draft, or the focus, lands in it. */
export function replyKeyOf(id: number): string {
  return `reply-${id}`
}

/** The reply to `task`, or the new side question (`{ id: 'new' }`), held back for looking like a secret, on a surface that draws fields. */
export function heldOf(task: Pick<Held, 'id'>, view: Pick<PaneView, 'canType' | 'held'>): string | undefined {
  return view.canType && view.held?.id === task.id ? view.held.text : undefined
}

/** The new side question held back: the notice under the field names no item, as none is made yet. */
export const NEW_HELD = { id: 'new', kind: 'side' } as const

/** Whether `task`'s screen draws its reply field: on a surface that draws one, for an item that asks something, no reply held in its place. */
export function hasReplyField(task: Task, view: Pick<PaneView, 'canType' | 'held'>): boolean {
  return view.canType && task.kind !== 'info' && heldOf(task, view) === undefined
}

/**
 * The columns the terminal gives a focused field's text: the pane's body,
 * `columns` across, less the label (`Reply: `) and the hint (` ⏎ send`).
 */
export function fieldColumnsOf(label: string, submitLabel: string, columns: number): number {
  return Math.max(MIN_FIELD_COLUMNS, columns - cellsOf(`${label}: `) - cellsOf(` ⏎ ${submitLabel}`))
}

/** A placeholder cut to one row of its field, focused or not. */
export function placeholderOf(text: string, label: string, submitLabel: string, columns: number): string {
  return clip(text, fieldColumnsOf(label, submitLabel, columns))
}

/**
 * Whether the terminal cuts a label `head` cells wide short, with `rest`
 * cells after it on a row `columns` across, and wraps it onto a second: a row
 * too narrow takes from the label and what follows it each its share of what
 * the row lacks, and rounds where the label ends.
 */
function isLabelCut(head: number, rest: number, columns: number): boolean {
  return Math.round((head * columns) / (head + rest)) < head
}

/**
 * The rows a field takes across the pane's body, `columns` wide, holding
 * `text`. The terminal draws its label, the field and, while it has the
 * keys, the hint on one row, and the label, cut short, wraps onto a second,
 * as does the hint. Typed in, the field wraps the text a column short of it,
 * for the cursor; else it cuts the text, or the placeholder, to one row.
 */
export function fieldRowsOf(label: string, submitLabel: string, text: string, isTyping: boolean, columns: number): number {
  const head = cellsOf(`${label}: `)
  const field = fieldColumnsOf(label, submitLabel, columns)

  if (!isTyping) {
    // The placeholder is cut to the field.
    return isLabelCut(head, text === '' ? field : cellsOf(text), columns) ? 2 : 1
  }

  const rows = linesRowsOf(text, field - 1)
  // The placeholder cut to the field, or the text and the cursor.
  const drawn = text === '' ? field : cellsOf(text) + 1

  return Math.max(rows, isLabelCut(head, drawn + cellsOf(` ⏎ ${submitLabel}`), columns) ? 2 : 1)
}

export function hintOf(view: PaneView): string {
  if (!view.isFocused) {
    return 'Click, or press ctrl+x tab to use the keys'
  }

  const task = openTaskOf(view)

  if (task === undefined) {
    return '↵ open · ↑↓ move · Esc: back to the prompt'
  }

  return hasReplyField(task, view) ? 'Tab: buttons · ↑↓ scroll · Esc: back to the prompt' : '↑↓ scroll · Esc: back to the prompt'
}

export const HIDE = 'Hide'

/** The item screen's way back to the list: Esc is the engine's. */
export const BACK = { key: 'back', hotkey: 'b', label: 'Back' } as const

/** The rows a row of buttons takes in `columns`, wrapping between buttons. */
export function buttonRowsOf(labels: readonly string[], columns: number): number {
  let rows = 1
  let x = 0

  for (const label of labels) {
    const width = cellsOf(label)

    if (x > 0 && x + BUTTON_GAP + width > columns) {
      rows += 1
      x = width
    } else {
      x += (x > 0 ? BUTTON_GAP : 0) + width
    }
  }

  return rows
}

/**
 * The rows the Open items pane's body takes at `columns` cells across, each
 * text wrapped as the pane draws it, at most `max`. The list: the head, each
 * section's label and a row for each of its items, and the foot. An item:
 * its header box, ask, thread, sent line, link, done-when, option boxes,
 * buttons and reply field, and the foot, an empty row after the header and
 * the ask, before the hidden line and each thread entry after the detail,
 * and before the boxes and the buttons. Markdown counts as its lines, though
 * it can draw more: the body scrolls.
 */
export function rowsFor(view: PaneView, columns: number, max: number): number {
  const width = Math.max(1, columns)
  const task = openTaskOf(view)

  return Math.min(max, task === undefined ? listRowsOf(view, width) : itemRowsOf(task, view, width))
}

function listRowsOf(view: PaneView, width: number): number {
  const head = waitingOf(view.shown)
  const offer = offerOf(view)
  const arrived = arrivedOf(view)
  const moving = movingOf(view.shown)
  const moved = view.moved ?? []
  const indented = Math.max(1, width - ROW_INDENT)
  const numberCells = numberCellsOf(view.shown)
  let rows = savedRowsOf(view, width) + (arrived === undefined ? 0 : rowsOf(arrived, width))

  if (isEmptyList(view)) {
    rows += rowsOf(EMPTY_LINE, width)
  }

  if (offer !== undefined) {
    rows += rowsOf(offer, width) + offerLinesOf(view, width).length + buttonRowsOf(OFFER_BUTTONS.map(button => button.label), width)
  }

  if (hasHead(view.shown)) {
    rows += rowsOf(`${head.glyph}${head.headline}`, width)
  }

  for (const group of groupsOf(view.shown)) {
    rows += 1

    for (const task of group.tasks) {
      rows += rowsOf(rowTextOf(task, numberCells, width, view), indented)
    }
  }

  if (view.canType) {
    rows += fieldRowsOf(NEW_SIDE.label, NEW_SIDE.submitLabel, view.draft, view.isTyping, width)
  }

  if (heldOf(NEW_HELD, view) !== undefined) {
    rows += rowsOf(heldNoticeOf(NEW_HELD), width) + buttonRowsOf(HELD_BUTTONS, width)
  }

  if (moving.length > 0) {
    rows += 1 + moving.length + (view.isUnclaimed === true ? rowsOf(UNCLAIMED_NOTE, indented) + 1 : 0)
  }

  if (moved.length > 0) {
    rows += 1 + moved.length
  }

  return rows + footRowsOf(view, width, [HIDE])
}

function savedRowsOf(view: PaneView, width: number): number {
  return view.isSaveFailing === true ? rowsOf(SAVE_FAILED, width) : 0
}

function itemRowsOf(task: Task, view: PaneView, width: number): number {
  const boxed = Math.max(1, width - BOX_CELLS)
  const { label, rest } = headerLineOf(task, view)
  const header = BOX_ROWS + rowsOf(`${label}${rest}`, boxed) + rowsOf(nameOf(task), boxed)
  const ask = task.askLine === undefined ? 0 : rowsOf(printable(task.askLine, MAX_ASK), Math.max(1, width - cellsOf(ASK_BAR))) + 1
  const { entries, hidden } = entriesOf(task, view.nowMs)
  const thread = entries.reduce((rows, { i, head, text }) => rows + (i === 0 ? 0 : 1) + (head === undefined ? 0 : rowsOf(headTextOf(head), width)) + linesRowsOf(text, width), 0)
  const sent = sentLineOf(task, view)
  const link = linkOf(task)
  const doneWhen = doneWhenOf(task)
  const isField = hasReplyField(task, view)
  const { choices, buttons } = itemButtonsOf(task)
  const boxes = choices.reduce((rows, { action, note, isRecommended }) => {
    const button = `${action.hotkey}: ${action.label}`
    // The mark wraps whole: below the label unless it fits after the label's one row.
    const markRows = !isRecommended || cellsOf(button) + cellsOf(RECOMMENDED_MARK) <= boxed ? 0 : 1

    return rows + BOX_ROWS + rowsOf(button, boxed) + markRows + (note === undefined ? 0 : rowsOf(note, boxed))
  }, 0)
  const row = [...buttons.map(action => `${action.hotkey}: ${action.label}`), ...(isField && !isSide(task) ? [LONG_ANSWER.label] : [])]

  return (
    savedRowsOf(view, width) +
    header +
    1 +
    ask +
    thread +
    (hidden === 0 ? 0 : 1 + rowsOf(hiddenOf(hidden), width)) +
    (sent === undefined ? 0 : rowsOf(sent, width)) +
    (link === undefined ? 0 : rowsOf(link, Math.max(1, width - cellsOf(LINK_LABEL)))) +
    (doneWhen === undefined ? 0 : linesRowsOf(doneWhen, width)) +
    (choices.length === 0 ? 0 : 1 + boxes) +
    (row.length === 0 ? 0 : 1 + buttonRowsOf(row, width)) +
    (heldOf(task, view) === undefined ? 0 : rowsOf(heldNoticeOf(task), width) + buttonRowsOf(HELD_BUTTONS, width)) +
    (isField ? fieldRowsOf(replyFieldOf(task).label, SUBMIT_LABEL, view.draft, view.isTyping, width) : 0) +
    footRowsOf(view, width, [`${BACK.hotkey}: ${BACK.label}`, HIDE])
  )
}

/** The rows the foot takes: the hint, wrapped beside the `buttons`. */
function footRowsOf(view: PaneView, width: number, buttons: readonly string[]): number {
  return rowsOf(hintOf(view), Math.max(1, width - buttons.reduce((cells, label) => cells + BUTTON_GAP + cellsOf(label), 0)))
}

/**
 * A `](` that does not open a plain `https:` target. The engine draws a
 * path as a hidden `file:` link and reads `http\://` as `http://`, so
 * judging the scheme it will see would be a guess: only `https:` is kept.
 */
const LIVE_LINK = /\](?=\((?!\s*<?https:))/gi
const SCHEME_LINK = /\](?=\(\s*<?[a-z][a-z0-9+.-]*:)/gi
const LIVE_AUTOLINK = /<(?=(?:http|file):)/gi
const AUTOLINK = /<((?:http|file):[^\s<>]*)>?/gi
const DEFINITION = /^( {0,3})\[((?:\\.|[^\\[\]\n])+)\]:(?=\s*<?(?:http|file):)/gim
const CODE_BEFORE = /[\p{L}\p{N}_\])]/u
const MAX_PASSES = 8

function isEscaped(text: string, at: number): boolean {
  let slashes = 0

  while (text[at - 1 - slashes] === '\\') {
    slashes++
  }

  return slashes % 2 === 1
}

/**
 * `[text](target)` as `text (target)` when the target starts with a scheme
 * (`http:`, `file:`). Any other target, a `[` after a word or a closing
 * bracket, and a `]` with no `[` give `] (target)`: a regex class, a path
 * or a code index (`handlers[name](event)`) keeps its brackets and gains
 * one space, so it still reads as Claude wrote it.
 */
function withoutLinkBrackets(text: string): string {
  const closes = new Set(Array.from(text.matchAll(LIVE_LINK), match => match.index))

  if (closes.size === 0) {
    return text
  }

  const schemed = new Set(Array.from(text.matchAll(SCHEME_LINK), match => match.index))
  const edits = new Map<number, string>()
  const opens: number[] = []

  for (let at = 0; at < text.length; at++) {
    if ((text[at] !== '[' && text[at] !== ']') || isEscaped(text, at)) {
      continue
    }

    if (text[at] === '[') {
      opens.push(at)
      continue
    }

    const open = opens.pop()

    if (open !== undefined && closes.has(at) && schemed.has(at) && !CODE_BEFORE.test(text[open - 1] ?? '')) {
      edits.set(open, '')
      edits.set(at, ' ')
    }
  }

  for (const close of closes) {
    if (!edits.has(close)) {
      edits.set(close, '] ')
    }
  }

  return text
    .split('')
    .map((char, at) => edits.get(at) ?? char)
    .join('')
}

/**
 * Claude's Markdown with every link that is not `https:` drawn as plain
 * text. It never guesses where code is, since a wrong guess left links
 * live, so a link in code is rewritten too. A rewrite can join brackets
 * into a new link, hence the passes.
 */
export function safeLinksOf(markdown: string): string {
  let text = markdown

  for (let pass = 0; pass < MAX_PASSES; pass++) {
    const next = withoutLinkBrackets(text).replace(AUTOLINK, '$1').replace(DEFINITION, '$1$2:')

    if (next === text) {
      return text
    }

    text = next
  }

  return text.replace(DEFINITION, '$1$2:').replace(LIVE_LINK, '] ').replace(LIVE_AUTOLINK, '< ')
}
