import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Search,
  Upload,
} from 'lucide-react';
import type {
  CampaignActionPlan,
  CampaignSummary,
  EvaluationReport,
  HumanApprovalRecord,
} from '../types/marketing.ts';

interface PortfolioViewProps {
  campaigns: Omit<CampaignSummary, 'requests'>[];
  totalRequests: number;
  totalBudgetUsd: number;
  unresolvedAnomaliesCount: number;
  plans: Record<string, CampaignActionPlan>;
  evaluations: Record<string, EvaluationReport>;
  approvals: Record<string, HumanApprovalRecord>;
  selectedCampaignId: string;
  onSelectCampaign: (campaignId: string) => void;
  onOpenAgent: (campaignId: string) => void;
  onOpenSimulator: (campaignId: string) => void;
  onDatasetUpdated: () => Promise<void>;
}

export const PortfolioView: React.FC<PortfolioViewProps> = ({
  campaigns,
  totalRequests,
  totalBudgetUsd,
  unresolvedAnomaliesCount,
  plans,
  evaluations,
  approvals,
  selectedCampaignId,
  onSelectCampaign,
  onOpenAgent,
  onOpenSimulator,
  onDatasetUpdated,
}) => {
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadStatus(null);
    try {
      const csvText = await file.text();
      const resp = await fetch('/api/requests/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csvText }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'CSV upload failed');
      }
      setUploadStatus({
        type: 'success',
        message: `Ingested ${data.requestCount} client requests across ${data.campaignCount} campaigns from ${file.name}.`,
      });
      await onDatasetUpdated();
    } catch (err) {
      setUploadStatus({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to parse uploaded CSV.',
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const filteredCampaigns = campaigns.filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.campaignId.toLowerCase().includes(q) ||
      c.campaignName.toLowerCase().includes(q) ||
      c.clientName.toLowerCase().includes(q) ||
      c.objective.toLowerCase().includes(q)
    );
  });

  const executedCount = Object.values(approvals).filter(
    (a) => a.status === 'approved_executed'
  ).length;
  const auditedPassed = Object.values(evaluations).filter((e) => e.overallPassed).length;

  return (
    <div className="space-y-6">
      {/* 4-Column Operational KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Managed Campaigns</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {campaigns.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Aggregated from {totalRequests.toLocaleString()} client requests
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Total Portfolio Budget</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            ${totalBudgetUsd.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Protected metric guardrails enforced
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Executed &amp; Audited Plans</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {executedCount} / {Object.keys(plans).length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {auditedPassed} passed automated evaluator
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Active Spend Anomalies</p>
          <p className="mt-2 text-2xl font-semibold text-red-700 font-mono tabular-nums">
            {unresolvedAnomaliesCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Click traps &amp; guardrail breaches flagged
          </p>
        </div>
      </div>

      {/* Minimal CSV Bar */}
      <div className="bg-white border border-slate-200 rounded-lg px-5 py-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Active Client Requests Dataset
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Pick any campaign below to run the AI agent or test budget scenarios.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? 'Processing...' : 'Replace CSV'}</span>
            </button>

            {Object.keys(plans).length > 0 ? (
              <a
                href="/api/analysis/export"
                download="allocore_budget_analysis.csv"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Analysis ({Object.keys(plans).length})</span>
              </a>
            ) : (
              <span
                title="Run the AI agent on at least one campaign to export analysis CSV"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-400 bg-slate-50 border border-slate-200 rounded-lg whitespace-nowrap shrink-0 cursor-not-allowed"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Analysis (.csv)</span>
              </span>
            )}
          </div>
        </div>

        {uploadStatus && (
          <div
            className={`mt-3 px-3.5 py-2 rounded-lg border text-xs flex items-center gap-2 ${
              uploadStatus.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {uploadStatus.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{uploadStatus.message}</span>
          </div>
        )}
      </div>

      {/* Campaigns Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Campaign Command Ledger ({filteredCampaigns.length})
          </h3>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search campaign, client, or objective..."
              className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 w-64 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Campaign</th>
                <th className="py-3 px-4">Objective &amp; Event</th>
                <th className="py-3 px-4 text-right">Budget</th>
                <th className="py-3 px-4 text-right">Target Outcomes</th>
                <th className="py-3 px-4">Protected Guardrail</th>
                <th className="py-3 px-4">Workflow Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredCampaigns.map((camp) => {
                const plan = plans[camp.campaignId];
                const evaluation = evaluations[camp.campaignId];
                const approval = approvals[camp.campaignId];
                const isSelected = camp.campaignId === selectedCampaignId;

                return (
                  <tr
                    key={camp.campaignId}
                    onClick={() => onSelectCampaign(camp.campaignId)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50/80'
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{camp.campaignName}</div>
                      <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                        <span className="font-mono">{camp.campaignId}</span>
                        <span aria-hidden="true">·</span>
                        <span>{camp.clientName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{camp.priorityMarkets.join(', ')}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-xs font-medium text-slate-800">{camp.objective}</div>
                      <div className="text-xs font-mono text-slate-500 mt-0.5">
                        {camp.successEvent}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                      ${camp.totalBudgetUsd.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-700">
                      {camp.targetOutcomeCount.toLocaleString()}
                      <span className="text-slate-400 ml-1">(${camp.targetCpaUsd})</span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-xs text-slate-800 font-medium">
                        {camp.protectedMetric} &le;{' '}
                        <span className="font-mono tabular-nums">{camp.protectedLimitPct}%</span>
                      </div>
                      {camp.hasConstraintConflict && (
                        <div className="text-[11px] text-amber-700 flex items-center gap-1 mt-0.5">
                          <AlertTriangle className="w-3 h-3 shrink-0" />
                          <span>Strictest cap applied</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      {approval?.status === 'approved_executed' ? (
                        <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Executed</span>
                        </span>
                      ) : plan && evaluation ? (
                        <span
                          className={`inline-flex items-center gap-1.5 font-medium ${
                            evaluation.overallPassed ? 'text-blue-700' : 'text-red-700'
                          }`}
                        >
                          <span>
                            Pending Sign-Off ({evaluation.complianceScorePct}%)
                          </span>
                        </span>
                      ) : (
                        <span className="text-slate-400">Ready</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenSimulator(camp.campaignId);
                        }}
                        className="text-xs font-medium text-slate-600 hover:text-slate-900"
                      >
                        Simulate
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenAgent(camp.campaignId);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-900"
                      >
                        <span>{plan ? 'Inspect' : 'Run Agent'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredCampaigns.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-slate-500">
                    <FileSpreadsheet className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    No campaigns matched your search query.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
