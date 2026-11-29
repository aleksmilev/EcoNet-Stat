import { formatSigned as signed, type EvaluationResult } from "@/lib/simulationTypes";

export function formatSigned(val: number, unit: string): string {
  return signed(val, unit);
}

export function valClass(v: number): string {
  if (v > 0) return "text-red-700 font-semibold";
  if (v < 0) return "text-teal-800 font-semibold";
  return "text-zinc-700";
}

export function statusNarrative(sim: EvaluationResult): {
  badge: string;
  desc: string;
  pillClass: string;
} {
  if (!sim.hasReduction) {
    return {
      badge: "Базово състояние",
      desc: "Задайте намаление на енергия, разходи или емисии, за да проверите прехвърлянето към съседни сектори.",
      pillClass:
        "inline-flex items-center border-l-2 border-zinc-400 pl-2 text-xs font-medium text-zinc-700",
    };
  }
  if (sim.allClean) {
    return {
      badge: "Няма прехвърляне към съседни сектори",
      desc: `Намалението в целевия сектор (${formatSigned(Math.round(sim.focal.energy), "kWh")}, ${formatSigned(Math.round(sim.focal.cost), "€")}, ${formatSigned(Math.round(sim.focal.co2), "kg")}) не увеличава нито един съсед.`,
      pillClass:
        "inline-flex items-center border-l-2 border-teal-700 pl-2 text-xs font-semibold text-teal-800",
    };
  }
  return {
    badge: "Открито прехвърляне на тежест",
    desc: `Съседните сектори нарастват (${formatSigned(sim.neighborsEnergy, "kWh")}, ${formatSigned(sim.neighborsCost, "€")}, ${formatSigned(sim.neighborsCo2, "kg CO₂")}). Увеличете координацията (синхрон).`,
    pillClass:
      "inline-flex items-center border-l-2 border-red-700 pl-2 text-xs font-semibold text-red-800",
  };
}
