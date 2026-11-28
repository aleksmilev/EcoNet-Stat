import { createContext } from "react";

import type { DatasetScope } from "@/api/types";

export type ScopeContextValue = {
  scope: DatasetScope;
  setScope: (s: DatasetScope) => void;
};

export const ScopeContext = createContext<ScopeContextValue | null>(null);