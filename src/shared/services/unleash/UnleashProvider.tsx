import { useEffect, useMemo, useState, type ReactNode } from "react";

import { useTokenListener } from "@/shared/hooks/useTokenListener";
import { getStoredUserIdString } from "@/shared/utils/storage/userStorage";

import { ContextManagedFlagProvider } from "./UnleashContextManager";
import { initializeUnleashSDK } from "./unleash.sdk";
import { isUnleashConfigured } from "./unleash.config";

type UnleashProviderProps = {
  children: ReactNode;
};

/**
 * Mounts Unleash only when a bearer token exists and proxy env is configured.
 * Keeps public routes free of FlagProvider so `useVariant` / `useFlag` stay off login/landing unless you wrap them.
 */
export function UnleashProvider({ children }: UnleashProviderProps) {
  const { token, isInitialized } = useTokenListener();
  const [userId, setUserId] = useState("");
  const [userHydrated, setUserHydrated] = useState(false);

  const clientType = process.env.PUBLIC_CLIENT_TYPE ?? "";
  const initialProperties = useMemo((): Record<string, string> => {
    return clientType ? { clientType } : {};
  }, [clientType]);

  useEffect(() => {
    if (!token || !isInitialized) {
      setUserId("");
      setUserHydrated(false);
      return;
    }

    setUserHydrated(false);
    let cancelled = false;
    void getStoredUserIdString().then((id) => {
      if (!cancelled) {
        setUserId(id);
        setUserHydrated(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [token, isInitialized]);

  const configured = isUnleashConfigured();
  const active = isInitialized && Boolean(token) && configured;

  if (active && token) {
    initializeUnleashSDK(token);
  }

  if (!active) {
    return <>{children}</>;
  }

  // Mount FlagProvider only after we know userId so the first proxy request is not repeated for "" → id.
  if (!userHydrated) {
    return <>{children}</>;
  }

  return (
    <ContextManagedFlagProvider
      key={token}
      initialProperties={initialProperties}
      userId={userId}
    >
      {children}
    </ContextManagedFlagProvider>
  );
}
