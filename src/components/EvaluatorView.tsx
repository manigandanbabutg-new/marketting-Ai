import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Play,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type {
  BatchEvaluationItem,
  CampaignActionPlan,
  CampaignSummary,
  EvaluationReport,
} from '../types/marketing.ts';

interface EvaluatorViewProps {
  campaigns: Omit<CampaignSummary, 'requests'>[];
  selectedCampaignId: string;
  onSelectCampaign: (campaignId: string) => void;
  plans: Record<string, CampaignActionPlan>;
  evaluations: Record<string, EvaluationReport>;
  onBatchComplete: (
    plans: Record<string, CampaignActionPlan>,
    evaluations: Record<string, EvaluationReport>
  ) => void;
  onOpenAgent: (campaignId: string) => void;
}

export const EvaluatorView: React.FC<EvaluatorViewProps> = ({
  campaigns,
  selectedCampaignId,
  onSelectCampaign,
  plans,
  evaluations,
  onBatchComplete,
  onOpenAgent,
}) => {
  const [batchIds, setBatchIds] = useState<string[]>(() =>
    campaigns.slice(0, 3).map((c) => c.campaignId)
  );
  const [runningBatch, setRunningBatch] = useState(false);
  const [batchError, setBatchError] = useState<string | null>(null);
  const [batchResults, setBatchResults] = useState<BatchEvaluationItem[]>([]);

  const activeEval = evaluations[selectedCampaignId] ?? null;
  const activePlan = plans[selectedCampaignId] ?? null;

  const toggleBatchId = (id: string) => {
    setBatchIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 5) return prev;
      return [...prev, id];
    });
  };

  const runBatchEvaluation = async () => {
    if (batchIds.length === 0) return;
    setRunningBatch(true);
    setBatchError(null);
    try {
      const resp = await fetch('/api/evaluate/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ campaignIds: batchIds }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Batch evaluation failed');
      }
      setBatchResults(data.results ?? []);
      onBatchComplete(data.plans ?? {}, data.evaluations ?? {});
    } catch (err) {
      setBatchError(err instanceof Error ? err.message : 'Batch evaluation failed');
    } finally {
      setRunningBatch(false);
    }
  };

  const evaluatedList = Object.values(evaluations);

  return (
    <div className="space-y-6">
      {/* Batch Evaluation Runner */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Automated Evaluator
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Verify budget limits, safety rules, outcome priority, and evidence accuracy across plans.
            </p>
          </div>
          <button
            type="button"
            disabled={runningBatch || batchIds.length === 0}
            onClick={runBatchEvaluation}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            <span>
              {runningBatch
                ? `Evaluating ${batchIds.length} Campaigns...`
                : `Run Batch Test (${batchIds.length} Selected)`}
            </span>
          </button>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-500 mb-2">
            Select up to 5 campaigns for end-to-end agent + evaluator testing:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {campaigns.slice(0, 12).map((c) => {
              const checked = batchIds.includes(c.campaignId);
              return (
                <button
                  key={c.campaignId}
                  type="button"
                  onClick={() => toggleBatchId(c.campaignId)}
                  className={`px-2.5 py-1.5 text-xs font-mono rounded-md border transition-colors ${
                    checked
                      ? 'bg-blue-50 border-blue-300 text-blue-800 font-medium'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {c.campaignId}
                </button>
              );
            })}
          </div>
        </div>

        {batchError && (
          <div className="px-4 py-2.5 rounded-lg border border-red-200 bg-red-50 text-xs text-red-900 flex items-center gap-2">
            <XCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{batchError}</span>
          </div>
        )}
      </div>

      {/* Single-Campaign 6-Dimension Audit Report */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Campaign Audit Breakdown
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Inspect every automated check for an executed campaign plan
            </p>
          </div>
          <select
            value={selectedCampaignId}
            onChange={(e) => onSelectCampaign(e.target.value)}
            aria-label="Select evaluated campaign"
            className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {campaigns.map((c) => (
              <option key={c.campaignId} value={c.campaignId}>
                {c.campaignId} · {c.campaignName} {evaluations[c.campaignId] ? '(Audited)' : '(Not Run)'}
              </option>
            ))}
          </select>
        </div>

        {activeEval && activePlan ? (
          <div className="p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                {activeEval.overallPassed ? (
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-red-600" />
                )}
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {activeEval.campaignName} ({activeEval.campaignId})
                  </p>
                  <p className="text-xs text-slate-600">{activeEval.auditorSummary}</p>
                </div>
              </div>
              <div className="text-right font-mono tabular-nums shrink-0">
                <span className="text-lg font-semibold text-slate-900">
                  {activeEval.passedCount}/{activeEval.totalChecks}
                </span>
                <span className="text-xs text-slate-500 ml-1.5">checks passed</span>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {activeEval.checks.map((chk) => (
                <div key={chk.id} className="py-3 flex items-start justify-between gap-4 text-xs">
                  <div className="flex items-start gap-2.5">
                    {chk.passed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="font-semibold text-slate-900">
                        {chk.dimension}
                        <span className="ml-2 font-normal text-slate-400">
                          ({chk.severity})
                        </span>
                      </div>
                      <p className="mt-0.5 text-slate-600 leading-relaxed">{chk.detail}</p>
                    </div>
                  </div>
                  <span
                    className={`font-medium whitespace-nowrap shrink-0 ${
                      chk.passed ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {chk.passed ? 'Pass' : 'Fail'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-slate-500">
            No evaluation report exists yet for {selectedCampaignId}. Run the Allocation Agent first or launch a Batch Test above.
          </div>
        )}
      </div>

      {/* Evaluated Portfolio Ledger */}
      {(batchResults.length > 0 || evaluatedList.length > 0) && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-slate-900">
              Evaluated Campaigns Ledger ({evaluatedList.length})
            </h3>
            <a
              href="/api/analysis/export"
              download="allocore_budget_analysis.csv"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Analysis (.csv)</span>
            </a>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Campaign</th>
                  <th className="py-3 px-4 text-right">Client Budget</th>
                  <th className="py-3 px-4 text-right">Allocated</th>
                  <th className="py-3 px-4 text-right">Unallocated</th>
                  <th className="py-3 px-4 text-right">Audit Score</th>
                  <th className="py-3 px-4">Verdict</th>
                  <th className="py-3 px-4 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {evaluatedList.map((ev) => {
                  const p = plans[ev.campaignId];
                  return (
                    <tr key={ev.campaignId} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <span className="font-mono text-slate-500 mr-1.5">{ev.campaignId}</span>
                        <span className="font-medium text-slate-900">{ev.campaignName}</span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                        ${p ? p.clientUnderstanding.totalBudgetUsd.toLocaleString() : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 font-medium">
                        ${p ? p.totalAllocatedUsd.toLocaleString() : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-amber-700">
                        ${p ? p.unallocatedReserveUsd.toLocaleString() : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {ev.complianceScorePct}%
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            ev.overallPassed ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {ev.overallPassed ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5" />
                          )}
                          <span>{ev.overallPassed ? 'Passed' : 'Failed'}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenAgent(ev.campaignId)}
                          className="text-blue-700 hover:text-blue-900 font-medium"
                        >
                          Open Plan
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
