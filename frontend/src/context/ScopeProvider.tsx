import { useMemo } from "react";

import type { DatasetScope } from "@/api/types";
import { ScopeContext } from "@/context/scopeContext";

/** Single product dataset; API still uses DEMO scope under the hood. */
export const APP_DATASET_SCOPE: DatasetScope = "DEMO";

export function ScopeProvider({ children }: { children: React.ReactNode }) {
  const value = useMemo(
    () => ({
      scope: APP_DATASET_SCOPE,
      setScope: (_next: DatasetScope) => {
        /* Mode switch removed — dataset is fixed for the product UI. */
      },
    }),
    [],
  );
  return <ScopeContext.Provider value={value}>{children}</ScopeContext.Provider>;
}
