import React, { useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, Download, Upload } from 'lucide-react';

interface IntroPageProps {
  hasLoadedData?: boolean;
  loadedCampaignCount?: number;
  loadedRequestCount?: number;
  onContinueToWorkspace?: () => void;
  onDatasetAttached: () => Promise<void>;
}

const CORE_STEPS = [
  {
    num: '01',
    title: 'Read Client Constraints',
    summary: 'Loads campaign budgets, target outcomes, deadlines, and safety caps.',
  },
  {
    num: '02',
    title: 'Analyze & Simulate',
    summary: 'Filters click-bait and risk breaches, then predicts P10–P90 What-If outcomes.',
  },
  {
    num: '03',
    title: 'Audit & Approve Spend',
    summary: 'Verifies every split with automated checks before human sign-off.',
  },
];

export const IntroPage: React.FC<IntroPageProps> = ({
  hasLoadedData = false,
  loadedCampaignCount = 0,
  loadedRequestCount = 0,
  onContinueToWorkspace,
  onDatasetAttached,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const uploadCsvText = async (csvText: string) => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch('/api/requests/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csvText }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to parse attached CSV.');
      }
      await onDatasetAttached();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process dataset.');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    await uploadCsvText(text);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    const text = await file.text();
    await uploadCsvText(text);
  };

  const handleLoadSample = async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch('/api/workspace/load-sample', { method: 'POST' });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to load sample dataset.');
      }
      await onDatasetAttached();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load sample dataset.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Minimal 3-Zone Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4">
        <div className="max-w-[1120px] mx-auto flex items-center justify-between gap-8">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Allocore
          </span>

          <nav className="hidden md:flex items-center gap-6 text-sm text-slate-500">
            <a href="#overview" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Overview
            </a>
            <a href="#how-it-works" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#csv-format" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              CSV Format
            </a>
          </nav>

          {hasLoadedData && onContinueToWorkspace ? (
            <button
              type="button"
              onClick={onContinueToWorkspace}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span>Open Analysis</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={loading}
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              {loading ? 'Loading...' : 'Attach Dataset'}
            </button>
          )}
        </div>
      </header>

      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Focused Single-Screen Workspace Intro */}
      <main className="flex-1 max-w-[1120px] w-full mx-auto px-6 py-12 lg:py-16 flex flex-col justify-center space-y-12">
        <section id="overview" className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Short-Form Intro */}
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-medium text-slate-500">
              AI Marketing Budget Allocation Agent
            </p>
            <h1
              className="font-display font-bold tracking-tight text-slate-900 leading-[1.15]"
              style={{ fontSize: 'clamp(2rem, 3.4vw, 3rem)', textWrap: 'balance' }}
            >
              Allocate ad budgets by verified outcomes, not clicks.
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-xl">
              Upload your client requests CSV to set budgets and safety limits. Allocore evaluates real ad outcomes, blocks risky spend, simulates What-If scenarios, and audits every split before sign-off.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3.5">
              {hasLoadedData && onContinueToWorkspace && (
                <button
                  type="button"
                  onClick={onContinueToWorkspace}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Resume Analysis ({loadedCampaignCount} Campaigns)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                disabled={loading}
                onClick={() => fileInputRef.current?.click()}
                className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
                  hasLoadedData
                    ? 'text-slate-700 bg-white border border-slate-200 hover:bg-slate-50'
                    : 'text-white bg-blue-700 hover:bg-blue-800'
                }`}
              >
                <Upload className="w-4 h-4" />
                <span>
                  {loading
                    ? 'Loading Dataset...'
                    : hasLoadedData
                    ? 'Attach New CSV'
                    : 'Attach Dataset (.csv)'}
                </span>
              </button>

              {!hasLoadedData && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleLoadSample}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <span>Load Sample (500 Requests)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>

            {hasLoadedData && (
              <p className="text-xs text-slate-500 tabular-nums">
                Active dataset ready: {loadedCampaignCount} campaigns · {loadedRequestCount.toLocaleString()} client requests.
              </p>
            )}
          </div>

          {/* Minimal Dropzone */}
          <div className="lg:col-span-5">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={`bg-white border rounded-lg p-8 text-center transition-colors ${
                dragging ? 'border-blue-600 bg-blue-50/40' : 'border-slate-200'
              }`}
            >
              <Upload className="w-7 h-7 text-slate-400 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-900">
                Drop your CSV file here
              </p>
              <p className="mt-1.5 text-xs text-slate-500">
                Starts clean with zero saved records until you attach a file.
              </p>

              <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-center gap-4 text-xs">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => fileInputRef.current?.click()}
                  className="font-medium text-blue-700 hover:text-blue-900"
                >
                  Choose File
                </button>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <a
                  href="/api/requests/sample"
                  download="marketing_requests_sample.csv"
                  className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Sample CSV</span>
                </a>
              </div>

              {error && (
                <div className="mt-4 px-3 py-2 rounded-md border border-red-200 bg-red-50 text-xs text-red-800 flex items-center gap-2 text-left">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Clean 3-Column How It Works Strip */}
        <section
          id="how-it-works"
          className="pt-8 border-t border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-8"
        >
          {CORE_STEPS.map((step) => (
            <div key={step.num} className="space-y-1.5">
              <span className="font-mono text-xs text-blue-700 font-medium">{step.num}</span>
              <h2 className="text-sm font-semibold text-slate-900">{step.title}</h2>
              <p className="text-xs text-slate-600 leading-relaxed">{step.summary}</p>
            </div>
          ))}
        </section>

        {/* Minimal CSV Format Line */}
        <section
          id="csv-format"
          className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500"
        >
          <span className="font-medium text-slate-700 shrink-0">Expected CSV columns:</span>
          <span className="font-mono truncate">
            request_id, campaign_id, campaign_name, budget_usd, objective, success_event, deadline, protected_metric, protected_limit_pct
          </span>
        </section>
      </main>
    </div>
  );
};
