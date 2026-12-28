"use client";

export type Metal = "gold" | "silver";

type Props = {
  readonly value: Metal;
  readonly onChange: (metal: Metal) => void;
};

export default function MetalToggle({ value, onChange }: Props) {
  return (
    <fieldset
      className="flex gap-1 rounded-lg border border-zinc-800 bg-zinc-900 p-1"
      aria-label="Select metal"
    >
      <button
        type="button"
        aria-pressed={value === "gold"}
        onClick={() => onChange("gold")}
        className={`rounded-md px-3 py-2 text-xs font-medium transition ${
          value === "gold"
            ? "bg-amber-500/15 text-amber-400"
            : "text-zinc-400 hover:text-white"
        }`}
      >
        Gold
      </button>

      <button
        type="button"
        aria-pressed={value === "silver"}
        onClick={() => onChange("silver")}
        className={`rounded-md px-3 py-2 text-xs font-medium transition ${
          value === "silver"
            ? "bg-zinc-700 text-white"
            : "text-zinc-400 hover:text-white"
        }`}
      >
        Silver
      </button>
    </fieldset>
  );
}
