import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { evaluateScenario, fetchScenarioTemplates } from "@/api/client";
import type {
  DatasetScope,
  ScenarioEvaluatePayload,
  ScenarioTemplate,
  TopologyEdge,
  TopologyGraph as TopologyGraphData,
} from "@/api/types";
import { isScenarioSupported } from "@/api/types";
import { ImpactChart } from "@/components/ImpactChart";
import { MetricsTable } from "@/components/MetricsTable";
import { PresetCatalog } from "@/components/PresetCatalog";
import { RelationshipInspector } from "@/components/RelationshipInspector";
import { ScenarioControls } from "@/components/ScenarioControls";
import { ScenarioKpiStrip } from "@/components/ScenarioKpiStrip";
import { TopologyGraph } from "@/components/TopologyGraph";
import {
  SCENARIO_DEBOUNCE_MS,
  buildEffectByNodeId,
  shouldApplyEvaluateResult,
} from "@/lib/scenario";

const BASELINE_PERIOD = "2025";

export function ScenarioExplorer({
  sectorId,
  scope,
  topology,
  topologyLoading,
  selectedEdge,
  onSelectEdge,
}: {
  sectorId: string;
  scope: DatasetScope;
  topology: TopologyGraphData | undefined;
  topologyLoading: boolean;
  selectedEdge: TopologyEdge | null;
  onSelectEdge: (edge: TopologyEdge | null) => void;
}) {
  const templatesQuery = useQuery({
    queryKey: ["scenario-templates", sectorId, scope],
    queryFn: () => fetchScenarioTemplates(scope, sectorId),
    enabled: Boolean(sectorId),
  });

  const templatesPayload = templatesQuery.data?.data;
  const templates = useMemo(
    () => templatesPayload?.templates ?? [],
    [templatesPayload],
  );
  const templatesReason = templatesPayload?.reason ?? null;
  const [activeTemplate, setActiveTemplate] = useState<ScenarioTemplate | null>(null);
  const [changePct, setChangePct] = useState(0);
  const [evaluateResult, setEvaluateResult] = useState<ScenarioEvaluatePayload | null>(null);
  const [evaluateError, setEvaluateError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [stale, setStale] = useState(false);

  const requestTokenRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasResultRef = useRef(false);

  useEffect(() => {
    if (templates.length > 0 && !activeTemplate) {
      setActiveTemplate(templates[0]);
      setChangePct(0);
    }
    if (templates.length === 0) {
      setActiveTemplate(null);
    }
  }, [templates, activeTemplate]);

  const runEvaluate = useCallback(
    async (template: ScenarioTemplate, pct: number, token: number) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setPending(true);
      setStale(false);
      try {
        const body = {
          dataset_scope: scope,
          geo: "BG",
          sector_id: sectorId,
          indicator_id: template.indicator_id,
          baseline_period: BASELINE_PERIOD,
          intervention_type: template.intervention_type,
          change_pct: pct,
        };
        const res = await evaluateScenario(body, controller.signal);
        if (!shouldApplyEvaluateResult(token, requestTokenRef.current)) {
          return;
        }
        setEvaluateResult(res.data);
        setEvaluateError(null);
        setStale(false);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
        if (!shouldApplyEvaluateResult(token, requestTokenRef.current)) {
          return;
        }
        setEvaluateError(err instanceof Error ? err.message : "Грешка при оценка");
      } finally {
        if (shouldApplyEvaluateResult(token, requestTokenRef.current)) {
          setPending(false);
        }
      }
    },
    [scope, sectorId],
  );

  useEffect(() => {
    if (evaluateResult) {
      hasResultRef.current = true;
    }
  }, [evaluateResult]);

  useEffect(() => {
    setEvaluateResult(null);
    setEvaluateError(null);
    hasResultRef.current = false;
    setStale(false);
  }, [scope, sectorId]);

  useEffect(() => {
    if (!activeTemplate) {
      return;
    }
    requestTokenRef.current += 1;
    const token = requestTokenRef.current;
    if (hasResultRef.current) {
      setStale(true);
    }
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = setTimeout(() => {
      void runEvaluate(activeTemplate, changePct, token);
    }, SCENARIO_DEBOUNCE_MS);
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [activeTemplate, changePct, runEvaluate]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const controlsDisabled = templates.length === 0 || templatesQuery.isLoading;
  const supported = evaluateResult && isScenarioSupported(evaluateResult) ? evaluateResult : null;
  const effectByNodeId = buildEffectByNodeId(supported?.effects);

  const handleApplyPreset = (template: ScenarioTemplate, pct: number) => {
    setActiveTemplate(template);
    setChangePct(pct);
  };

  const handleReset = () => {
    setChangePct(0);
  };

  return (
    <section aria-labelledby="scenario-heading" className="mb-8 mt-10">
      <h2 id="scenario-heading" className="mb-2 font-display text-lg font-semibold">
        Сценарии
      </h2>
      <p className="mb-4 max-w-3xl text-sm text-ink-secondary">
        Хипотетични интервенции чрез одобрен модел — резултатите идват само от API, без локално
        преизчисляване.
      </p>

      {templatesQuery.isLoading ? (
        <p className="text-sm text-ink-muted">Зареждане на шаблони…</p>
      ) : templates.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-6 text-sm text-ink-muted">
          {templatesReason ?? "Няма налични сценарии за този сектор."}
        </div>
      ) : null}

      {templates.length > 0 ? (
        <>
          <div className="mb-6">
            <ScenarioKpiStrip result={supported} stale={stale} pending={pending} />
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <aside className="space-y-4 lg:col-span-4">
              <PresetCatalog
                templates={templates}
                activeTemplateId={activeTemplate?.id ?? null}
                disabled={controlsDisabled || pending}
                onApply={handleApplyPreset}
              />
              <ScenarioControls
                template={activeTemplate}
                changePct={changePct}
                disabled={controlsDisabled || pending}
                onChangePct={setChangePct}
                onReset={handleReset}
              />
              {evaluateError ? (
                <p className="text-sm text-red-600" role="alert">
                  {evaluateError}
                </p>
              ) : null}
              {evaluateResult && !isScenarioSupported(evaluateResult) ? (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                  {evaluateResult.reason}
                </p>
              ) : null}
              {supported ? (
                <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4 text-xs text-ink-secondary">
                  {supported.manifest.synthetic ? (
                    <p className="font-medium text-amber-800">Синтетични DEMO данни</p>
                  ) : null}
                  {supported.assumptions.length > 0 ? (
                    <div>
                      <p className="font-medium text-ink-primary">Допускания</p>
                      <ul className="mt-1 list-inside list-disc">
                        {supported.assumptions.map((a) => (
                          <li key={a}>{a}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {supported.limitations.length > 0 ? (
                    <div>
                      <p className="font-medium text-ink-primary">Ограничения</p>
                      <ul className="mt-1 list-inside list-disc">
                        {supported.limitations.map((l) => (
                          <li key={l}>{l}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </aside>

            <div className="lg:col-span-8">
              <h3 className="mb-2 font-display text-sm font-semibold text-ink-primary">Топология</h3>
              {topologyLoading ? (
                <p className="text-sm text-ink-muted">Зареждане на топология…</p>
              ) : topology && topology.edges.length === 0 ? (
                <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-6 text-sm text-ink-muted">
                  {scope === "LIVE"
                    ? "Няма публикувани структурни връзки за този сектор в LIVE обхват."
                    : "Няма DEMO връзки за този сектор."}
                </div>
              ) : topology ? (
                <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
                  <TopologyGraph
                    graph={topology}
                    selectedEdgeId={selectedEdge?.id ?? null}
                    onSelectEdge={onSelectEdge}
                    effectByNodeId={effectByNodeId}
                  />
                  <RelationshipInspector edge={selectedEdge} scope={scope} />
                </div>
              ) : null}
            </div>
          </div>

          {supported ? (
            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              <ImpactChart effects={supported.effects} />
              <MetricsTable effects={supported.effects} />
            </div>
          ) : null}
        </>
      ) : null}
    </section>
  );
}