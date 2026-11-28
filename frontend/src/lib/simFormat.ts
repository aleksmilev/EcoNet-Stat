import { formatSigned as signed, type EvaluationResult } from "@/lib/simulationTypes";

export function formatSigned(val: number, unit: string): string {
  return signed(val, unit);
}

export function valClass(v: number): string {
  if (v > 0) return "text-red-600 font-semibold";
  if (v < 0) return "text-emerald-700 font-semibold";
  return "text-zinc-700";
}

export function statusNarrative(sim: EvaluationResult): {
  badge: string;
  desc: string;
  pillClass: string;
} {
  if (!sim.hasReduction) {
    return {
      badge: "Базово състояние (без промяна)",
      desc: "Задайте намаление на енергията, разходите или емисиите в левия панел, за да проверите дали те се прехвърлят.",
      pillClass:
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-100 text-zinc-700 border border-zinc-200",
    };
  }
  if (sim.allClean) {
    return {
      badge: "Доказано: Няма прехвърляне към съседни сектори",
      desc: `Намаляването на енергията (${formatSigned(Math.round(sim.focal.energy), "kWh")}), разходите (${formatSigned(Math.round(sim.focal.cost), "€")}) и емисиите (${formatSigned(Math.round(sim.focal.co2), "kg")}) в целевия сектор не води до нарастване в нито един съседен сектор.`,
      pillClass:
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80",
    };
  }
  return {
    badge: "Предупреждение: Открито прехвърляне на тежест",
    desc: `Намаленията в целевия сектор се прехвърлят към съседните сектори (${formatSigned(sim.neighborsEnergy, "kWh")}, ${formatSigned(sim.neighborsCost, "€")}, ${formatSigned(sim.neighborsCo2, "kg CO₂")}). Увеличете междусекторната координация.`,
    pillClass:
      "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-200/80",
  };
}
