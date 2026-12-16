import { useEffect, useRef, useState } from "react";

interface ClipboardButtonProps {
  /** Text to copy, built when clicked */
  getText: () => string;
  label: string;
  title: string;
  icon: React.ReactNode;
}

const CHECK = (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>
);

export default function ClipboardButton({ getText, label, title, icon }: ClipboardButtonProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const handleClick = async () => {
    try {
      await navigator.clipboard.writeText(getText());
      setStatus("copied");
    } catch {
      setStatus("error");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus("idle"), 2000);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${status === "copied"
        ? "bg-green-50 text-green-700 dark:bg-green-500/10 dark:text-green-400"
        : status === "error"
          ? "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400"
          : "bg-gray-50 text-gray-600 hover:bg-gray-100 dark:bg-slate-800 dark:text-gray-400 dark:hover:bg-slate-700"
        }`}
      title={title}
    >
      {status === "copied" ? CHECK : status === "idle" ? icon : null}
      <span aria-live="polite">{status === "copied" ? "Copied!" : status === "error" ? "Copy failed" : label}</span>
    </button>
  );
}
