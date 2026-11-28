import { Route, Routes } from "react-router-dom";

import { AppShell } from "@/components/AppShell";
import { ScopeProvider } from "@/context/ScopeProvider";
import { SimulationProvider } from "@/context/SimulationContext";
import { SectorCatalog } from "@/pages/SectorCatalog";
import { SectorWorkspace } from "@/pages/SectorWorkspace";

export default function App() {
  return (
    <ScopeProvider>
      <SimulationProvider>
        <AppShell>
          <Routes>
            <Route path="/" element={<SectorCatalog />} />
            <Route path="/sectors/:id" element={<SectorWorkspace />} />
          </Routes>
        </AppShell>
      </SimulationProvider>
    </ScopeProvider>
  );
}
