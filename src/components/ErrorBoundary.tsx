import { Component } from "react";
import type { ReactNode, ErrorInfo } from "react";
import { clearAllStorage, safeGet, STORAGE_KEYS } from "../utils/storage";

interface Props {
  children: ReactNode;
  /** Inside the app layout (sidebar stays usable) instead of full screen */
  inline?: boolean;
}

interface State {
  hasError: boolean;
}

/** Save every stored value as-is, even damaged ones, so nothing is lost. */
function downloadRawData() {
  const data: Record<string, string | null> = {};
  for (const key of Object.values(STORAGE_KEYS)) data[key] = safeGet(key);
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "coffee-water-raw-data.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function resetSavedData() {
  if (window.confirm("Delete all saved settings and custom recipes, then reload? Download your data first if you want to keep it.")) {
    clearAllStorage();
    window.location.reload();
  }
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("ErrorBoundary caught:", error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    const button = "rounded-lg px-4 py-2 text-sm font-semibold transition-all";
    return (
      <div className={`flex items-center justify-center p-8 ${this.props.inline ? "" : "min-h-screen bg-slate-50 dark:bg-slate-950"}`}>
        <div role="alert" className="max-w-md text-center space-y-4">
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Something went wrong</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            An unexpected error occurred. Reload the page to try again. If it keeps
            happening, saved data may be damaged: download it, then reset it.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" onClick={() => window.location.reload()} className={`${button} bg-sky-600 text-white hover:bg-sky-700`}>
              Reload Page
            </button>
            <button type="button" onClick={downloadRawData} className={`${button} border border-gray-300 text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:text-gray-300 dark:hover:bg-slate-800`}>
              Download my data
            </button>
            <button type="button" onClick={resetSavedData} className={`${button} border border-red-300 text-red-700 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-900/20`}>
              Reset saved data
            </button>
          </div>
        </div>
      </div>
    );
  }
}
