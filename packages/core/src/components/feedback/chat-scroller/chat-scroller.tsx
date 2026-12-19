import {
  Component,
  Element,
  Event,
  EventEmitter,
  Method,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import { formatCount, type CountTemplate } from '../../../utils/format';
import { observeChildren } from '../../../utils/observe-children';
import { whileConnected } from '../../../utils/while-connected';
import { prefersReducedMotion } from '../../../utils/reduced-motion';
import { SrStatus } from '../../../utils/sr-status';
import { quietLiveRole, type LiveMode } from '../../../utils/live';
import { Announcer, contentText } from '../../../utils/announcer';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';
import { observeSentinel, type SentinelObserver } from '../../../utils/sentinel';
import { resolveLocale } from '../../../utils/locale';
import { ScrollRegion } from '../../../utils/scroll-region';

/** A message still arriving: `aria-busy="true"`, or the `data-streaming="true"` alias. */
const isStreaming = (el: Element): boolean =>
  el.getAttribute('aria-busy') === 'true' || el.getAttribute('data-streaming') === 'true';

const STREAMING_SELECTOR = '[aria-busy="true"], [data-streaming="true"]';

/** A message, or something inside it, is still arriving. */
const stillArriving = (el: Element): boolean =>
  isStreaming(el) || !!el.querySelector?.(STREAMING_SELECTOR);

/**
 * How long a new message's content must stay still before it is read: the markup a library
 * component renders once it connects, an image's alt, a line streamed without a marker.
 */
const SETTLE_MS = 250;

/** A slotted element that is the message list, whatever sits beside it. */
const LIST_SELECTOR = 'ol, ul, [role="list"], [role="feed"]';

/** The default unread announcement, by plural form. */
const UNREAD_LABEL: CountTemplate = { one: '{count} new message', other: '{count} new messages' };

/**
 * `empty-tortilla-chat-scroller` — a message log that keeps up with the conversation.
 *
 * Wrap the thread. While the reader is at the end, every new message (or a streamed line that
 * grows, or an image that finishes loading) scrolls the log so the latest stays in view. The
 * moment they scroll up to read something older the log stops following; new messages then
 * count up in a "Jump to latest" button, and one click (or a scroll back down) resumes.
 *
 * ```html
 * <empty-tortilla-chat-scroller label="Conversation with Ana" style="height: 400px">
 *   <ol>
 *     <li>…</li>
 *   </ol>
 * </empty-tortilla-chat-scroller>
 * ```
 *
 * ## Following
 * `follow` is the one piece of state: `true` while the reader is within `threshold` pixels of
 * the bottom, `false` once they scroll away. It is a mutable, reflected prop, so a consumer can
 * read it (`[follow]`), set it (setting `true` scrolls to the end) or listen to
 * `emptyTortillaChatScrollerChange`, which carries `{ follow, unread }` on every change of either.
 *
 * ## Streamed messages
 * A message that arrives token by token marks itself `aria-busy="true"` (or
 * `data-streaming="true"`) while it grows and drops the marker when it is complete. The log
 * treats the completion as the arrival of a new message: while following it pins once more so
 * the last tokens are in view; while paused it counts the message as unread — once. A message
 * appended while paused is counted on arrival and not again when its stream ends; a message
 * appended while following and finished after the reader scrolled up is counted when it ends;
 * a marker that toggles again never re-counts.
 *
 * **The consumer contract for screen readers:** put the marker on the message element (the
 * child of the list) *before* the first token lands — on the element you append, or as you
 * append it — and remove it once the text is final. The log then reads the message once, whole,
 * when the marker goes. A marker on an element inside the message holds it the same way. A
 * message streamed with no marker is read once its content has stopped changing for a quarter
 * of a second, so a stream with longer pauses is read in parts: mark it. `data-streaming` says
 * nothing to a screen reader by itself; `aria-busy` also tells some readers, as they browse,
 * that the message is still being written.
 *
 * ## What counts as a message
 * A message is a child of the message list. The list is the slotted `<ol>`, `<ul>`,
 * `role="list"` or `role="feed"` element, also when a banner, a date header or a typing
 * indicator sits beside it (those are not messages). Without one, it is the single element
 * slotted into the log (a wrapper `<div>`), or the log itself when there is not exactly one —
 * or when that one element is itself a message (it is streaming, or the log already counted
 * it), so tokens streamed into a lone message are never counted. Beside other elements a
 * wrapper `<div>` is not recognised: use an `<ol>`/`<ul>`, or give it `role="list"` (and its
 * messages `role="listitem"`). Anything added
 * *inside* a message — streamed tokens, citations, a reaction chip, the children a library
 * component renders once it connects — is not a message: it is never counted and never read as
 * a prepend. Whether new messages were prepended or appended is told by element position (a
 * message with no earlier message before it, but one after it, is history), so a list that
 * starts with a whitespace text node or a framework's comment marker behaves the same. The outer element carries
 * `data-streaming="true"` while any message is busy, for a typing indicator.
 *
 * ## Anchoring the reader's own turn
 * With `anchorTurns` (a selector for the reader's own messages, e.g. `[data-role="user"]`), a
 * matching message appended at the end is scrolled to the *top* of the viewport instead of the
 * log following the bottom — the answer then grows beneath the question the reader just sent,
 * as in ChatGPT or shadcn's chat. A spacer below the content (`[data-part="anchor-spacer"]`)
 * gives a short thread the room to do that, and shrinks as the answer fills it. While anchored
 * the outer element reads `data-state="anchored"`, `follow` is `false`, and messages arriving
 * under the anchor are not counted as unread (they appear beneath what the reader is reading).
 * The anchor lets go when the reader scrolls up, reaches the end (following resumes), or jumps.
 * Pair it with `jumpMode="paused"`, so a reply that outgrows the viewport still offers the jump.
 *
 * ## The jump button
 * By default the jump button appears while paused *with unread messages* (`jumpMode="unread"`).
 * `jumpMode="paused"` shows it whenever the reader is away from the end — reading back through
 * a long thread, or anchored — labelled `jumpLabelRead` when nothing is unread.
 *
 * ## Older messages
 * With `loadOlder`, a sentinel sits above the first message and `emptyTortillaChatScrollerLoadOlder` fires
 * once each time the reader approaches the top (it re-arms when the sentinel leaves view).
 * Not on mount: a following log opens at its end — also one that loaded hidden (a closed tab
 * or dialog), which is placed there the moment it gets a size. Prepend the older messages to
 * your list: the log measures the height they added and keeps the reader on the message they
 * were looking at.
 *
 * Set `loadingOlder` while you fetch and prepend them, and clear it once they are in the list:
 *
 * ```js
 * log.addEventListener('emptyTortillaChatScrollerLoadOlder', async () => {
 *   log.loadingOlder = true;
 *   const older = await fetchOlder();
 *   list.prepend(...older);
 *   log.loadingOlder = false;
 * });
 * ```
 *
 * Messages added meanwhile with no earlier message before them are history — also when the
 * list was empty — and are never read aloud or counted, while one appended after the existing
 * messages still counts as new and is read. A prepend made in the same task as clearing the
 * flag is history too.
 *
 * ## Accessibility
 * The content is a `role="log"` named by `label`. It is not the live region itself
 * (`aria-live="off"`): a log that speaks its own DOM reads whatever lands in it as it lands —
 * every token of a streamed reply, each step of a message's markup rendering — and readers
 * disagree on what they skip (`aria-busy` inside a live region is honoured by some only). New
 * messages are read through a visually hidden announcer beside it instead
 * (`[data-part="message-status"]`, `utils/announcer.ts`): each one once, as one entry holding
 * its complete text, when it is complete — at `logLive`. History loaded above is never read.
 * The text is the message's content as a reader would get it (`aria-hidden` parts left out, an
 * image's `alt`, an `aria-label` for what it labels).
 *
 * The jump button and the unread announcement live outside the log. The unread count is
 * announced through a polite status (`unreadLabel`, debounced so a burst of messages is one
 * phrase), and the count in the jump button goes through `Intl.NumberFormat` for `locale`.
 * Programmatic scrolling honours `prefers-reduced-motion` (a smooth `behavior` becomes
 * instant).
 *
 * The log is the conversation's one Tab stop. While the conversation overflows its viewport
 * the log has `tabindex="0"`, so Tab reaches it and a reader says its name and role ("Team
 * chat, log"); a focused element scrolls its nearest scrolling ancestor, so the arrow keys and
 * Page Up/Down scroll the viewport around it. While everything fits it is `tabindex="-1"`: no
 * empty stop, and still the jump button's focus target. The viewport (the composed
 * `empty-tortilla-scroll-area`, with `focusable` off) is never a Tab stop or a region itself:
 * an unnamed region there is read as a bare container ("clickable"), and naming it too would
 * say the log's name twice. It carries `tabindex="-1"`, since Firefox otherwise makes the
 * scrolling box a Tab stop of its own in front of the log. Overflow is measured
 * (`utils/scroll-region`), as everywhere in the library. Give
 * `[data-part="content"]:focus-visible` an outline.
 *
 * ## Slots
 * - (default) — the messages (a list element; append new messages inside it)
 *
 * ## Styling
 * - **Tailwind**: `outerClass`, `viewportClass`, `contentClass`, `jumpClass`, `topSentinelClass`
 * - **State CSS**: `[data-empty-tortilla-component-name="chat-scroller"][data-state="following"|"paused"|"anchored"]`,
 *   `[data-unread]` (the count), `[data-streaming="true"]` (a message is still arriving)
 *
 * The outer element carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="chat-scroller"]` or the `empty-tortilla-chat-scroller` tag.
 * The scroll box is the composed scroll-area's `[data-part="viewport"]`.
 * @part content - The `role="log"` wrapper around the messages, inside the viewport
 * @part top-sentinel - The observed element above the messages (only with `loadOlder`)
 * @part jump - The "Jump to latest" `<button>`, shown while paused with unread messages (or, with
 *   `jumpMode="paused"`, whenever paused)
 * @part anchor-spacer - The space below the messages that lets an anchored turn reach the top (`anchorTurns`)
 * @part status - The visually-hidden live region announcing the unread count
 * @part message-status - The visually-hidden announcer that reads each new message once, complete
 */
@Component({
  tag: 'empty-tortilla-chat-scroller',
  shadow: false,
})
export class EmptyTortillaChatScroller {
  @Element() host!: HTMLElement;

  /** Whether the log keeps the latest message in view. Flips as the reader scrolls. */
  @Prop({ mutable: true, reflect: true }) follow: boolean = true;

  /** How close to the bottom, in pixels, still counts as "at the end". */
  @Prop() threshold: number = 48;

  /** Observe the top of the log and fire `emptyTortillaChatScrollerLoadOlder` when the reader approaches it. */
  @Prop() loadOlder: boolean = false;

  /**
   * Set while older messages are being fetched and prepended (see the class doc): the log is
   * muted for screen readers and what arrives meanwhile is history, not unread.
   */
  @Prop() loadingOlder: boolean = false;

  /** Accessible name of the log. */
  @Prop() label: string = 'Conversation';

  /**
   * Text of the jump button; `{count}` is the number of unread messages. A string, or one per
   * plural form (`{ one: '…', other: '…' }`; in HTML a JSON attribute).
   */
  @Prop() jumpLabel: CountTemplate = 'Jump to latest ({count})';

  /** Text of the jump button when nothing is unread (`jumpMode="paused"`). */
  @Prop() jumpLabelRead: string = 'Jump to latest';

  /** When the jump button shows: with unread messages, or whenever paused. See the class doc. */
  @Prop() jumpMode: 'unread' | 'paused' = 'unread';

  /** Selector for the reader's own messages, anchored to the top when sent. See the class doc. */
  @Prop() anchorTurns?: string;

  /**
   * Announced when messages arrive while paused; `{count}` is the number unread. A string, or
   * one per plural form (in HTML a JSON attribute:
   * `unread-label='{"one":"{count} new message","other":"{count} new messages"}'`).
   */
  @Prop() unreadLabel: CountTemplate = UNREAD_LABEL;

  /** BCP 47 locale for the counts; the page's when unset. */
  @Prop() locale?: string;

  /** How programmatic scrolling moves. `smooth` becomes `auto` under reduced motion. */
  @Prop() behavior: 'auto' | 'smooth' = 'smooth';

  /** CSS class(es) on the outer element. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the scroll viewport (forwarded to the composed scroll-area). */
  @Prop() viewportClass?: string;

  /** CSS class(es) on the `role="log"` content wrapper. */
  @Prop() contentClass?: string;

  /** CSS class(es) on the jump button. */
  @Prop() jumpClass?: string;

  /** CSS class(es) on the top sentinel (`[data-part="top-sentinel"]`). */
  @Prop() topSentinelClass?: string;

  /**
   * How urgently a screen reader hears the count of new messages that arrived while scrolled
   * up: `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() live: LiveMode = 'polite';

  /**
   * How urgently a screen reader hears a new message added to the log: `'polite'` (default)
   * waits for a pause, `'assertive'` interrupts, `'off'` says nothing. Older messages loaded
   * above are never announced, whatever this is set to.
   */
  @Prop() logLive: LiveMode = 'polite';

  /** `follow` or the unread count changed. */
  @Event() emptyTortillaChatScrollerChange!: EventEmitter<{ follow: boolean; unread: number }>;

  /** The reader is near the top and older messages are wanted (`loadOlder` only). */
  @Event() emptyTortillaChatScrollerLoadOlder!: EventEmitter<void>;

  @State() private _unread = 0;
  @State() private _message = '';
  @State() private _streaming = false;
  @State() private _anchored = false;

  private viewportEl?: HTMLElement;
  private contentEl?: HTMLElement;
  private sentinelEl?: HTMLElement;
  private spacerEl?: HTMLElement;
  /** The reader's own turn, held at the top of the viewport (`anchorTurns`). */
  private anchorEl?: Element;
  /** The scroll that puts the anchor in place is the log's own, not the reader's. */
  private anchoring = false;
  private anchorTimer?: ReturnType<typeof setTimeout>;
  /**
   * Where the anchored turn sits in the scrolled content (`scrollTop` plus its offset from the
   * top of the viewport), once placed. The reader scrolling never changes it; content above the
   * turn changing height does, and the log scrolls by the same amount to hold the turn.
   */
  private anchorY?: number;
  /** The target of the smooth placement scroll still under way, if any. */
  private anchorAim?: number;
  /** How far the placement scroll still had to go at its last step. */
  private aimGap = 0;
  private stopObserving?: () => void;
  private resizes?: ResizeObserver;
  private older?: SentinelObserver;
  private olderArmed = true;
  /**
   * The log has been placed at its end with a size. One that loads hidden (a closed tab or
   * dialog) has none, so the mount pin waits for the first resize that gives it one.
   */
  private placed = false;
  /** `loadingOlder` is set, or was until the mutations made meanwhile have been processed. */
  private olderPending = false;
  private lastScrollHeight = 0;
  private pinning = false;
  private lastDistance = 0;
  private lastScrollTop = 0;
  /** `scrollTop` at the previous scroll event: the reader moving up always lowers it. */
  private prevTop = 0;
  private pinTimer?: ReturnType<typeof setTimeout>;
  private scrollFrame?: number;
  private announceTimer?: ReturnType<typeof setTimeout>;
  /** Messages currently marked busy (streaming). */
  private streaming = new Set<Element>();
  /** Whether the viewport overflows: the log is a Tab stop only then (see the class doc). */
  @State() private _scrolls = false;
  private overflow = new ScrollRegion(() => undefined, {
    onOverflow: (scrolls) => (this._scrolls = scrolls),
  });

  /**
   * The log's `tabindex`: the one Tab stop while there is something to scroll, else focusable
   * from script only — always the jump button's target. One element, not a roving set.
   */
  private get logTabIndex(): number {
    return this._scrolls ? 0 : -1;
  }
  /** Reads each new message once, complete (see the class doc). */
  private announcer = new Announcer();
  /** New messages waiting to be read: still streaming, or not settled yet. */
  private unread = new Set<Element>();
  /** Messages already read aloud — never read twice. */
  private spoken = new WeakSet<Element>();
  private settleTimer?: ReturnType<typeof setTimeout>;
  /** Messages already counted as unread — a stream's end never counts them a second time. */
  private counted = new WeakSet<Element>();
  /** Elements the log has taken for messages — never mistaken for the message list later. */
  private messages = new WeakSet<Element>();

  @Watch('follow')
  onFollowChange(follow: boolean) {
    if (follow) {
      this.releaseAnchor();
      this._unread = 0;
      this.setMessage('');
      this.pin(this.resolvedBehavior());
    }
    this.emptyTortillaChatScrollerChange.emit({ follow, unread: this._unread });
  }

  @Watch('loadOlder')
  onLoadOlderChange() {
    // Only while wired: an observer made on a detached element is outside the teardown.
    if (this.wiring.active) this.setupSentinel();
  }

  @Watch('loadingOlder')
  onLoadingOlderChange(loading: boolean) {
    if (loading) {
      this.olderPending = true;
      return;
    }
    // The prepend and this flag usually change in one task, so the observer has not delivered
    // its records yet; they arrive before this microtask runs.
    queueMicrotask(() => {
      if (!this.loadingOlder) this.olderPending = false;
    });
  }

  componentWillLoad() {
    // Mock-doc and a bare attribute leave the defaults unapplied before the first render.
    this.follow = this.follow ?? true;
  }

  componentDidLoad() {
    this.viewportEl = this.host.querySelector<HTMLElement>('[data-part="viewport"]') ?? undefined;
    this.wiring.start();
  }

  connectedCallback() {
    // A re-parented chat panel (keyed re-order, docked to popped out) keeps following.
    this.wiring.resume();
  }

  disconnectedCallback() {
    this.wiring.stop();
  }

  /** The scroll listener and the three observers; re-armed after a DOM move. */
  private wiring = whileConnected(() => {
    const vp = this.viewportEl;
    if (!vp) return;
    vp.addEventListener('scroll', this.handleScroll, { passive: true });
    if (this.contentEl)
      this.stopObserving = observeChildren(this.contentEl, this.handleMutations, {
        subtree: true,
        characterData: true,
        attributeFilter: ['aria-busy', 'data-streaming'],
      });
    if (typeof ResizeObserver !== 'undefined') {
      this.resizes = new ResizeObserver(this.handleResize);
      this.resizes.observe(vp);
      if (this.contentEl) this.resizes.observe(this.contentEl);
    }
    this.setupSentinel();
    this.overflow.sync(vp);
    this.lastScrollHeight = vp.scrollHeight;
    if (this.follow) this.pin('auto');
    this.placed = vp.clientHeight > 0;
    return () => {
      vp.removeEventListener('scroll', this.handleScroll);
      this.overflow.disconnect();
      this.stopObserving?.();
      this.resizes?.disconnect();
      this.older?.stop();
      this.stopObserving = this.resizes = this.older = undefined;
      if (this.scrollFrame !== undefined) cancelAnimationFrame(this.scrollFrame);
      this.scrollFrame = undefined;
      clearTimeout(this.pinTimer);
      clearTimeout(this.announceTimer);
      clearTimeout(this.anchorTimer);
      clearTimeout(this.settleTimer);
      this.streaming.clear();
      this.unread.clear();
      this.announcer.stop();
    };
  });

  /** Scrolls to the latest message and resumes following. */
  @Method()
  async scrollToBottom(options: { behavior?: 'auto' | 'smooth' } = {}): Promise<void> {
    const behavior = options.behavior ? this.resolvedBehavior(options.behavior) : undefined;
    if (this.follow) {
      this._unread = 0;
      this.setMessage('');
      this.pin(behavior ?? this.resolvedBehavior());
      return;
    }
    // The watcher pins with the default behavior; an explicit one is applied after it.
    this.follow = true;
    if (behavior) this.pin(behavior);
  }

  /** Clears the unread count without scrolling. */
  @Method()
  async markRead(): Promise<void> {
    if (this._unread === 0) return;
    this._unread = 0;
    this.setMessage('');
    this.emptyTortillaChatScrollerChange.emit({ follow: this.follow, unread: 0 });
  }

  // ── Geometry ──────────────────────────────────────────────────────────────

  private distanceFromBottom(): number {
    const vp = this.viewportEl;
    if (!vp) return 0;
    return vp.scrollHeight - vp.scrollTop - vp.clientHeight;
  }

  private resolvedBehavior(requested?: 'auto' | 'smooth'): 'auto' | 'smooth' {
    const wanted = requested ?? this.behavior ?? 'smooth';
    return wanted === 'smooth' && prefersReducedMotion() ? 'auto' : wanted;
  }

  /** Scrolls the viewport to its end; scroll events until it settles are the log's own. */
  private pin(behavior: 'auto' | 'smooth') {
    const vp = this.viewportEl;
    if (!vp) return;
    this.lastScrollHeight = vp.scrollHeight;
    const distance = this.distanceFromBottom();
    if (distance <= 1) return; // already there: a scroll that would never fire an event
    const top = vp.scrollHeight - vp.clientHeight;
    if (behavior === 'smooth' && typeof vp.scrollTo === 'function') {
      // Scroll events until the animation settles are the log's own, not the reader's — but a
      // reader dragging the other way (the distance grows) takes over at once.
      this.pinning = true;
      this.lastDistance = distance;
      clearTimeout(this.pinTimer);
      this.pinTimer = setTimeout(() => (this.pinning = false), 800);
      vp.scrollTo({ top, behavior });
    } else {
      this.pinning = false;
      vp.scrollTop = top;
      this.lastScrollTop = this.prevTop = vp.scrollTop;
    }
  }

  private schedulePin() {
    if (this.scrollFrame !== undefined) return;
    const run = () => {
      this.scrollFrame = undefined;
      const vp = this.viewportEl;
      if (!this.follow || !vp) return;
      // Content grew and the reader flicked upward in the same frame: the viewport already sits
      // above where the log left it, well clear of the end. Pinning now would drag them back
      // down and swallow their scroll as the log's own — they take over instead.
      if (
        !this.pinning &&
        vp.scrollTop < this.lastScrollTop - 1 &&
        this.distanceFromBottom() > (this.threshold ?? 48)
      ) {
        this.follow = false;
        return;
      }
      this.pin(this.resolvedBehavior());
    };
    if (typeof requestAnimationFrame === 'function') this.scrollFrame = requestAnimationFrame(run);
    else run();
  }

  // ── Listeners ─────────────────────────────────────────────────────────────

  private handleScroll = () => {
    const vp = this.viewportEl;
    if (!vp) return;
    const distance = this.distanceFromBottom();
    const atEnd = distance <= (this.threshold ?? 48);
    // Only the reader moves the viewport up; content growing under them leaves `scrollTop` where
    // it was and widens the distance instead. A scroll event that widened the distance without
    // moving up is growth (a streamed line, an image) and a following log pins again.
    const movedUp = vp.scrollTop < this.prevTop - 1;
    const grew = vp.scrollHeight > this.lastScrollHeight + 1;
    this.prevTop = vp.scrollTop;
    if (this.anchorEl) {
      if (this.anchoring) {
        // The log's own scroll to the anchor; the reader's position is where it lands.
        this.trackAim(vp);
        this.lastScrollHeight = vp.scrollHeight;
        this.lastScrollTop = vp.scrollTop;
        return;
      }
      const movedDown = vp.scrollTop > this.lastScrollTop + 1;
      const filled = !this.spacerEl || this.spacerEl.style.height === '0px';
      if (movedUp) {
        this.releaseAnchor(); // the reader went back up: an ordinary pause
      } else if (!(atEnd && movedDown && filled)) {
        // Sitting at the anchor (which, with the spacer, is also the end) is not following:
        // only the reader scrolling down to the end of an answer that outgrew the viewport is.
        this.lastScrollHeight = vp.scrollHeight;
        this.lastScrollTop = vp.scrollTop;
        return;
      }
    }
    if (this.pinning) {
      if (atEnd || movedUp)
        this.pinning = false; // settled, or the reader took over
      else if (distance > this.lastDistance + 1 && grew) {
        this.pinning = false; // content grew while the pin was settling: pin again
        this.lastScrollHeight = vp.scrollHeight;
        if (this.follow) {
          this.schedulePin();
          return;
        }
      } else {
        this.lastDistance = distance;
        return;
      }
    }
    this.lastScrollHeight = vp.scrollHeight;
    this.lastScrollTop = vp.scrollTop;
    if (!atEnd && this.follow && grew && !movedUp) {
      this.schedulePin();
      return;
    }
    if (atEnd !== this.follow) {
      this.follow = atEnd; // the watcher clears the count and emits
    } else if (atEnd && this._unread > 0) {
      this._unread = 0;
      this.setMessage('');
      this.emptyTortillaChatScrollerChange.emit({ follow: true, unread: 0 });
    }
  };

  /**
   * The elements whose children are messages. A slotted list (`ol`, `ul`, `role="list"` or
   * `role="feed"`) is the message list, also with a banner or a date header beside it. Without
   * one, the log itself, plus the single slotted element when there is exactly one and it is a
   * wrapper rather than a message (not one the log already took for a message, not streaming).
   */
  private messageParents(): Element[] {
    const content = this.contentEl;
    if (!content) return [];
    const kids = Array.from(content.children);
    const list = kids.find((kid) => kid.matches(LIST_SELECTOR));
    if (list) return [list];
    const only = kids.length === 1 ? kids[0] : undefined;
    const wrapper =
      only && !this.messages.has(only) && !this.streaming.has(only) && !isStreaming(only);
    return wrapper ? [content, only] : [content];
  }

  private handleMutations = (records: MutationRecord[]) => {
    const vp = this.viewportEl;
    if (!vp) return;
    // A wheel turn and a message in the same frame: the mutation is seen before the scroll
    // event. The viewport already sits higher than where the log left it — the reader moved.
    if (this.follow && !this.pinning && vp.scrollTop < this.lastScrollTop - 1) this.follow = false;
    const parents = this.messageParents();
    const isMessage = (el: Element) => !!el.parentElement && parents.includes(el.parentElement);
    let appended = 0;
    let prepended = false;
    let finished = 0;
    let turn: Element | undefined;
    /** Every element this batch added, wherever it sits now. */
    const added = new Set<Element>();
    for (const record of records) {
      // Anything changing inside a message waiting to be read: it is not settled yet.
      const node = record.target as Node | undefined;
      if (this.unread.size && node) {
        const target = node.nodeType === 1 ? (node as Element) : node.parentElement;
        const owner = target && this.messageOf(target, parents);
        if (owner && this.unread.has(owner)) this.scheduleSettle();
      }
      if (record.type === 'attributes') {
        const el = record.target as Element;
        if (isStreaming(el)) {
          this.streaming.add(el);
        } else if (this.streaming.delete(el)) {
          // The stream ended: the message is complete, and that is when it arrived.
          if (!this.follow && isMessage(el) && !this.counted.has(el)) {
            this.counted.add(el);
            finished += 1;
          }
        }
        continue;
      }
      if (record.type !== 'childList') continue;
      record.removedNodes?.forEach((node) => {
        if (node.nodeType === 1) this.streaming.delete(node as Element);
      });
      record.addedNodes.forEach((node) => {
        if (node.nodeType === 1) added.add(node as Element);
      });
    }
    // Messages are the added elements that are now children of the list. Their position, among
    // the messages that were there before this batch, tells history from news.
    const earlier = (el: Element, step: 'previousElementSibling' | 'nextElementSibling') => {
      let sib = el[step];
      while (sib && added.has(sib)) sib = sib[step];
      return sib;
    };
    added.forEach((el) => {
      if (!el.isConnected || !isMessage(el)) {
        // Markup inside a message: still tracked for the streaming indicator.
        if (el.isConnected && isStreaming(el) && !this.insideStreaming(el)) this.streaming.add(el);
        return;
      }
      this.messages.add(el);
      if (isStreaming(el)) this.streaming.add(el);
      const history =
        !earlier(el, 'previousElementSibling') &&
        (this.olderPending || !!earlier(el, 'nextElementSibling'));
      if (history) {
        prepended = true;
        this.counted.add(el);
        this.spoken.add(el); // history is never read aloud
        return;
      }
      this.queueSpeech(el);
      if (!this.follow) this.counted.add(el);
      appended += 1;
      if (this.isOwnTurn(el)) turn = el;
    });
    if (prepended) turn = undefined;
    this._streaming = this.streaming.size > 0;
    if (turn) {
      this.startAnchor(turn);
      this.lastScrollHeight = vp.scrollHeight;
      return;
    }
    if (this.anchorEl) {
      // Anchored: the answer grows beneath the reader's turn, in view — neither pinned to the
      // bottom nor counted as unread. The spacer gives back the room the answer now fills, and
      // whatever changed height above the turn (a reply still streaming, a prepend) is scrolled
      // past so the turn stays where it is.
      this.updateSpacer();
      this.holdAnchor();
      this.lastScrollHeight = vp.scrollHeight;
      return;
    }
    if (prepended) {
      const delta = vp.scrollHeight - this.lastScrollHeight;
      if (delta > 0 && !this.follow) vp.scrollTop += delta;
      this.lastScrollHeight = vp.scrollHeight;
      this.older?.rearm();
    }
    if (this.follow) {
      this.schedulePin();
      return;
    }
    const arrived = appended + finished;
    if (arrived > 0) {
      this._unread += arrived;
      this.announceUnread();
      this.emptyTortillaChatScrollerChange.emit({ follow: false, unread: this._unread });
    }
    this.lastScrollHeight = vp.scrollHeight;
  };

  /** The message `node` belongs to (itself, or the message it sits inside), if any. */
  private messageOf(node: Element, parents: Element[]): Element | undefined {
    let el: Element | null = node;
    while (el && el !== this.contentEl) {
      if (el.parentElement && parents.includes(el.parentElement)) return el;
      el = el.parentElement;
    }
    return undefined;
  }

  // ── Reading new messages aloud ────────────────────────────────────────────

  /** A new message, to be read once it is complete and its content has settled. */
  private queueSpeech(el: Element) {
    if (this.spoken.has(el)) return;
    this.unread.add(el);
    this.scheduleSettle();
  }

  private scheduleSettle() {
    clearTimeout(this.settleTimer);
    this.settleTimer = setTimeout(() => this.speakSettled(), SETTLE_MS);
  }

  /**
   * Reads every waiting message that is complete, in the order they arrived, one announcer
   * entry each. A message still streaming waits for its marker to go (an attribute change
   * inside it re-schedules this); one taken out of the log is dropped.
   */
  private speakSettled() {
    for (const el of Array.from(this.unread)) {
      if (!el.isConnected || this.spoken.has(el)) {
        this.unread.delete(el);
        continue;
      }
      if (stillArriving(el)) continue;
      this.unread.delete(el);
      this.spoken.add(el);
      this.announcer.announce(contentText(el), this.logLive, 'polite');
    }
  }

  /** Whether `el` sits inside a message that is still streaming (excluding itself). */
  private insideStreaming(el: Element): boolean {
    let node = el.parentElement;
    const stop = this.contentEl;
    while (node && node !== stop) {
      if (this.streaming.has(node) || isStreaming(node)) return true;
      node = node.parentElement;
    }
    return false;
  }

  private handleResize = () => {
    const vp = this.viewportEl;
    if (!this.placed && vp && vp.clientHeight > 0) {
      // First shown: placed at once, like the mount pin, and in this callback — resize
      // observers run before the frame's intersection check, so the top sentinel sees the end.
      this.placed = true;
      if (this.follow && !this.anchorEl) {
        this.pin('auto');
        return;
      }
    }
    if (this.anchorEl) {
      this.updateSpacer();
      this.holdAnchor(); // an image above the turn loaded, say
    } else if (this.follow) this.schedulePin();
    else if (this.viewportEl) this.lastScrollHeight = this.viewportEl.scrollHeight;
  };

  // ── Anchored turns ────────────────────────────────────────────────────────

  private isOwnTurn(el: Element): boolean {
    const selector = this.anchorTurns;
    if (!selector || typeof el.matches !== 'function') return false;
    try {
      return el.matches(selector);
    } catch {
      return false; // an invalid selector anchors nothing
    }
  }

  private startAnchor(el: Element) {
    this.anchorEl = el;
    this._anchored = true;
    this.counted.add(el);
    this.anchorY = this.anchorAim = undefined;
    if (this.follow) this.follow = false; // the watcher emits
    const place = () => {
      const vp = this.viewportEl;
      if (!vp || this.anchorEl !== el) return;
      // The log holds the turn itself while anchored (`holdAnchor`): the browser's own scroll
      // anchoring would follow a growing message above it instead, and a smooth scroll in
      // flight undoes its corrections.
      vp.style.setProperty('overflow-anchor', 'none');
      this.updateSpacer();
      const top = vp.scrollTop + this.anchorOffset(vp, el);
      this.anchorY = top;
      const behavior = this.resolvedBehavior();
      this.anchoring = true;
      clearTimeout(this.anchorTimer);
      this.anchorTimer = setTimeout(
        () => {
          this.anchoring = false;
          const aim = this.anchorAim;
          this.anchorAim = undefined;
          // A placement re-aimed late may still be on its way: finish it, so the turn is in
          // place before holding starts.
          if (aim !== undefined && this.anchorEl === el && Math.abs(vp.scrollTop - aim) > 1) {
            vp.scrollTop = aim;
            this.lastScrollTop = this.prevTop = vp.scrollTop;
          }
        },
        behavior === 'smooth' ? 800 : 0,
      );
      if (behavior === 'smooth' && typeof vp.scrollTo === 'function') {
        this.aim(vp, top);
      } else vp.scrollTop = top;
      this.lastScrollTop = this.prevTop = vp.scrollTop;
    };
    // After the frame that lays the new message out.
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(place);
    else place();
  }

  /** The turn's distance below the top edge of the viewport's scrolling box. */
  private anchorOffset(vp: HTMLElement, el: Element): number {
    return el.getBoundingClientRect().top - vp.getBoundingClientRect().top - (vp.clientTop || 0);
  }

  /**
   * Content above the anchored turn changed height (a reply above still streaming, an image
   * loading, a prepend): scrolls by the same amount, so the turn stays where the reader sees it
   * and the spacer below never turns into an empty gap. Measured in content coordinates, so the
   * reader's own scrolling is never undone.
   */
  private holdAnchor() {
    const vp = this.viewportEl;
    const el = this.anchorEl;
    if (!vp || !el || this.anchorY === undefined || typeof el.getBoundingClientRect !== 'function')
      return;
    const y = vp.scrollTop + this.anchorOffset(vp, el);
    const shift = y - this.anchorY;
    this.anchorY = y;
    if (Math.abs(shift) < 0.5) return;
    if (this.anchorAim !== undefined) {
      // The placement scroll is still on its way to where the turn was: aim it at where it is.
      this.aim(vp, this.anchorAim + shift);
      return;
    }
    vp.scrollTop += shift;
    this.lastScrollTop = this.prevTop = vp.scrollTop;
  }

  /** Starts (or re-aims) the smooth placement scroll. */
  private aim(vp: HTMLElement, top: number) {
    this.anchorAim = top;
    this.aimGap = Math.abs(vp.scrollTop - top);
    vp.scrollTo({ top, behavior: 'smooth' });
  }

  /**
   * A scroll event during the smooth placement: it only ever closes in on its target, so one
   * that moves away from it is the reader taking over — the placement is not re-aimed or
   * finished over them.
   */
  private trackAim(vp: HTMLElement) {
    if (this.anchorAim === undefined) return;
    const gap = Math.abs(vp.scrollTop - this.anchorAim);
    if (gap > this.aimGap + 1) this.anchorAim = undefined;
    else this.aimGap = gap;
  }

  /** The room below the content an anchored turn needs to reach the top of the viewport. */
  private updateSpacer() {
    const vp = this.viewportEl;
    const el = this.anchorEl;
    if (!vp || !el || !this.contentEl || !this.spacerEl) return;
    if (typeof el.getBoundingClientRect !== 'function') return;
    const below = this.contentEl.getBoundingClientRect().bottom - el.getBoundingClientRect().top;
    this.spacerEl.style.height = `${Math.max(0, vp.clientHeight - below)}px`;
  }

  private releaseAnchor() {
    if (!this.anchorEl) return;
    this.anchorEl = undefined;
    this.anchoring = false;
    this.anchorY = this.anchorAim = undefined;
    clearTimeout(this.anchorTimer);
    this._anchored = false;
    // Set directly, not through a render: a pin that follows reads the height at once.
    if (this.spacerEl) this.spacerEl.style.height = '0px';
    this.viewportEl?.style.removeProperty('overflow-anchor');
  }

  // ── Older messages ────────────────────────────────────────────────────────

  private setupSentinel() {
    this.older?.stop();
    this.older = undefined;
    this.olderArmed = true;
    if (!(this.loadOlder ?? false) || !this.sentinelEl || !this.viewportEl) return;
    this.older = observeSentinel(this.sentinelEl, { root: this.viewportEl }, (visible) => {
      if (visible && this.olderArmed) {
        this.olderArmed = false;
        this.emptyTortillaChatScrollerLoadOlder.emit();
      } else if (!visible) this.olderArmed = true;
    });
  }

  // ── Announcements ─────────────────────────────────────────────────────────

  private setMessage(text: string) {
    clearTimeout(this.announceTimer);
    this._message = text;
  }

  private announceUnread() {
    clearTimeout(this.announceTimer);
    this.announceTimer = setTimeout(() => {
      if (this.follow || this._unread === 0) return;
      this._message = formatCount(
        this.unreadLabel ?? UNREAD_LABEL,
        this._unread,
        resolveLocale(this.host, this.locale),
      );
    }, 400);
  }

  /** Back to the end, and focus on the log itself: a reader names it ("Team chat, log"). */
  private handleJump = () => {
    this.scrollToBottom();
    this.contentEl?.focus({ preventScroll: true });
  };

  render() {
    const follow = this.follow ?? true;
    const unread = this._unread;
    const jumpText =
      unread === 0
        ? (this.jumpLabelRead ?? 'Jump to latest')
        : formatCount(
            this.jumpLabel ?? 'Jump to latest ({count})',
            unread,
            resolveLocale(this.host, this.locale),
          );
    const showJump = !follow && (unread > 0 || (this.jumpMode ?? 'unread') === 'paused');
    return (
      <div
        data-empty-tortilla-component-name="chat-scroller"
        data-state={this._anchored ? 'anchored' : follow ? 'following' : 'paused'}
        data-unread={unread}
        data-streaming={this._streaming ? 'true' : null}
        class={this.outerClass}
      >
        <SrStatus part="status" text={this._message} live={this.live} />
        <div data-part="message-status" style={SR_ONLY_STYLE} ref={this.announcer.attach} />
        {/* The log is the Tab stop, not the viewport around it (see the class doc). */}
        <empty-tortilla-scroll-area focusable={false} viewportClass={this.viewportClass}>
          <div
            data-part="top-sentinel"
            class={this.topSentinelClass}
            hidden={!(this.loadOlder ?? false)}
            aria-hidden="true"
            ref={(el) => (this.sentinelEl = el)}
            style={{ height: '1px', pointerEvents: 'none' }}
          />
          <div
            data-part="content"
            // A log by role, never the live region: the announcer reads each message whole.
            {...quietLiveRole('log')}
            aria-label={this.label ?? 'Conversation'}
            tabIndex={this.logTabIndex}
            class={this.contentClass}
            ref={(el) => (this.contentEl = el)}
          >
            <slot />
          </div>
          <div
            data-part="anchor-spacer"
            aria-hidden="true"
            hidden={!this.anchorTurns}
            ref={(el) => (this.spacerEl = el)}
          />
        </empty-tortilla-scroll-area>
        <button
          type="button"
          data-part="jump"
          class={this.jumpClass}
          hidden={!showJump}
          onClick={this.handleJump}
        >
          {jumpText}
        </button>
      </div>
    );
  }
}
