export type RemoteKey =
  | "Enter"
  | "ArrowLeft"
  | "ArrowUp"
  | "ArrowRight"
  | "ArrowDown"
  | "Escape"
  | "Back";

export interface RemoteKeyEvent {
  key: string;
  keyCode?: number;
  which?: number;
}

const supportedKeys = new Set<RemoteKey>([
  "Enter",
  "ArrowLeft",
  "ArrowUp",
  "ArrowRight",
  "ArrowDown",
  "Escape",
  "Back",
]);

const numericKeys = new Map<number, RemoteKey>([
  [13, "Enter"],
  [37, "ArrowLeft"],
  [38, "ArrowUp"],
  [39, "ArrowRight"],
  [40, "ArrowDown"],
  [461, "Back"],
]);

export function normalizeRemoteKey(event: RemoteKeyEvent): RemoteKey | null {
  if (supportedKeys.has(event.key as RemoteKey)) return event.key as RemoteKey;
  if (event.key === "GoBack" || event.key === "BrowserBack") return "Back";
  return numericKeys.get(event.keyCode || event.which || 0) ?? null;
}
