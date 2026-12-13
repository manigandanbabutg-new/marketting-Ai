import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  FastForward,
  FlaskConical,
  PauseCircle,
  Play,
  ShieldAlert,
} from 'lucide-react';
import type { CampaignAnomaly, TrackedExperiment } from '../types/marketing.ts';

interface ExperimentsAnomaliesViewProps {
  experiments: TrackedExperiment[];
  anomalies: CampaignAnomaly[];
  onExperimentsUpdated: (experiments: TrackedExperiment[]) => void;
  onAnomaliesUpdated: (anomalies: CampaignAnomaly[]) => void;
  onInvestigateCampaign: (campaignId: string) => void;
}

export const ExperimentsAnomaliesView: React.FC<ExperimentsAnomaliesViewProps> = ({
  experiments,
  anomalies,
  onExperimentsUpdated,
  onAnomaliesUpdated,
  onInvestigateCampaign,
}) => {
  const [subTab, setSubTab] = useState<'experiments' | 'anomalies'>('experiments');
  const [severityFilter, setSeverityFilter] = useState<'all' | 'critical' | 'warning'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleLaunch = async (experimentId: string) => {
    setBusyId(experimentId);
    try {
      const resp = await fetch('/api/experiments/launch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ experimentId }),
      });
      const data = await resp.json();
      if (resp.ok && data.experiments) onExperimentsUpdated(data.experiments);
    } finally {
      setBusyId(null);
    }
  };

  const handleTick = async (
    experimentId: string,
    overrideMetrics?: { protectedMetricPct?: number; clicks?: number; outcomes?: number }
  ) => {
    setBusyId(experimentId);
    try {
      const resp = await fetch('/api/experiments/tick', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ experimentId, overrideMetrics }),
      });
      const data = await resp.json();
      if (resp.ok && data.experiments) onExperimentsUpdated(data.experiments);
    } finally {
      setBusyId(null);
    }
  };

  const handlePromote = async (experimentId: string) => {
    setBusyId(experimentId);
    try {
      const resp = await fetch('/api/experiments/promote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ experimentId }),
      });
      const data = await resp.json();
      if (resp.ok && data.experiments) onExperimentsUpdated(data.experiments);
    } finally {
      setBusyId(null);
    }
  };

  const handleQuarantineAnomaly = async (anomaly: CampaignAnomaly) => {
    setBusyId(anomaly.anomalyId);
    try {
      const resp = await fetch('/api/anomalies/quarantine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          anomalyId: anomaly.anomalyId,
          campaignId: anomaly.campaignId,
          adId: anomaly.adId,
        }),
      });
      const data = await resp.json();
      if (resp.ok && data.anomalies) onAnomaliesUpdated(data.anomalies);
    } finally {
      setBusyId(null);
    }
  };

  const unresolvedAnomalies = anomalies.filter((a) => !a.resolved);
  const filteredAnomalies = anomalies.filter((a) =>
    severityFilter === 'all' ? true : a.severity === severityFilter
  );

  return (
    <div className="space-y-6">
      {/* Segmented Header */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Tests &amp; Anomaly Alerts
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Track creative experiments with auto stop-loss, and quarantine risky or click-bait ads.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0 w-fit">
          <button
            type="button"
            onClick={() => setSubTab('experiments')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'experiments'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Experiment Tracker ({experiments.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('anomalies')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'anomalies'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Anomaly Detection ({unresolvedAnomalies.length} Active)
          </button>
        </div>
      </div>

      {subTab === 'experiments' ? (
        <div className="space-y-4">
          {experiments.map((exp) => {
            const samplePct = Math.min(
              100,
              Math.round((exp.observedClicks / Math.max(1, exp.minimumSampleClicks)) * 100)
            );
            const currentCpa =
              exp.observedOutcomes > 0 ? exp.spentUsd / exp.observedOutcomes : 0;

            return (
              <div
                key={exp.experimentId}
                className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-slate-900">
                        {exp.experimentId}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-slate-800">{exp.campaignName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-slate-500">
                        {exp.targetMarket} ({exp.targetCreativeVersion})
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-slate-900">{exp.hypothesis}</p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Creative Change: {exp.creativeChange}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {exp.status === 'winner_validated' ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{exp.promotedToScale ? 'Promoted to Scale' : 'Winner Validated'}</span>
                      </span>
                    ) : exp.status === 'stopped_guardrail' ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                        <ShieldAlert className="w-4 h-4" />
                        <span>Stopped by Guardrail</span>
                      </span>
                    ) : exp.status === 'running' ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
                        <FlaskConical className="w-4 h-4" />
                        <span>Running</span>
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-slate-500 capitalize">
                        {exp.status.replace(/_/g, ' ')}
                      </span>
                    )}
                  </div>
                </div>

                {/* Progress & Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-slate-100 text-xs">
                  <div>
                    <p className="text-slate-500">Sample Progress</p>
                    <p className="mt-1 font-mono tabular-nums font-semibold text-slate-900">
                      {exp.observedClicks} / {exp.minimumSampleClicks} clicks ({samplePct}%)
                    </p>
                    <div className="mt-1.5 h-1.5 bg-slate-100 rounded-xs overflow-hidden">
                      <div
                        style={{ width: `${samplePct}%` }}
                        className={`h-full ${
                          exp.status === 'stopped_guardrail'
                            ? 'bg-red-600'
                            : exp.status === 'winner_validated'
                            ? 'bg-emerald-600'
                            : 'bg-blue-700'
                        }`}
                      />
                    </div>
                  </div>
                  <div>
                    <p className="text-slate-500">Spend / Cap</p>
                    <p className="mt-1 font-mono tabular-nums font-semibold text-slate-900">
                      ${exp.spentUsd.toLocaleString()} / ${exp.budgetCapUsd.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Observed Outcomes &amp; CPA</p>
                    <p className="mt-1 font-mono tabular-nums font-semibold text-slate-900">
                      {exp.observedOutcomes} ({currentCpa > 0 ? `$${currentCpa.toFixed(2)}` : '—'})
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Protected Metric vs Limit</p>
                    <p
                      className={`mt-1 font-mono tabular-nums font-semibold ${
                        exp.observedProtectedMetricPct > exp.protectedLimitPct
                          ? 'text-red-700'
                          : 'text-emerald-700'
                      }`}
                    >
                      {exp.observedProtectedMetricPct}% / &le; {exp.protectedLimitPct}%
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
                  <p className="text-slate-600">
                    <strong className="font-medium text-slate-800">Autonomous Monitor:</strong>{' '}
                    {exp.autonomousDecisionNote}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {exp.status === 'queued' && (
                      <button
                        type="button"
                        disabled={busyId === exp.experimentId}
                        onClick={() => handleLaunch(exp.experimentId)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md"
                      >
                        <Play className="w-3 h-3" />
                        <span>Launch Test</span>
                      </button>
                    )}

                    {(exp.status === 'running' || exp.status === 'inconclusive') && (
                      <>
                        <button
                          type="button"
                          disabled={busyId === exp.experimentId}
                          onClick={() => handleTick(exp.experimentId)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md"
                        >
                          <FastForward className="w-3 h-3" />
                          <span>Advance Sample</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === exp.experimentId}
                          onClick={() =>
                            handleTick(exp.experimentId, {
                              protectedMetricPct: Number((exp.protectedLimitPct + 2.4).toFixed(1)),
                            })
                          }
                          className="px-3 py-1.5 font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-md"
                        >
                          Test Stop-Loss
                        </button>
                      </>
                    )}

                    {exp.status === 'winner_validated' && !exp.promotedToScale && (
                      <button
                        type="button"
                        disabled={busyId === exp.experimentId}
                        onClick={() => handlePromote(exp.experimentId)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-md"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        <span>Promote to Scale</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['all', 'critical', 'warning'] as const).map((sev) => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setSeverityFilter(sev)}
                  className={`px-3 py-1 text-xs font-medium rounded-md capitalize transition-colors ${
                    severityFilter === sev
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {sev}
                </button>
              ))}
            </div>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {filteredAnomalies.length} detected anomalies
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Campaign &amp; Ad</th>
                  <th className="py-3 px-4">Anomaly Type</th>
                  <th className="py-3 px-4">Observed vs Baseline</th>
                  <th className="py-3 px-4 text-right">Exposed Spend</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Mitigation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredAnomalies.slice(0, 40).map((anm) => (
                  <tr key={anm.anomalyId} className="hover:bg-slate-50/70 align-top">
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{anm.campaignName}</div>
                      <div className="text-slate-500 font-mono mt-0.5">
                        {anm.adId} · {anm.market} · {anm.creativeVersion}
                      </div>
                      <p className="text-slate-600 mt-1 max-w-md">{anm.explanation}</p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 font-medium capitalize ${
                          anm.severity === 'critical' ? 'text-red-700' : 'text-amber-700'
                        }`}
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>{anm.category.replace(/_/g, ' ')}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums">
                      <div className="text-slate-900 font-medium">{anm.metricObserved}</div>
                      <div className="text-slate-500">Baseline: {anm.expectedBaseline}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                      ${anm.impactUsd.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {anm.resolved ? (
                        <span className="text-emerald-700 font-medium inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Quarantined</span>
                        </span>
                      ) : (
                        <span className="text-red-700 font-medium">Unresolved</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                      {!anm.resolved && (
                        <button
                          type="button"
                          disabled={busyId === anm.anomalyId}
                          onClick={() => handleQuarantineAnomaly(anm)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded"
                        >
                          <PauseCircle className="w-3 h-3" />
                          <span>Quarantine</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onInvestigateCampaign(anm.campaignId)}
                        className="text-blue-700 hover:text-blue-900 font-medium"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
