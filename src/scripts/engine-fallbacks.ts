export class EngineFallbacks {
  readonly document: Document;
  private readonly flexGapSupported: (document: Document) => boolean;

  constructor(document: Document, flexGapSupported: (document: Document) => boolean = measureFlexGap) {
    this.document = document;
    this.flexGapSupported = flexGapSupported;
  }

  detect(): void {
    try {
      this.document.querySelector(":focus-visible");
      this.document.documentElement.removeAttribute("data-focus-fallback");
    } catch {
      this.document.documentElement.setAttribute("data-focus-fallback", "");
    }

    if (this.flexGapSupported(this.document)) {
      this.document.documentElement.removeAttribute("data-flex-gap-fallback");
    } else {
      this.document.documentElement.setAttribute("data-flex-gap-fallback", "");
    }
  }
}

function measureFlexGap(document: Document): boolean {
  const probe = document.createElement("div");
  probe.style.display = "flex";
  probe.style.flexDirection = "column";
  probe.style.position = "absolute";
  probe.style.visibility = "hidden";
  probe.style.rowGap = "1px";
  probe.append(document.createElement("span"), document.createElement("span"));
  (document.body ?? document.documentElement).append(probe);
  try {
    return probe.scrollHeight === 1;
  } finally {
    probe.remove();
  }
}
