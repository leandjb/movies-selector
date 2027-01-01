export type ContainerService = "browser-test" | "e2e" | "e2e-live" | "e2e-record";

export function assertProjectContainer(
  service: ContainerService,
  environment: Record<string, string | undefined> = process.env,
): void {
  if (environment.SHORTLIST_CONTAINER === "1") return;
  throw new Error(`Run this suite through Docker Compose: docker compose run --rm ${service}`);
}
