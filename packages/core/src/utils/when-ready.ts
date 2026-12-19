import { observeMutations, type MutationWatch } from './observe-children';

/** What `whenReady` takes besides the attempt. */
export interface WhenReadyOptions {
  /**
   * Also try again after every DOM change under this node: children added or removed, and any
   * attribute (Stencil's `hydrated` class, `hidden`, `tabindex`, a `style`). This lasts until
   * the attempt succeeds or the wait is stopped, whatever `frames` says.
   */
  root?: Node | null;
  /** Also try once a frame, for this many frames (default 60, about a second). */
  frames?: number;
}

/**
 * Runs `attempt` now, and again until it returns `true`: after each DOM change under `root`,
 * and once a frame for up to `frames` frames. Returns the function that stops trying. Call it
 * when the wait no longer applies (the panel closed, the host was disconnected), always when
 * `root` is set.
 *
 * It is for work that needs a composed child to have rendered: a calendar's day buttons, a
 * listbox's options, a menu's trigger. It works the same in every build:
 * - Not `componentOnReady()`: only the lazy-loaded build (`www`, the loader) gives elements
 *   that method. The custom-elements build (`dist/components`, which Storybook and the
 *   framework wrappers load) does not.
 * - Not a timer: a child that a re-render creates renders in a microtask after that render,
 *   and it stays `visibility: hidden` (so it cannot take focus or be measured) until Stencil
 *   marks it `hydrated`. A `setTimeout` runs after that frame has painted. A mutation
 *   observer's callback runs right after each of those changes, before the paint, so the
 *   attempt that succeeds lands in the frame that first shows the child.
 *
 * The frame retries cover what changes without a mutation (a stylesheet, the top layer).
 * When `attempt` fails, it must not change the DOM under `root`, or it would run itself again.
 */
export function whenReady(attempt: () => boolean, options: WhenReadyOptions = {}): () => void {
  const { root, frames = 60 } = options;
  const raf = typeof requestAnimationFrame === 'function';
  let stopped = false;
  let frame: number | null = null;
  let watch: MutationWatch | null = null;
  const stop = () => {
    stopped = true;
    watch?.stop();
    watch = null;
    if (frame !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
    frame = null;
  };
  const run = () => {
    if (stopped) return true;
    if (!attempt()) return false;
    stop();
    return true;
  };
  if (run()) return stop;
  if (root) {
    watch = observeMutations(root, () => void run(), {
      childList: true,
      subtree: true,
      attributes: true,
    });
  }
  const onFrame = (left: number) => {
    frame = null;
    if (run() || left <= 0) return;
    frame = requestAnimationFrame(() => onFrame(left - 1));
  };
  if (frames > 0 && raf) frame = requestAnimationFrame(() => onFrame(frames - 1));
  return stop;
}
