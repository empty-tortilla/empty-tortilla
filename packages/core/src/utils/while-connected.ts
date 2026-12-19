/**
 * Wiring that survives a DOM move, once.
 *
 * Moving an element — a keyed list re-order, a drag-and-drop list (`empty-tortilla-reorder`
 * itself), a portal or teleport, `appendChild` into another parent — fires
 * `disconnectedCallback` and then `connectedCallback` on it and on every custom element inside
 * it. Stencil runs `componentDidLoad` once per instance, so a component that wires listeners,
 * observers or timers in `componentDidLoad` and tears them down in `disconnectedCallback` goes
 * dead for good after the first move. This is the one pattern for that:
 *
 * ```ts
 * private wiring = whileConnected(() => {
 *   const stop = observeChildren(this.host, () => this.sync());
 *   this.el.addEventListener('click', this.onClick);
 *   return () => { stop(); this.el.removeEventListener('click', this.onClick); };
 * });
 * componentDidLoad() { this.wiring.start(); }
 * connectedCallback() { if (this.wiring.resume()) this.sync(); }
 * disconnectedCallback() { this.wiring.stop(); }
 * ```
 *
 * `setup` runs with the rendered refs in place and returns its teardown. It runs at most once
 * per connection: `start()` and `resume()` are no-ops while wired, so a double connect never
 * double-subscribes. `pnpm audit:composition` (rule `reconnect`) fails a component whose
 * `disconnectedCallback` tears something down with no way back on reconnect.
 */
export interface ConnectedWiring {
  /** From `componentDidLoad` (the rendered refs exist now): mark started and wire. */
  start(): void;
  /**
   * From `connectedCallback`: re-wire after a move. A no-op before `start()` — the first
   * connect comes before the first render — and while already wired. Returns `true` when it
   * re-wired, so the caller can re-read what changed while the element was detached.
   */
  resume(): boolean;
  /** From `disconnectedCallback`: tear down. `resume()` restores. */
  stop(): void;
  /**
   * Tear down and wire again now — for a prop that changes *what* is wired (a trigger mode,
   * an observer's margin). A no-op while not wired (before `start()`, or detached: the next
   * `resume()` wires with the current props anyway).
   */
  restart(): void;
  /** Whether the wiring is live right now. */
  readonly active: boolean;
}

export function whileConnected(setup: () => (() => void) | void): ConnectedWiring {
  let started = false;
  let teardown: (() => void) | null = null;
  const wire = () => {
    teardown = setup() || (() => {});
  };
  const unwire = () => {
    const t = teardown;
    teardown = null;
    t?.();
  };
  return {
    start() {
      started = true;
      if (!teardown) wire();
    },
    resume() {
      if (!started || teardown) return false;
      wire();
      return true;
    },
    stop: unwire,
    restart() {
      if (!teardown) return;
      unwire();
      wire();
    },
    get active() {
      return teardown !== null;
    },
  };
}
