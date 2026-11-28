import { useContext } from "react";

import { ScopeContext } from "@/context/scopeContext";

export function useScope() {
  const ctx = useContext(ScopeContext);
  if (!ctx) {
    throw new Error("useScope requires ScopeProvider");
  }
  return ctx;
}