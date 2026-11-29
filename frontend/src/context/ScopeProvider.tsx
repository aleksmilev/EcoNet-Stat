import { useMemo } from "react";

import type { DatasetScope } from "@/api/types";
import { ScopeContext } from "@/context/scopeContext";

/** The application serves a single dataset scope. */
export const APP_DATASET_SCOPE: DatasetScope = "LIVE";

export function ScopeProvider({ children }: { children: React.ReactNode }) {
  const value = useMemo(
    () => ({
      scope: APP_DATASET_SCOPE,
      // Mode switch removed — dataset is fixed for the product UI.
      setScope: () => undefined,
    }),
    [],
  );
  return <ScopeContext.Provider value={value}>{children}</ScopeContext.Provider>;
}
