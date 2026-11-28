import { Route, Routes } from "react-router-dom";

import { AppShell } from "@/components/AppShell";
import { ScopeProvider } from "@/context/ScopeProvider";
import { SectorCatalog } from "@/pages/SectorCatalog";
import { SectorWorkspace } from "@/pages/SectorWorkspace";

export default function App() {
  return (
    <ScopeProvider>
      <AppShell>
        <Routes>
          <Route path="/" element={<SectorCatalog />} />
          <Route path="/sectors/:id" element={<SectorWorkspace />} />
        </Routes>
      </AppShell>
    </ScopeProvider>
  );
}