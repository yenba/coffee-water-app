import type { Salt } from "../data/salts";

interface ResultCardProps {
  title: string;
  /** Line above the value, e.g. "GH 80 ppm" */
  heading: string;
  /** The result, or null to show a dash */
  value: string | null;
  valueUnit: string;
  /** The salt (or salts, for a mixed GH) this result is for */
  salts: Salt[];
  color: "sky" | "violet";
}

const COLORS = {
  sky: { bar: "from-sky-400 to-blue-500", text: "text-sky-600 dark:text-sky-400" },
  violet: { bar: "from-violet-400 to-purple-500", text: "text-violet-600 dark:text-violet-400" },
};

export default function ResultCard({ title, heading, value, valueUnit, salts, color }: ResultCardProps) {
  const c = COLORS[color];
  return (
    <div className="flex flex-col flex-1 items-center justify-center rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 relative overflow-hidden">
      <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${c.bar}`}></div>
      <p className="text-xs font-semibold uppercase tracking-widest text-gray-500 dark:text-gray-400 mb-1">{title}</p>
      <p className={`text-2xl font-black mb-2 ${c.text}`}>{heading}</p>
      <output aria-live="polite" className={`text-5xl font-black tabular-nums ${c.text}`}>
        {value ?? "—"}
      </output>
      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{valueUnit}</p>
      {salts.map((salt, i) => (
        <div key={salt.id} className={i === 0 ? "mt-3 text-center" : "mt-1 text-center"}>
          <p className="text-sm font-semibold text-gray-600 dark:text-gray-400">{salt.commonName}</p>
          <p className="text-xs text-gray-500 dark:text-slate-400 font-mono mt-0.5">{salt.formula}</p>
        </div>
      ))}
    </div>
  );
}
