import type { Page } from "playwright";

export const ENGINE_BASELINE = {
  syntax: {
    nodeTypes: ["OptionalMemberExpression", "OptionalCallExpression", "ClassPrivateMethod", "StaticBlock"] as const,
    operators: ["??", "??=", "||=", "&&="] as const,
  },
  runtimeApis: [
    { owner: "Array.prototype", member: "at" },
    { owner: "String.prototype", member: "at" },
    { owner: "Element.prototype", member: "replaceChildren" },
    { owner: "Object", member: "hasOwn" },
    { owner: "window", member: "structuredClone" },
    { owner: "Array.prototype", member: "findLast" },
    { owner: "Array.prototype", member: "findLastIndex" },
    { owner: "String.prototype", member: "replaceAll" },
    { owner: "Promise", member: "any" },
    { owner: "AbortSignal.prototype", member: "timeout" },
    { owner: "AbortSignal.prototype", member: "any" },
    { owner: "Crypto.prototype", member: "randomUUID" },
    { owner: "Array.prototype", member: "toReversed" },
    { owner: "Array.prototype", member: "toSorted" },
    { owner: "Array.prototype", member: "toSpliced" },
    { owner: "Array.prototype", member: "with" },
  ] as const,
  css: {
    floorEquivalentRequired: ["inset", ":focus-visible", "gap", "row-gap", "column-gap", "aspect-ratio"] as const,
    enhancementOnly: ["scrollbar-width", "corner-shape", "backdrop-filter"] as const,
  },
} as const;

type RuntimeApi = (typeof ENGINE_BASELINE.runtimeApis)[number];

function removeOwnedMembers(owner: object, ownerName: RuntimeApi["owner"]): () => void {
  const descriptors = ENGINE_BASELINE.runtimeApis
    .filter((api) => api.owner === ownerName)
    .map((api) => [api.member, Object.getOwnPropertyDescriptor(owner, api.member)] as const);

  for (const [member] of descriptors) Reflect.deleteProperty(owner, member);

  return () => {
    for (const [member, descriptor] of descriptors) {
      if (descriptor) Object.defineProperty(owner, member, descriptor);
    }
  };
}

export function removeJsdomPost79DomApis(window: { Element: { prototype: object } }): () => void {
  return removeOwnedMembers(window.Element.prototype, "Element.prototype");
}

export function withoutPost79ArrayApis<T>(action: () => T): T {
  const originalAt = Array.prototype.at;
  const restore = removeOwnedMembers(Array.prototype, "Array.prototype");
  const descriptor = Object.getOwnPropertyDescriptor(Array.prototype, "at");
  Object.defineProperty(Array.prototype, "at", {
    configurable: true,
    writable: true,
    value(this: unknown[], index: number) {
      const caller = new Error().stack?.split("\n")[2] ?? "";
      if (caller.includes("/src/")) throw new TypeError("Array.prototype.at is unavailable on Chromium 79");
      return originalAt.call(this, index);
    },
  });
  try {
    return action();
  } finally {
    if (descriptor) Object.defineProperty(Array.prototype, "at", descriptor);
    else Reflect.deleteProperty(Array.prototype, "at");
    restore();
  }
}

export async function removePost79ApisBeforePlaywrightLoad(page: Pick<Page, "addInitScript">): Promise<void> {
  await page.addInitScript((runtimeApis: readonly RuntimeApi[]) => {
    const owners: Record<RuntimeApi["owner"], object> = {
      "Array.prototype": Array.prototype,
      "String.prototype": String.prototype,
      "Element.prototype": Element.prototype,
      Object,
      window,
      Promise,
      "AbortSignal.prototype": AbortSignal.prototype,
      "Crypto.prototype": Crypto.prototype,
    };
    for (const { owner, member } of runtimeApis) Reflect.deleteProperty(owners[owner], member);
  }, ENGINE_BASELINE.runtimeApis);
}
