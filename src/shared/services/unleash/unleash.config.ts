import type { UnleashFlagConfig, UnleashSdkEnv } from "./unleash.types";

/** Maps build-time PUBLIC_ENV to Unleash dashboard environment names (proxy `environment` field). */
export const mapAppEnvToUnleashEnvironment: Record<string, string> = {
  development: "development",
  /** Staging builds use Unleash `development` so flags match the dev dashboard. */
  staging: "development",
  prod: "production",
  production: "production",
  system: "development",
  "pre-prod": "pre-production",
};

/**
 * Maps PUBLIC_ENV to @pw-tech/unleash SDK `env` (analytics / experiment API routing).
 * Keep aligned with Unleash and internal analytics expectations.
 */
export function getUnleashSdkEnv(): UnleashSdkEnv {
  const appEnv = process.env.PUBLIC_ENV ?? "development";
  const table: Record<string, UnleashSdkEnv> = {
    development: "development",
    /** Align with proxy: staging app build uses Unleash development environment. */
    staging: "development",
    prod: "production",
    production: "production",
    system: "development",
    "pre-prod": "pre-production",
  };
  return table[appEnv] ?? "development";
}

export function getUnleashProxyUrl(): string {
  return (process.env.PUBLIC_UNLEASH_PROXY_URL ?? "").trim();
}

export function getUnleashClientKey(): string {
  return (process.env.PUBLIC_UNLEASH_CLIENT_KEY ?? "").trim();
}

export function isUnleashConfigured(): boolean {
  const url = getUnleashProxyUrl();
  const key = getUnleashClientKey();
  return Boolean(url && key);
}

/** Static FlagProvider client config (runtime context is pushed via `updateContext`). */
export function buildUnleashFlagConfig(): UnleashFlagConfig {
  const appEnv = process.env.PUBLIC_ENV ?? "development";
  const environment =
    mapAppEnvToUnleashEnvironment[appEnv] ??
    mapAppEnvToUnleashEnvironment.development;

  return {
    url: getUnleashProxyUrl(),
    clientKey: getUnleashClientKey(),
    appName: "pi-lens-web",
    environment,
    refreshInterval: 900,
  };
}
