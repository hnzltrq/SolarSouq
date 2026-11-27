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
    <div className="border-b border-amber-500/30 bg-gradient-to-r from-amber-950/60 via-slate-900 to-amber-950/40">
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 rounded-lg bg-amber-500/15 p-2 text-amber-400">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-amber-200">
                No Fuji Contract Address Configured — Simulator Ready
              </p>
              <p className="text-xs text-slate-300">
                Deploy <code className="rounded bg-slate-800 px-1 py-0.5 text-amber-300">contracts/SolarSouk.sol</code> via{" "}
                <a
                  href={REMIX_IDE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-amber-300 underline decoration-amber-400/50 hover:text-amber-200"
                >
                  Remix IDE
                  <ExternalLink className="h-3 w-3" />
                </a>{" "}
                on Avalanche Fuji and paste the address below for instant live testing (or explore the Pakistan Solar Simulator below).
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
                  className="w-64 rounded-lg border border-slate-700 bg-slate-950/90 py-1.5 pl-8 pr-3 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none sm:w-72"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-400"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Save & Connect
              </button>
            </form>

            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss setup banner"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        {error && <p className="mt-1.5 text-xs text-rose-400">{error}</p>}
      </div>
    </div>
  );
}
