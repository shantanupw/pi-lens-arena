import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { FlagProvider, useUnleashContext } from "@pw-tech/unleash/react";

import { buildUnleashFlagConfig } from "./unleash.config";
import {
  stableUnleashContextKey,
  type UnleashMutableContext,
} from "./unleash.types";

function mergeProperties(
  base: Record<string, string> | undefined,
  patch: Record<string, string> | undefined,
): Record<string, string> | undefined {
  if (!base && !patch) return undefined;
  return { ...(base ?? {}), ...(patch ?? {}) };
}

export type UnleashContextManagerApi = {
  updateUnleashContext: (patch: UnleashMutableContext) => void;
  currentContext: UnleashMutableContext;
};

const UnleashManagerContext = createContext<UnleashContextManagerApi | null>(
  null,
);

export function useUnleashContextManager(): UnleashContextManagerApi {
  const ctx = useContext(UnleashManagerContext);
  if (!ctx) {
    throw new Error(
      "useUnleashContextManager must be used within ContextManagedFlagProvider",
    );
  }
  return ctx;
}

function UnleashContextUpdater() {
  const updateClient = useUnleashContext();
  const { currentContext } = useUnleashContextManager();
  const lastSentKeyRef = useRef<string | null>(null);
  const skipFirstSyncRef = useRef(true);

  useEffect(() => {
    const key = stableUnleashContextKey(currentContext);
    // First run: client was created with the same `context` in FlagProvider config — skip duplicate fetch.
    if (skipFirstSyncRef.current) {
      skipFirstSyncRef.current = false;
      lastSentKeyRef.current = key;
      return;
    }
    if (lastSentKeyRef.current === key) return;
    lastSentKeyRef.current = key;
    void updateClient(currentContext);
  }, [updateClient, currentContext]);

  return null;
}

type ContextManagedFlagProviderProps = {
  children: ReactNode;
  /** Synced when the logged-in user is resolved. */
  userId: string;
  /** Initial static properties (e.g. client type). */
  initialProperties?: Record<string, string>;
};

/**
 * FlagProvider + mutable Unleash context with deep-merge for `properties`.
 */
export function ContextManagedFlagProvider({
  children,
  userId,
  initialProperties = {},
}: ContextManagedFlagProviderProps) {
  const flagConfig = useMemo(
    () => ({
      ...buildUnleashFlagConfig(),
      context: {
        userId,
        properties: { ...initialProperties },
      },
    }),
    [userId, initialProperties],
  );

  const [contextState, setContextState] = useState<UnleashMutableContext>(
    () => ({
      userId,
      properties: { ...initialProperties },
    }),
  );

  useEffect(() => {
    setContextState((prev) => ({
      ...prev,
      userId,
    }));
  }, [userId]);

  const updateUnleashContext = useCallback((patch: UnleashMutableContext) => {
    setContextState((prev) => ({
      ...prev,
      ...patch,
      properties: mergeProperties(prev.properties, patch.properties),
    }));
  }, []);

  const value = useMemo<UnleashContextManagerApi>(
    () => ({
      updateUnleashContext,
      currentContext: contextState,
    }),
    [updateUnleashContext, contextState],
  );

  return (
    <UnleashManagerContext.Provider value={value}>
      <FlagProvider config={flagConfig}>
        <UnleashContextUpdater />
        {children}
      </FlagProvider>
    </UnleashManagerContext.Provider>
  );
}
