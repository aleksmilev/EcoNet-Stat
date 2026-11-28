import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";

import type { DatasetScope } from "@/api/types";
import { ScopeContext } from "@/context/scopeContext";

export function ScopeProvider({ children }: { children: React.ReactNode }) {
  const [params, setParams] = useSearchParams();
  const raw = params.get("scope");
  const scope: DatasetScope = raw === "DEMO" ? "DEMO" : "LIVE";

  const setScope = useCallback(
    (next: DatasetScope) => {
      const p = new URLSearchParams(params);
      if (next === "LIVE") {
        p.delete("scope");
      } else {
        p.set("scope", "DEMO");
      }
      setParams(p, { replace: true });
    },
    [params, setParams],
  );

  const value = useMemo(() => ({ scope, setScope }), [scope, setScope]);
  return <ScopeContext.Provider value={value}>{children}</ScopeContext.Provider>;
}