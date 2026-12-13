import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Play,
  RefreshCw,
  Send,
  UserCheck,
  XCircle,
} from 'lucide-react';
import type {
  ApprovalStatus,
  CampaignActionPlan,
  CampaignSummary,
  FeedbackLoopEntry,
  HumanApprovalRecord,
} from '../types/marketing.ts';

interface ApprovalFeedbackViewProps {
  campaigns: Omit<CampaignSummary, 'requests'>[];
  selectedCampaignId: string;
  onSelectCampaign: (campaignId: string) => void;
  plans: Record<string, CampaignActionPlan>;
  approvals: Record<string, HumanApprovalRecord>;
  feedbackHistory: FeedbackLoopEntry[];
  onApprovalUpdated: (
    campaignId: string,
    approval: HumanApprovalRecord,
    feedbackHistory: FeedbackLoopEntry[]
  ) => void;
  onFeedbackAdded: (feedbackHistory: FeedbackLoopEntry[]) => void;
  onRunAgent: (campaignId: string) => Promise<void>;
}

export const ApprovalFeedbackView: React.FC<ApprovalFeedbackViewProps> = ({
  campaigns,
  selectedCampaignId,
  onSelectCampaign,
  plans,
  approvals,
  feedbackHistory,
  onApprovalUpdated,
  onFeedbackAdded,
  onRunAgent,
}) => {
  const activeCampaign = campaigns.find((c) => c.campaignId === selectedCampaignId);
  const activePlan = plans[selectedCampaignId] ?? null;
  const activeApproval = approvals[selectedCampaignId] ?? null;

  const [reviewerName, setReviewerName] = useState('Maya Lin (VP Marketing)');
  const [reviewerNotes, setReviewerNotes] = useState('');
  const [customAllocations, setCustomAllocations] = useState<Record<string, number>>({});
  const [submittingApproval, setSubmittingApproval] = useState(false);
  const [approvalBanner, setApprovalBanner] = useState<string | null>(null);

  // Feedback Loop form state
  const [feedbackType, setFeedbackType] =
    useState<FeedbackLoopEntry['feedbackType']>('outcome_actuals');
  const [actualOutcomes, setActualOutcomes] = useState(0);
  const [actualProtectedPct, setActualProtectedPct] = useState(0);
  const [learnedRule, setLearnedRule] = useState('');
  const [feedbackNotes, setFeedbackNotes] = useState('');
  const [savingFeedback, setSavingFeedback] = useState(false);
  const [recalibrating, setRecalibrating] = useState(false);

  useEffect(() => {
    setApprovalBanner(null);
    if (activePlan) {
      const initial: Record<string, number> = {};
      for (const a of activePlan.allocations) {
        initial[a.adId] = a.allocatedBudgetUsd;
      }
      setCustomAllocations(initial);
      setActualOutcomes(activePlan.projectedOutcomes);
      setActualProtectedPct(
        activePlan.allocations[0]?.observedProtectedMetricPct ??
          Number(((activeCampaign?.protectedLimitPct ?? 8) * 0.7).toFixed(2))
      );
    } else {
      setCustomAllocations({});
      setActualOutcomes(activeCampaign?.targetOutcomeCount ?? 1000);
      setActualProtectedPct(
        Number(((activeCampaign?.protectedLimitPct ?? 8) * 0.7).toFixed(2))
      );
    }
  }, [selectedCampaignId, activePlan, activeCampaign]);

  const handleApprovalAction = async (status: ApprovalStatus) => {
    if (!activePlan) return;
    setSubmittingApproval(true);
    setApprovalBanner(null);
    try {
      const resp = await fetch('/api/approvals/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          campaignId: selectedCampaignId,
          status,
          reviewerName,
          reviewerNotes,
          customAllocations,
        }),
      });
      const data = await resp.json();
      if (resp.ok && data.approval) {
        onApprovalUpdated(
          selectedCampaignId,
          data.approval,
          data.feedbackHistory ?? feedbackHistory
        );
        setApprovalBanner(
          status === 'approved_executed'
            ? `Execution authorized: $${data.approval.approvedBudgetUsd.toLocaleString()} dispatched across ${data.approval.executionDispatches.length} placements.`
            : `Review status updated to ${status.replace(/_/g, ' ')}.`
        );
      }
    } finally {
      setSubmittingApproval(false);
    }
  };

  const handleAddFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!learnedRule.trim()) return;
    setSavingFeedback(true);
    try {
      const resp = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          campaignId: selectedCampaignId,
          reviewerName,
          feedbackType,
          predictedOutcomes:
            activePlan?.projectedOutcomes ?? activeCampaign?.targetOutcomeCount ?? 0,
          actualObservedOutcomes: actualOutcomes,
          predictedProtectedMetricPct:
            activePlan?.allocations[0]?.observedProtectedMetricPct ?? 5.0,
          actualProtectedMetricPct: actualProtectedPct,
          learnedRule,
          notes: feedbackNotes,
        }),
      });
      const data = await resp.json();
      if (resp.ok && data.feedbackHistory) {
        onFeedbackAdded(data.feedbackHistory);
        setLearnedRule('');
        setFeedbackNotes('');
      }
    } finally {
      setSavingFeedback(false);
    }
  };

  const handleRecalibrateRun = async () => {
    setRecalibrating(true);
    try {
      await onRunAgent(selectedCampaignId);
    } finally {
      setRecalibrating(false);
    }
  };

  const editedTotal = Object.values(customAllocations).reduce((s, v) => s + (v || 0), 0);
  const clientBudget = activePlan?.clientUnderstanding.totalBudgetUsd ?? activeCampaign?.totalBudgetUsd ?? 0;
  const exceedsBudget = editedTotal > clientBudget;

  return (
    <div className="space-y-6">
      {/* Header Selector */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Human Approval &amp; Feedback Loop
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Approve or adjust AI splits for live spend, and save outcome rules for future runs.
          </p>
        </div>

        <select
          value={selectedCampaignId}
          onChange={(e) => onSelectCampaign(e.target.value)}
          aria-label="Select campaign for approval"
          className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 max-w-sm shrink-0"
        >
          {campaigns.map((c) => (
            <option key={c.campaignId} value={c.campaignId}>
              {c.campaignId} · {c.campaignName} {approvals[c.campaignId]?.status === 'approved_executed' ? '(Executed)' : plans[c.campaignId] ? '(Pending Review)' : ''}
            </option>
          ))}
        </select>
      </div>

      {/* Section 1: Human Approval & Execution Gate */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              01. Human-in-the-Loop Sign-Off &amp; Spend Dispatch
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Review allocations, apply manual caps if needed, and authorize live ad-platform dispatch
            </p>
          </div>
          {activeApproval && (
            <span
              className={`text-xs font-semibold inline-flex items-center gap-1.5 ${
                activeApproval.status === 'approved_executed'
                  ? 'text-emerald-700'
                  : activeApproval.status === 'rejected'
                  ? 'text-red-700'
                  : 'text-amber-700'
              }`}
            >
              {activeApproval.status === 'approved_executed' ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <UserCheck className="w-4 h-4" />
              )}
              <span className="capitalize">{activeApproval.status.replace(/_/g, ' ')}</span>
            </span>
          )}
        </div>

        {!activePlan ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm text-slate-600">
              No allocation plan has been generated yet for <strong>{selectedCampaignId}</strong>.
            </p>
            <button
              type="button"
              onClick={() => onRunAgent(selectedCampaignId)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Run Allocation Agent First</span>
            </button>
          </div>
        ) : (
          <div className="p-5 space-y-5">
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4">Ad Placement</th>
                    <th className="py-2.5 px-4">Channel / Market</th>
                    <th className="py-2.5 px-4 text-right">AI Recommended</th>
                    <th className="py-2.5 px-4 text-right">Approved Spend ($)</th>
                    <th className="py-2.5 px-4 text-right">Guardrail</th>
                    <th className="py-2.5 px-4">Execution State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {activePlan.allocations.map((alloc) => {
                    const dispatch = activeApproval?.executionDispatches.find(
                      (d) => d.adId === alloc.adId
                    );
                    return (
                      <tr key={alloc.adId}>
                        <td className="py-2.5 px-4">
                          <div className="font-medium text-slate-900">{alloc.adName}</div>
                          <div className="font-mono text-slate-500">
                            {alloc.adId} · {alloc.creativeVersion}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-slate-700">
                          {alloc.channel} · {alloc.market}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">
                          ${alloc.allocatedBudgetUsd.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <input
                            type="number"
                            min={0}
                            step={500}
                            value={customAllocations[alloc.adId] ?? alloc.allocatedBudgetUsd}
                            onChange={(e) =>
                              setCustomAllocations((prev) => ({
                                ...prev,
                                [alloc.adId]: Math.max(0, Number(e.target.value) || 0),
                              }))
                            }
                            className="w-28 px-2 py-1 text-right font-mono tabular-nums border border-slate-200 rounded bg-white"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-700">
                          {alloc.observedProtectedMetricPct}%
                        </td>
                        <td className="py-2.5 px-4 capitalize font-medium text-slate-700">
                          {dispatch?.executionState ?? 'queued'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {exceedsBudget && (
              <div className="px-4 py-2.5 rounded-lg border border-red-200 bg-red-50 text-xs text-red-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                <span>
                  Human override total (${editedTotal.toLocaleString()}) exceeds client cap (${clientBudget.toLocaleString()}). Reduce spend before approving.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Approving Operator
                </label>
                <input
                  type="text"
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Sign-Off / Override Notes
                </label>
                <input
                  type="text"
                  value={reviewerNotes}
                  onChange={(e) => setReviewerNotes(e.target.value)}
                  placeholder="Optional rationale if adjusting AI budget splits..."
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-900"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-slate-100">
              <div className="text-xs text-slate-600 font-mono tabular-nums">
                Authorized Spend: <strong className="text-slate-900">${editedTotal.toLocaleString()}</strong> · Reserve:{' '}
                <strong className="text-amber-700">
                  ${Math.max(0, clientBudget - editedTotal).toLocaleString()}
                </strong>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={submittingApproval}
                  onClick={() => handleApprovalAction('rejected')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Reject</span>
                </button>
                <button
                  type="button"
                  disabled={submittingApproval}
                  onClick={() => handleApprovalAction('changes_requested')}
                  className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
                >
                  Request Changes
                </button>
                <button
                  type="button"
                  disabled={submittingApproval || exceedsBudget}
                  onClick={() => handleApprovalAction('approved_executed')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submittingApproval ? 'Executing...' : 'Approve & Execute Spend'}</span>
                </button>
              </div>
            </div>

            {approvalBanner && (
              <div className="px-4 py-2.5 rounded-lg border border-emerald-200 bg-emerald-50 text-xs text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{approvalBanner}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Section 2: AI Decision Feedback Loop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleAddFeedback}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4"
        >
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              02. AI Decision Feedback Loop
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Log post-execution actuals or policy corrections to recalibrate future Gemini agent runs
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Feedback Type
              </label>
              <select
                value={feedbackType}
                onChange={(e) =>
                  setFeedbackType(e.target.value as FeedbackLoopEntry['feedbackType'])
                }
                className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-900"
              >
                <option value="outcome_actuals">Outcome Actuals</option>
                <option value="human_override">Human Override</option>
                <option value="risk_correction">Risk Correction</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Actual Outcomes
              </label>
              <input
                type="number"
                min={0}
                value={actualOutcomes}
                onChange={(e) => setActualOutcomes(Number(e.target.value) || 0)}
                className="w-full px-2.5 py-2 text-xs font-mono tabular-nums border border-slate-200 rounded-lg bg-white text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Observed {activeCampaign?.protectedMetric ?? 'Protected Metric'} (%)
            </label>
            <input
              type="number"
              step={0.1}
              min={0}
              value={actualProtectedPct}
              onChange={(e) => setActualProtectedPct(Number(e.target.value) || 0)}
              className="w-full px-2.5 py-2 text-xs font-mono tabular-nums border border-slate-200 rounded-lg bg-white text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Learned Policy Rule (Injected into Agent Prompts)
            </label>
            <textarea
              rows={2}
              required
              value={learnedRule}
              onChange={(e) => setLearnedRule(e.target.value)}
              placeholder="e.g., Cap Paid Social scale at 40% share when fatigue score exceeds 45..."
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Context Notes
            </label>
            <input
              type="text"
              value={feedbackNotes}
              onChange={(e) => setFeedbackNotes(e.target.value)}
              placeholder="Post-campaign reconciliation summary..."
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-900"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={savingFeedback || !learnedRule.trim()}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors disabled:opacity-50"
            >
              {savingFeedback ? 'Saving...' : 'Save Calibration Rule'}
            </button>
            <button
              type="button"
              disabled={recalibrating}
              onClick={handleRecalibrateRun}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${recalibrating ? 'animate-spin' : ''}`} />
              <span>Re-Run Calibrated Agent</span>
            </button>
          </div>
        </form>

        {/* Active Calibration History Ledger */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-base font-semibold text-slate-900">
              Active Calibration Rules &amp; Outcome Reconciliation ({feedbackHistory.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Most recent 5 rules automatically guide Gemini’s retrieval and allocation decisions
            </p>
          </div>
          <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
            {feedbackHistory.map((entry) => {
              const drift = entry.actualObservedOutcomes - entry.predictedOutcomes;
              return (
                <div key={entry.feedbackId} className="p-4 text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      {entry.campaignId} · {entry.campaignName}
                    </span>
                    <span className="font-mono text-slate-500 capitalize">
                      {entry.feedbackType.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="text-slate-800 font-medium">{entry.learnedRule}</p>
                  <div className="text-slate-500 font-mono tabular-nums flex flex-wrap gap-x-3 gap-y-1">
                    <span>
                      Outcomes: {entry.predictedOutcomes} pred vs {entry.actualObservedOutcomes} actual (
                      {drift >= 0 ? `+${drift}` : drift})
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Guardrail: {entry.predictedProtectedMetricPct}% pred vs {entry.actualProtectedMetricPct}% actual
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>By {entry.reviewerName}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
