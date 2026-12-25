/** Transient status messages: a DOM-free queue the page renders into its live region. */

export const DEFAULT_DURATION = 4000;
export const DEFAULT_MAX_VISIBLE = 3;

export type ToastType = "info" | "error";

export interface Toast {
  id: number;
  message: string;
  type: ToastType;
}

export interface ToastOptions {
  duration?: number;
  maxVisible?: number;
  onChange?: (items: readonly Toast[]) => void;
}

export function createToastQueue(options: ToastOptions = {}) {
  const duration = Number.isFinite(options.duration) ? options.duration! : DEFAULT_DURATION;
  const maxVisible = Number.isInteger(options.maxVisible) ? options.maxVisible! : DEFAULT_MAX_VISIBLE;
  let live: Toast[] = [];
  const timers = new Map<number, ReturnType<typeof setTimeout>>();
  let nextId = 1;

  const changed = () => options.onChange?.(live);

  function drop(id: number): boolean {
    const before = live.length;
    live = live.filter((t) => t.id !== id);
    const timer = timers.get(id);
    if (timer !== undefined) clearTimeout(timer);
    timers.delete(id);
    return live.length !== before;
  }

  return {
    show(message: string, opts: { type?: ToastType } = {}): Toast {
      const toast: Toast = { id: nextId++, message: String(message), type: opts.type === "error" ? "error" : "info" };
      live.push(toast);
      while (live.length > maxVisible) drop(live[0]!.id);
      if (duration > 0) timers.set(toast.id, setTimeout(() => dismiss(toast.id), duration));
      changed();
      return toast;
    },
    dismiss,
    clear(): void {
      for (const t of [...live]) drop(t.id);
      changed();
    },
    items: (): readonly Toast[] => live,
    count: () => live.length,
  };

  function dismiss(id: number): void {
    if (drop(id)) changed();
  }
}

export type ToastQueue = ReturnType<typeof createToastQueue>;
