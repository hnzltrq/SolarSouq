import { useState, type FormEvent } from "react";
import { AlertTriangle, CheckCircle2, ExternalLink, Wrench, X } from "lucide-react";
import { isAddress } from "viem";
import { REMIX_IDE_URL } from "../contracts/config";

interface SetupBannerProps {
  onSaveAddress: (address: string) => void;
  onDismiss: () => void;
}

export function SetupBanner({ onSaveAddress, onDismiss }: SetupBannerProps) {
  const [inputValue, setInputValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!isAddress(trimmed)) {
      setError("Please enter a valid 42-character EVM address (0x...).");
      return;
    }
    setError(null);
    onSaveAddress(trimmed);
  };

  return (
    <div className="border-b border-amber-200 bg-amber-50/95 text-slate-800">
      <div className="mx-auto max-w-7xl px-4 py-2.5 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 rounded-xl bg-amber-100 p-2 text-amber-700">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">
                No Fuji Contract Address Configured — Simulator Ready
              </p>
              <p className="text-xs text-slate-600">
                Deploy{" "}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] font-medium text-indigo-700 ring-1 ring-amber-200">
                  contracts/SolarSouk.sol
                </code>{" "}
                via{" "}
                <a
                  href={REMIX_IDE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-indigo-700 underline decoration-indigo-300 hover:text-indigo-900"
                >
                  Remix IDE
                  <ExternalLink className="h-3 w-3" />
                </a>{" "}
                on Avalanche Fuji and paste the address below for instant live testing.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Wrench className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => {
                    setInputValue(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Paste Fuji 0x... contract address"
                  aria-label="Fuji Contract Address"
                  className="w-64 rounded-xl border border-amber-200 bg-white py-1.5 pl-8 pr-3 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15 sm:w-72"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-800"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Save & Connect
              </button>
            </form>

            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss setup banner"
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-amber-100 hover:text-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        {error && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
      </div>
    </div>
  );
}
