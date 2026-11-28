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
import { useQuery } from "@tanstack/react-query";

import {
  fetchSimulationHourly,
  fetchSimulationSector,
  fetchSimulationSectors,
  postSimulationEvaluate,
  postSimulationEvaluateAnnual,
} from "@/api/simulation";
import type {
  AnnualMonthlyResult,
  EvaluationResult,
  HourlyPoint,
  SectorParams,
  SectorView,
} from "@/lib/simulationTypes";

type MetricKey = "energy" | "cost" | "co2";
type Horizon = "annual" | "monthly";

type SimulationContextValue = {
  sectors: SectorView[];
  sectorsLoading: boolean;
  sectorsError: string | null;
  getSector: (id: string) => SectorView | undefined;
  params: SectorParams;
  setParams: (p: SectorParams) => void;
  patchParam: (key: keyof SectorParams, value: number) => void;
  resetParams: (sectorId: string) => void;
  applyPreset: (sectorId: string, params: SectorParams, presetId: string) => void;
  activePresetId: string | null;
  clearPreset: () => void;
  selectedElementId: string | null;
  setSelectedElementId: (id: string | null) => void;
  barMetric: MetricKey;
  setBarMetric: (m: MetricKey) => void;
  annualOpen: boolean;
  setAnnualOpen: (v: boolean) => void;
  timeHorizon: Horizon;
  setTimeHorizon: (h: Horizon) => void;
  amMetric: MetricKey;
  setAmMetric: (m: MetricKey) => void;
  selectedMonthIdx: number;
  setSelectedMonthIdx: (i: number) => void;
  /** Latest evaluation for the active workspace sector + params. */
  evaluation: EvaluationResult | null;
  annual: AnnualMonthlyResult | null;
  hourly: HourlyPoint[] | null;
  evaluationPending: boolean;
  evaluationError: string | null;
  annualError: string | null;
  annualPending: boolean;
  hourlyError: string | null;
  hourlyPending: boolean;
  activeSectorId: string | null;
  setActiveSectorId: (id: string | null) => void;
};

const SimulationContext = createContext<SimulationContextValue | null>(null);

const DEFAULT: SectorParams = { energyCut: 25, costCut: 25, co2Cut: 25, sync: 90 };
const DEBOUNCE_MS = 200;

export function SimulationProvider({ children }: { children: ReactNode }) {
  const [params, setParams] = useState<SectorParams>(DEFAULT);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [barMetric, setBarMetric] = useState<MetricKey>("energy");
  const [annualOpen, setAnnualOpen] = useState(false);
  const [timeHorizon, setTimeHorizon] = useState<Horizon>("annual");
  const [amMetric, setAmMetric] = useState<MetricKey>("energy");
  const [selectedMonthIdx, setSelectedMonthIdx] = useState(0);
  const [activeSectorId, setActiveSectorId] = useState<string | null>(null);
  const [debouncedParams, setDebouncedParams] = useState<SectorParams>(DEFAULT);

  const sectorsQuery = useQuery({
    queryKey: ["simulation-sectors"],
    queryFn: () => fetchSimulationSectors(),
    staleTime: 60_000,
  });

  const sectors = useMemo(
    () => sectorsQuery.data?.data ?? [],
    [sectorsQuery.data?.data],
  );
  const sectorById = useMemo(() => {
    const map = new Map<string, SectorView>();
    for (const s of sectors) map.set(s.id, s);
    return map;
  }, [sectors]);

  // Keep debounce timer for slider UX
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setDebouncedParams(params), DEBOUNCE_MS);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [params]);

  const sectorDetailQuery = useQuery({
    queryKey: ["simulation-sector", activeSectorId],
    queryFn: () => fetchSimulationSector(activeSectorId!),
    enabled: Boolean(activeSectorId),
    staleTime: 60_000,
  });

  useEffect(() => {
    const pack = sectorDetailQuery.data?.data;
    if (pack && !sectorById.has(pack.id)) {
      // no-op: catalog query is source of truth; detail fills gaps before catalog loads
    }
  }, [sectorDetailQuery.data, sectorById]);

  // Keep the previous result visible while params change within the same sector
  // (avoids blanking the workspace on every slider move), but never show another
  // sector's numbers after a sector switch.
  const keepWithinSector = useCallback(
    <T,>(prev: T | undefined, prevQuery: { queryKey: readonly unknown[] } | undefined) =>
      prevQuery?.queryKey[1] === activeSectorId ? prev : undefined,
    [activeSectorId],
  );

  const evalQuery = useQuery({
    queryKey: ["simulation-evaluate", activeSectorId, debouncedParams],
    placeholderData: keepWithinSector,
    queryFn: ({ signal }) => postSimulationEvaluate(activeSectorId!, debouncedParams, signal),
    enabled: Boolean(activeSectorId),
  });

  const annualQuery = useQuery({
    queryKey: ["simulation-evaluate-annual", activeSectorId, debouncedParams],
    placeholderData: keepWithinSector,
    queryFn: ({ signal }) =>
      postSimulationEvaluateAnnual(activeSectorId!, debouncedParams, signal),
    enabled: Boolean(activeSectorId),
  });

  const hourlyQuery = useQuery({
    queryKey: ["simulation-hourly", activeSectorId, debouncedParams],
    placeholderData: keepWithinSector,
    queryFn: ({ signal }) => fetchSimulationHourly(activeSectorId!, debouncedParams, signal),
    enabled: Boolean(activeSectorId),
  });

  const errMsg = (err: unknown) => (err instanceof Error ? err.message : "Грешка при заявка");

  const patchParam = useCallback((key: keyof SectorParams, value: number) => {
    setActivePresetId(null);
    setParams((prev) => ({ ...prev, [key]: value }));
  }, []);

  const resetParams = useCallback(
    (sectorId: string) => {
      const sector = sectorById.get(sectorId) ?? sectorDetailQuery.data?.data;
      setActiveSectorId(sectorId);
      setActivePresetId(null);
      const next = sector ? { ...sector.defaultParams } : { ...DEFAULT };
      setParams(next);
      setDebouncedParams(next);
      setSelectedElementId(sector?.defaultFocus ?? null);
    },
    [sectorById, sectorDetailQuery.data],
  );

  const applyPreset = useCallback(
    (sectorId: string, next: SectorParams, presetId: string) => {
      setActiveSectorId(sectorId);
      setParams({ ...next });
      setDebouncedParams({ ...next });
      setActivePresetId(presetId);
      const sector = sectorById.get(sectorId);
      setSelectedElementId(sector?.defaultFocus ?? null);
    },
    [sectorById],
  );

  const clearPreset = useCallback(() => setActivePresetId(null), []);

  const value = useMemo(
    () => ({
      sectors,
      sectorsLoading: sectorsQuery.isLoading,
      sectorsError: sectorsQuery.isError ? errMsg(sectorsQuery.error) : null,
      getSector: (id: string) =>
        sectorById.get(id) ??
        (sectorDetailQuery.data?.data?.id === id ? sectorDetailQuery.data.data : undefined),
      params,
      setParams,
      patchParam,
      resetParams,
      applyPreset,
      activePresetId,
      clearPreset,
      selectedElementId,
      setSelectedElementId,
      barMetric,
      setBarMetric,
      annualOpen,
      setAnnualOpen,
      timeHorizon,
      setTimeHorizon,
      amMetric,
      setAmMetric,
      selectedMonthIdx,
      setSelectedMonthIdx,
      evaluation: evalQuery.data?.data ?? null,
      annual: annualQuery.data?.data ?? null,
      hourly: hourlyQuery.data?.data ?? null,
      evaluationPending: evalQuery.isFetching,
      evaluationError: evalQuery.isError ? errMsg(evalQuery.error) : null,
      annualError: annualQuery.isError ? errMsg(annualQuery.error) : null,
      annualPending: annualQuery.isFetching,
      hourlyError: hourlyQuery.isError ? errMsg(hourlyQuery.error) : null,
      hourlyPending: hourlyQuery.isFetching,
      activeSectorId,
      setActiveSectorId,
    }),
    [
      sectors,
      sectorsQuery.isLoading,
      sectorsQuery.isError,
      sectorsQuery.error,
      sectorById,
      sectorDetailQuery.data,
      params,
      patchParam,
      resetParams,
      applyPreset,
      activePresetId,
      clearPreset,
      selectedElementId,
      barMetric,
      annualOpen,
      timeHorizon,
      amMetric,
      selectedMonthIdx,
      evalQuery.data,
      evalQuery.isFetching,
      evalQuery.isError,
      evalQuery.error,
      annualQuery.data,
      annualQuery.isFetching,
      annualQuery.isError,
      annualQuery.error,
      hourlyQuery.data,
      hourlyQuery.isFetching,
      hourlyQuery.isError,
      hourlyQuery.error,
      activeSectorId,
    ],
  );

  return <SimulationContext.Provider value={value}>{children}</SimulationContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components -- hook colocated with provider
export function useSimulation() {
  const ctx = useContext(SimulationContext);
  if (!ctx) throw new Error("useSimulation requires SimulationProvider");
  return ctx;
}
