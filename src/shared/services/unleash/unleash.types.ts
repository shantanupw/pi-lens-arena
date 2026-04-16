/**
 * Subset of unleash-proxy-client shapes (avoid direct dependency on proxy packages).
 * Keep in sync with Unleash / @pw-tech/unleash expectations.
 */
export type UnleashSdkEnv =
  | "production"
  | "pre-production"
  | "staging"
  | "development";

export type UnleashFlagConfig = {
  url: string | URL;
  clientKey: string;
  appName: string;
  environment?: string;
  refreshInterval?: number;
  /** Initial Unleash context so the first proxy request is already targeted (avoids a follow-up `updateContext` fetch). */
  context?: UnleashMutableContext;
};

export type UnleashMutableContext = {
  userId?: string;
  sessionId?: string;
  remoteAddress?: string;
  currentTime?: string;
  properties?: Record<string, string>;
};

/** Stable string for deduping `updateContext` calls (same logical context → one network round-trip). */
export function stableUnleashContextKey(
  ctx: UnleashMutableContext | undefined,
): string {
  if (!ctx) return "";
  const props = ctx.properties
    ? Object.keys(ctx.properties)
        .sort()
        .map((k) => `${k}=${ctx.properties![k]}`)
        .join("&")
    : "";
  return [
    ctx.userId ?? "",
    ctx.sessionId ?? "",
    ctx.remoteAddress ?? "",
    ctx.currentTime ?? "",
    props,
  ].join("|");
}
