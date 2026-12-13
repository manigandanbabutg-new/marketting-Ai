import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Database,
  Download,
  FlaskConical,
  Play,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  XCircle,
} from 'lucide-react';
import type {
  AdPerformanceRecord,
  BudgetAllocationItem,
  CampaignActionPlan,
  CampaignSummary,
  CreativeVersionSummary,
  EvaluationReport,
  MarketDeliverySummary,
} from '../types/marketing.ts';

interface AgentWorkspaceViewProps {
  campaigns: Omit<CampaignSummary, 'requests'>[];
  selectedCampaignId: string;
  onSelectCampaign: (campaignId: string) => void;
  plan: CampaignActionPlan | null;
  evaluation: EvaluationReport | null;
  running: boolean;
  error: string | null;
  onRunAgent: (campaignId: string) => Promise<void>;
  onOpenSimulator: () => void;
  onOpenApproval: () => void;
}

const PIPELINE_STAGES = [
  '1. Client Understanding',
  '2. Evidence Retrieval',
  '3. Outcome Analysis',
  '4. Explainable Split',
  '5. Evaluator Audit',
];

export const AgentWorkspaceView: React.FC<AgentWorkspaceViewProps> = ({
  campaigns,
  selectedCampaignId,
  onSelectCampaign,
  plan,
  evaluation,
  running,
  error,
  onRunAgent,
  onOpenSimulator,
  onOpenApproval,
}) => {
  const [evidence, setEvidence] = useState<{
    campaign: CampaignSummary;
    ads: AdPerformanceRecord[];
    creatives: CreativeVersionSummary[];
    markets: MarketDeliverySummary[];
  } | null>(null);
  const [loadingEvidence, setLoadingEvidence] = useState(false);
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [inspectedAdId, setInspectedAdId] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedCampaignId) return;
    let cancelled = false;
    setLoadingEvidence(true);
    fetch(`/api/campaigns/${encodeURIComponent(selectedCampaignId)}/evidence`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && !data.error) {
          setEvidence(data);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingEvidence(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedCampaignId, plan]);

  useEffect(() => {
    if (plan && plan.allocations.length > 0) {
      setInspectedAdId((prev) =>
        prev && plan.allocations.some((a) => a.adId === prev) ? prev : plan.allocations[0].adId
      );
    } else {
      setInspectedAdId(null);
    }
  }, [plan]);

  useEffect(() => {
    if (!running) {
      setActiveStageIdx(plan ? 5 : 0);
      return;
    }
    setActiveStageIdx(0);
    const timer = setInterval(() => {
      setActiveStageIdx((prev) => (prev < 4 ? prev + 1 : prev));
    }, 1100);
    return () => clearInterval(timer);
  }, [running, plan]);

  const activeCampaign =
    evidence?.campaign ?? campaigns.find((c) => c.campaignId === selectedCampaignId);

  const inspectedAllocation: BudgetAllocationItem | null =
    plan?.allocations.find((a) => a.adId === inspectedAdId) ?? plan?.allocations[0] ?? null;

  const downloadActionPlanMarkdown = () => {
    if (!plan) return;
    const lines = [
      `# Campaign Budget Action Plan: ${plan.campaignName} (${plan.campaignId})`,
      `Generated: ${new Date(plan.generatedAt).toLocaleString()} · Model: ${plan.modelUsed}`,
      '',
      `## Executive Summary`,
      plan.executiveSummary,
      '',
      `## Budget Allocation ($${plan.totalAllocatedUsd.toLocaleString()} Allocated / $${plan.unallocatedReserveUsd.toLocaleString()} Reserve)`,
      ...plan.allocations.map(
        (a) =>
          `- **${a.adId}** (${a.creativeVersion}, ${a.market}): $${a.allocatedBudgetUsd.toLocaleString()} (${a.budgetSharePct}%) — ${a.rationale}`
      ),
      '',
      `## Excluded Segments`,
      ...plan.rejectedSegments.map(
        (r) =>
          `- **${r.adId}** [${r.reasonCategory}]: ${r.clicks} clicks -> ${r.actualOutcomes} outcomes. ${r.explanation}`
      ),
      '',
      `## Smart Testing Proposals`,
      ...plan.smartTests.map(
        (t) =>
          `- **${t.testId}** (${t.targetMarket}): ${t.hypothesis} | Cap: $${t.suggestedTestBudgetUsd.toLocaleString()}`
      ),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${plan.campaignId}_action_plan.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Campaign Selector & Pipeline Trigger */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="campaign-select" className="text-xs font-medium text-slate-500">
                Active Campaign
              </label>
              <select
                id="campaign-select"
                value={selectedCampaignId}
                onChange={(e) => onSelectCampaign(e.target.value)}
                className="px-3 py-1.5 text-sm font-medium bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 max-w-md"
              >
                {campaigns.map((c) => (
                  <option key={c.campaignId} value={c.campaignId}>
                    {c.campaignId} — {c.campaignName} (${c.totalBudgetUsd.toLocaleString()})
                  </option>
                ))}
              </select>
            </div>

            {activeCampaign && (
              <div className="pt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                <span className="font-medium text-slate-800">{activeCampaign.clientName}</span>
                <span aria-hidden="true">·</span>
                <span>{activeCampaign.requestCount} requests merged</span>
                <span aria-hidden="true">·</span>
                <span>
                  Objective: <strong className="font-medium text-slate-900">{activeCampaign.objective}</strong> ({activeCampaign.successEvent})
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Guardrail: <strong className="font-medium text-slate-900">{activeCampaign.protectedMetric} &le; {activeCampaign.protectedLimitPct}%</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>Deadline: <span className="font-mono">{activeCampaign.deadline}</span></span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSimulator}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>What-If Simulator</span>
            </button>
            {plan && (
              <>
                <button
                  type="button"
                  onClick={onOpenApproval}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Review &amp; Approve</span>
                </button>
                <a
                  href={`/api/analysis/export?campaignId=${encodeURIComponent(plan.campaignId)}`}
                  download={`${plan.campaignId}_budget_analysis.csv`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Analysis (.csv)</span>
                </a>
                <button
                  type="button"
                  onClick={downloadActionPlanMarkdown}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-500 hover:text-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <span>.md</span>
                </button>
              </>
            )}
            <button
              type="button"
              disabled={running || !selectedCampaignId}
              onClick={() => onRunAgent(selectedCampaignId)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{running ? 'Running Agent...' : plan ? 'Re-Run Agent' : 'Run Allocation Agent'}</span>
            </button>
          </div>
        </div>

        {/* 5-Stage Pipeline Bar */}
        <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-5 gap-2">
          {PIPELINE_STAGES.map((stage, idx) => {
            const isComplete = !running && plan ? true : idx < activeStageIdx;
            const isCurrent = running && idx === activeStageIdx;
            return (
              <div
                key={stage}
                className={`px-3 py-2 rounded-md border text-xs flex items-center gap-2 ${
                  isCurrent
                    ? 'border-blue-300 bg-blue-50 text-blue-800 font-medium'
                    : isComplete
                    ? 'border-emerald-200 bg-emerald-50/60 text-emerald-800 font-medium'
                    : 'border-slate-200 bg-slate-50 text-slate-500'
                }`}
              >
                {isComplete ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : (
                  <span className="w-3.5 h-3.5 rounded-full border border-current flex items-center justify-center text-[10px] font-mono shrink-0">
                    {idx + 1}
                  </span>
                )}
                <span className="truncate">{stage.replace(/^\d+\.\s*/, '')}</span>
              </div>
            );
          })}
        </div>

        {activeCampaign?.conflictSummary && (
          <div className="mt-4 px-4 py-2.5 rounded-lg border border-amber-200 bg-amber-50 text-xs text-amber-900 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Constraint Reconciliation:</strong> {activeCampaign.conflictSummary}
            </span>
          </div>
        )}

        {error && (
          <div className="mt-4 px-4 py-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-900 flex items-start gap-2.5">
            <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Agent Execution Error</p>
              <p className="mt-0.5 text-red-800">{error}</p>
            </div>
          </div>
        )}
      </div>

      {/* Empty State / Loading / Explainable Decision Plan */}
      {!plan && !running ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
          <Database className="w-9 h-9 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900">
            Explainable AI Decision Engine Ready for {activeCampaign?.campaignId}
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 max-w-xl mx-auto">
            Run the allocation agent to retrieve warehouse evidence, rank ads by verified business outcomes, compute feature attribution weights and counterfactual thresholds, and audit every decision.
          </p>
          {!loadingEvidence && evidence && (
            <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto text-left">
              <div className="p-3 border border-slate-200 rounded-md">
                <p className="text-[11px] text-slate-500">Client Budget</p>
                <p className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  ${evidence.campaign.totalBudgetUsd.toLocaleString()}
                </p>
              </div>
              <div className="p-3 border border-slate-200 rounded-md">
                <p className="text-[11px] text-slate-500">Warehouse Ads</p>
                <p className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {evidence.ads.length} records
                </p>
              </div>
              <div className="p-3 border border-slate-200 rounded-md">
                <p className="text-[11px] text-slate-500">Creative Versions</p>
                <p className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {evidence.creatives.length} versions
                </p>
              </div>
              <div className="p-3 border border-slate-200 rounded-md">
                <p className="text-[11px] text-slate-500">Target Markets</p>
                <p className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {evidence.markets.map((m) => m.market).join(', ')}
                </p>
              </div>
            </div>
          )}
        </div>
      ) : running ? (
        <div className="bg-white border border-slate-200 rounded-lg p-8 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Executing Multi-Turn Retrieval &amp; Explainable Decision Synthesis...
            </h3>
            <span className="text-xs font-mono text-blue-700">
              {PIPELINE_STAGES[activeStageIdx] ?? 'Finalizing'}
            </span>
          </div>
          <div className="space-y-2.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-10 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        </div>
      ) : plan ? (
        <>
          {/* Summary + Budget Conservation Bar */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
              <div className="max-w-3xl">
                <h3 className="text-base font-semibold text-slate-900">
                  Executive Allocation Summary
                </h3>
                <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                  {plan.executiveSummary}
                </p>
                {plan.calibrationRulesApplied && plan.calibrationRulesApplied.length > 0 && (
                  <p className="mt-2 text-xs text-blue-800 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Feedback Loop Applied: {plan.calibrationRulesApplied.length} calibration rule(s) active in this run.
                    </span>
                  </p>
                )}
              </div>

              {evaluation && (
                <div
                  className={`px-4 py-3 rounded-lg border shrink-0 ${
                    evaluation.overallPassed
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-red-50 border-red-200 text-red-900'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      Evaluator: {evaluation.overallPassed ? 'Passed' : 'Attention Required'} ({evaluation.passedCount}/{evaluation.totalChecks})
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] opacity-90">
                    Compliance Score: <span className="font-mono tabular-nums font-semibold">{evaluation.complianceScorePct}%</span>
                  </p>
                </div>
              )}
            </div>

            {/* 4-Metric Financial Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-100">
              <div>
                <p className="text-xs text-slate-500">Allocated Spend</p>
                <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-900">
                  ${plan.totalAllocatedUsd.toLocaleString()}
                </p>
                <p className="text-xs text-slate-500 font-mono tabular-nums">
                  {Math.round(
                    (plan.totalAllocatedUsd / Math.max(1, plan.clientUnderstanding.totalBudgetUsd)) *
                      100
                  )}
                  % of ${plan.clientUnderstanding.totalBudgetUsd.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Unallocated Reserve</p>
                <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-amber-700">
                  ${plan.unallocatedReserveUsd.toLocaleString()}
                </p>
                <p className="text-xs text-slate-500">Held from unsupported segments</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Projected Outcomes</p>
                <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-900">
                  {plan.projectedOutcomes.toLocaleString()}
                </p>
                <p className="text-xs text-slate-500 font-mono">
                  {plan.clientUnderstanding.successEvent}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Projected Blended CPA</p>
                <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-emerald-700">
                  ${plan.projectedBlendedCpaUsd.toFixed(2)}
                </p>
                <p className="text-xs text-slate-500">
                  Guardrail: {plan.clientUnderstanding.protectedMetricRule}
                </p>
              </div>
            </div>

            {/* Visual Stacked Budget Split Bar */}
            <div>
              <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5">
                <span>Capital Distribution Across Proven Ads vs. Unallocated Reserve</span>
                <span className="font-mono tabular-nums">
                  ${plan.clientUnderstanding.totalBudgetUsd.toLocaleString()} Total
                </span>
              </div>
              <div className="h-3.5 w-full bg-slate-100 rounded-md overflow-hidden flex">
                {plan.allocations.map((alloc, i) => {
                  const pct =
                    (alloc.allocatedBudgetUsd /
                      Math.max(1, plan.clientUnderstanding.totalBudgetUsd)) *
                    100;
                  const shades = ['bg-blue-700', 'bg-blue-600', 'bg-blue-500', 'bg-sky-500'];
                  return (
                    <div
                      key={alloc.adId}
                      style={{ width: `${Math.max(0, pct)}%` }}
                      title={`${alloc.adId} (${alloc.market}): $${alloc.allocatedBudgetUsd.toLocaleString()}`}
                      className={`${shades[i % shades.length]} border-r border-white/40`}
                    />
                  );
                })}
                {plan.unallocatedReserveUsd > 0 && (
                  <div
                    style={{
                      width: `${
                        (plan.unallocatedReserveUsd /
                          Math.max(1, plan.clientUnderstanding.totalBudgetUsd)) *
                        100
                      }%`,
                    }}
                    title={`Unallocated Reserve: $${plan.unallocatedReserveUsd.toLocaleString()}`}
                    className="bg-amber-300"
                  />
                )}
              </div>
              <p className="mt-2 text-xs text-slate-600">
                <strong className="font-medium text-slate-800">Unallocated Reserve Rationale:</strong>{' '}
                {plan.unallocatedReason}
              </p>
            </div>
          </div>

          {/* Explainable AI Decision Engine Split View */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200">
                <h3 className="text-base font-semibold text-slate-900">
                  Funded Allocations (Click row to inspect Explainable Decision)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Verified outcome producers within protected metric limits
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                      <th className="py-3 px-4">Ad &amp; Creative</th>
                      <th className="py-3 px-4">Market</th>
                      <th className="py-3 px-4 text-right">Budget Split</th>
                      <th className="py-3 px-4 text-right">Outcomes / CPA</th>
                      <th className="py-3 px-4 text-right">Guardrail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {plan.allocations.map((alloc) => {
                      const active = inspectedAllocation?.adId === alloc.adId;
                      return (
                        <tr
                          key={alloc.adId}
                          onClick={() => setInspectedAdId(alloc.adId)}
                          className={`cursor-pointer transition-colors ${
                            active ? 'bg-blue-50/70' : 'hover:bg-slate-50/70'
                          }`}
                        >
                          <td className="py-3 px-4">
                            <div className="font-medium text-slate-900">{alloc.adName}</div>
                            <div className="text-slate-500 font-mono mt-0.5">
                              {alloc.adId} · {alloc.creativeVersion}
                            </div>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="font-medium text-slate-800">{alloc.market}</div>
                            <div className="text-slate-500">{alloc.channel}</div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            <div className="font-semibold text-slate-900">
                              ${alloc.allocatedBudgetUsd.toLocaleString()}
                            </div>
                            <div className="text-slate-500">{alloc.budgetSharePct}%</div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            <div className="text-slate-900 font-medium">
                              {alloc.expectedOutcomes.toLocaleString()}
                            </div>
                            <div className="text-slate-500">${alloc.expectedCpaUsd.toFixed(2)}</div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap text-emerald-700 font-medium">
                            {alloc.observedProtectedMetricPct}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Explainable AI Decision Attribution Panel */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Explainable AI Decision Engine
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Feature attribution &amp; counterfactual boundary for{' '}
                  <span className="font-mono text-slate-700">
                    {inspectedAllocation?.adId ?? '—'}
                  </span>
                </p>
              </div>

              {inspectedAllocation ? (
                <div className="space-y-4 text-xs">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-md">
                    <div className="font-semibold text-slate-900">
                      {inspectedAllocation.adName}
                    </div>
                    <p className="mt-1 text-slate-700 leading-relaxed">
                      {inspectedAllocation.rationale}
                    </p>
                    <p className="mt-1.5 font-mono text-[11px] text-slate-500">
                      Citation: {inspectedAllocation.evidenceCitations}
                    </p>
                  </div>

                  {/* Attribution Bars */}
                  <div className="space-y-2.5">
                    <p className="font-medium text-slate-700">Decision Factor Weights</p>
                    {(inspectedAllocation.decisionFactors ?? [
                      {
                        factor: 'Outcome Efficiency',
                        weightPct: 45,
                        direction: 'positive' as const,
                        evidenceValue: `$${inspectedAllocation.expectedCpaUsd.toFixed(2)} CPA`,
                      },
                      {
                        factor: 'Guardrail Safety Margin',
                        weightPct: 30,
                        direction: 'positive' as const,
                        evidenceValue: `${inspectedAllocation.observedProtectedMetricPct}% <= ${inspectedAllocation.protectedLimitPct}%`,
                      },
                      {
                        factor: 'Sample Confidence',
                        weightPct: 15,
                        direction: 'positive' as const,
                        evidenceValue: 'Adequate sample',
                      },
                      {
                        factor: 'Creative Freshness',
                        weightPct: 10,
                        direction: 'neutral' as const,
                        evidenceValue: inspectedAllocation.creativeVersion,
                      },
                    ]).map((f) => (
                      <div key={f.factor} className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-800 font-medium">{f.factor}</span>
                          <span className="font-mono tabular-nums text-slate-600">
                            {f.evidenceValue} ({f.weightPct}%)
                          </span>
                        </div>
                        <div className="h-2 bg-slate-100 rounded-xs overflow-hidden">
                          <div
                            style={{ width: `${Math.min(100, Math.max(4, f.weightPct))}%` }}
                            className={`h-full ${
                              f.direction === 'negative'
                                ? 'bg-red-600'
                                : f.direction === 'neutral'
                                ? 'bg-amber-500'
                                : 'bg-blue-700'
                            }`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Counterfactual Boundary */}
                  {inspectedAllocation.counterfactualNote && (
                    <div className="p-3 border border-slate-200 rounded-md">
                      <p className="font-semibold text-slate-900">Counterfactual Flip Boundary</p>
                      <p className="mt-1 text-slate-600 leading-relaxed">
                        {inspectedAllocation.counterfactualNote}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-500">Select an allocation row to inspect factors.</p>
              )}
            </div>
          </div>

          {/* Excluded Segments & Smart Testing Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Excluded Segments (Guardrails &amp; Click Traps)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Segments blocked from scaling budget
                  </p>
                </div>
                <Ban className="w-4 h-4 text-slate-400" />
              </div>
              <div className="divide-y divide-slate-100">
                {plan.rejectedSegments.map((seg) => (
                  <div key={`${seg.adId}-${seg.market}`} className="p-4 text-xs space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-900">
                        {seg.adId} · {seg.adName}
                      </span>
                      <span
                        className={`font-medium shrink-0 ${
                          seg.reasonCategory === 'guardrail_violation'
                            ? 'text-red-700'
                            : seg.reasonCategory === 'vanity_clicks'
                            ? 'text-amber-700'
                            : 'text-slate-600'
                        }`}
                      >
                        {seg.reasonCategory.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div className="text-slate-500 font-mono tabular-nums">
                      {seg.creativeVersion} · {seg.market} · {seg.clicks.toLocaleString()} clicks →{' '}
                      {seg.actualOutcomes} outcomes · Metric: {seg.observedProtectedMetricPct}%
                    </div>
                    <p className="text-slate-700 leading-relaxed">{seg.explanation}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Smart Testing Proposals (Synced to Experiment Tracker)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Structured experiments for underpowered or fatigued segments
                  </p>
                </div>
                <FlaskConical className="w-4 h-4 text-slate-400" />
              </div>
              <div className="divide-y divide-slate-100">
                {plan.smartTests.map((test) => (
                  <div key={test.testId} className="p-4 text-xs space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">
                        {test.testId} · {test.targetMarket} ({test.targetCreativeVersion})
                      </span>
                      <span className="font-mono tabular-nums font-medium text-blue-700">
                        Cap: ${test.suggestedTestBudgetUsd.toLocaleString()}
                      </span>
                    </div>
                    <p className="text-slate-800">
                      <strong className="font-medium">Hypothesis:</strong> {test.hypothesis}
                    </p>
                    <p className="text-slate-700">
                      <strong className="font-medium">Creative Edit:</strong> {test.creativeChange}
                    </p>
                    <div className="pt-1 text-slate-500 flex flex-wrap gap-x-3 gap-y-1">
                      <span>Min Sample: {test.minimumSampleClicks.toLocaleString()} clicks</span>
                      <span aria-hidden="true">·</span>
                      <span>Stop-Loss: {test.stopLossCondition}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Retrieval Tool Trace */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h3 className="text-sm font-semibold text-slate-900">
                Retrieval Tool Execution Trace
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Warehouse queries invoked by Gemini during evidence investigation
              </p>
            </div>
            <div className="divide-y divide-slate-100 grid grid-cols-1 md:grid-cols-2">
              {plan.toolTrace.map((trace) => (
                <div key={trace.step} className="p-3.5 text-xs flex items-start justify-between gap-3">
                  <div>
                    <div className="font-mono font-medium text-slate-900">
                      {trace.step}. {trace.toolName}({JSON.stringify(trace.args)})
                    </div>
                    <p className="text-slate-600 mt-0.5">{trace.summary}</p>
                  </div>
                  <div className="text-right font-mono tabular-nums text-slate-500 shrink-0">
                    <div>{trace.recordCount} recs</div>
                    <div>{trace.durationMs}ms</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
};
