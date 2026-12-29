import { readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { walk } from "./files";

export interface RecordedResponse {
  method: string;
  url: string;
  status: number;
  headers: Record<string, string>;
  body: string;
  sourceUrl: string;
  recordedAt: string;
}

export interface FixtureFile {
  path: string;
  content: string;
}

const CREDENTIAL_QUERY = /(?:api[_-]?key|access[_-]?token|token|authorization|auth|cookie|secret|signature)/i;
const CREDENTIAL_HEADER = /^(?:authorization|proxy-authorization|cookie|set-cookie)$/i;
const IMAGE_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="450" viewBox="0 0 300 450"><rect width="300" height="450" fill="#24180f"/></svg>';

export function sanitizeRecording(recording: RecordedResponse): RecordedResponse {
  const url = new URL(recording.url);
  for (const name of [...url.searchParams.keys()]) {
    if (CREDENTIAL_QUERY.test(name)) url.searchParams.delete(name);
  }
  const sourceUrl = new URL(recording.sourceUrl);
  for (const name of [...sourceUrl.searchParams.keys()]) {
    if (CREDENTIAL_QUERY.test(name)) sourceUrl.searchParams.delete(name);
  }
  const headers = Object.fromEntries(
    Object.entries(recording.headers)
      .filter(([name]) => !CREDENTIAL_HEADER.test(name))
      .map(([name, value]) => [name.toLowerCase(), value]),
  );
  return { ...recording, url: url.toString(), sourceUrl: sourceUrl.toString(), headers };
}

export function normalizeRequestUrl(input: string): string {
  const url = new URL(input);
  const entries = [...url.searchParams.entries()]
    .filter(([name]) => !CREDENTIAL_QUERY.test(name))
    .sort(([left], [right]) => left.localeCompare(right));
  const search = new URLSearchParams(entries).toString();
  return `${url.protocol.toLowerCase()}//${url.host.toLowerCase()}${url.pathname}${search ? `?${search}` : ""}`;
}

export function findFixtureSecrets(files: FixtureFile[]): string[] {
  const problems: string[] = [];
  for (const file of files) {
    file.content.split("\n").forEach((line, index) => {
      if (
        /[?&]api[_-]?key=[^&\s"]+/i.test(line) ||
        /"(?:authorization|cookie|set-cookie)"\s*:\s*"[^"]+"/i.test(line)
      ) {
        problems.push(`${file.path}:${index + 1}: credential material in fixture`);
      }
    });
  }
  return problems;
}

export function readRecordedResponses(directory: string): RecordedResponse[] {
  return walk(directory, (name) => name.endsWith(".json")).flatMap((path) => {
    const parsed = JSON.parse(readFileSync(path, "utf8")) as RecordedResponse | RecordedResponse[];
    return Array.isArray(parsed) ? parsed : [parsed];
  });
}

export function writeFixtureName(recording: RecordedResponse): string {
  const url = new URL(recording.url);
  const path = `${url.hostname}${url.pathname}`.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "");
  const query = [...url.searchParams].map(([key, value]) => `${key}-${value}`).join("-").replace(/[^a-zA-Z0-9-]+/g, "-");
  const digest = createHash(recording.method + normalizeRequestUrl(recording.url));
  return `${path.slice(0, 80)}-${query.slice(0, 40)}-${digest}.json`.replace(/-+/g, "-");
}

function createHash(value: string): string {
  let hash = 2166136261;
  for (const character of value) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export class FixtureReplay {
  readonly #byKey = new Map<string, RecordedResponse[]>();
  readonly #used = new Map<string, number>();
  readonly #unmatched: string[] = [];

  constructor(recordings: RecordedResponse[]) {
    for (const recording of recordings) {
      const key = `${recording.method.toUpperCase()} ${normalizeRequestUrl(recording.url)}`;
      const responses = this.#byKey.get(key) ?? [];
      responses.push(sanitizeRecording(recording));
      this.#byKey.set(key, responses);
    }
  }

  response(method: string, url: string): RecordedResponse | null {
    if (!this.isThirdParty(url)) return null;
    const parsed = new URL(url);
    if (method.toUpperCase() === "GET" && /(?:image\.tmdb\.org|m\.media-amazon\.com)$/.test(parsed.hostname)) {
      return {
        method: "GET",
        url,
        status: 200,
        headers: { "content-type": "image/svg+xml" },
        body: IMAGE_SVG,
        sourceUrl: url,
        recordedAt: "",
      };
    }
    const key = `${method.toUpperCase()} ${normalizeRequestUrl(url)}`;
    const responses = this.#byKey.get(key);
    if (!responses?.length) return null;
    const index = this.#used.get(key) ?? 0;
    this.#used.set(key, index + 1);
    return responses[Math.min(index, responses.length - 1)]!;
  }

  recordUnmatched(method: string, url: string): void {
    if (this.isThirdParty(url)) this.#unmatched.push(`${method.toUpperCase()} ${url}`);
  }

  assertNoUnmatchedRequests(): void {
    if (this.#unmatched.length > 0) {
      throw new Error(`Unrecorded request(s):\n${this.#unmatched.join("\n")}`);
    }
  }

  unmatchedRequests(): string[] {
    return [...this.#unmatched];
  }

  isThirdParty(url: string): boolean {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
    const host = parsed.hostname;
    return host !== "127.0.0.1" && host !== "localhost" && !host.endsWith(".leandjb.github.io") && host !== "leandjb.github.io";
  }
}

export function fixtureLabel(recording: RecordedResponse): string {
  return `${recording.method} ${recording.url} (${basename(join(recording.sourceUrl))})`;
}
