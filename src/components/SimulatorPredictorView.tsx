import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  CampaignActionPlan,
  CampaignSummary,
  EvaluationReport,
  HumanApprovalRecord,
  WhatIfSimulationResult,
} from '../types/marketing.ts';

interface SimulatorPredictorViewProps {
  campaigns: Omit<CampaignSummary, 'requests'>[];
  selectedCampaignId: string;
  onSelectCampaign: (campaignId: string) => void;
  onSimulationApplied: (
    campaignId: string,
    plan: CampaignActionPlan,
    evaluation: EvaluationReport,
    approval: HumanApprovalRecord | null
  ) => void;
}

export const SimulatorPredictorView: React.FC<SimulatorPredictorViewProps> = ({
  campaigns,
  selectedCampaignId,
  onSelectCampaign,
  onSimulationApplied,
}) => {
  const activeCampaign = campaigns.find((c) => c.campaignId === selectedCampaignId);

  const [budgetMultiplierPct, setBudgetMultiplierPct] = useState(100);
  const [protectedLimitOverridePct, setProtectedLimitOverridePct] = useState(
    activeCampaign?.protectedLimitPct ?? 8.0
  );
  const [adBudgetOverrides, setAdBudgetOverrides] = useState<Record<string, number>>({});
  const [simulation, setSimulation] = useState<WhatIfSimulationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [appliedBanner, setAppliedBanner] = useState<string | null>(null);

  useEffect(() => {
    if (activeCampaign) {
      setBudgetMultiplierPct(100);
      setProtectedLimitOverridePct(activeCampaign.protectedLimitPct);
      setAdBudgetOverrides({});
      setAppliedBanner(null);
    }
  }, [selectedCampaignId, activeCampaign]);

  const runSim = useCallback(
    async (
      multiplier: number,
      limitOverride: number,
      overrides: Record<string, number>
    ) => {
      if (!selectedCampaignId) return;
      setLoading(true);
      try {
        const resp = await fetch('/api/simulate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            campaignId: selectedCampaignId,
            budgetMultiplierPct: multiplier,
            protectedLimitOverridePct: limitOverride,
            adBudgetOverrides: overrides,
          }),
        });
        const data = await resp.json();
        if (resp.ok) {
          setSimulation(data);
        }
      } finally {
        setLoading(false);
      }
    },
    [selectedCampaignId]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      runSim(budgetMultiplierPct, protectedLimitOverridePct, adBudgetOverrides);
    }, 120);
    return () => clearTimeout(t);
  }, [budgetMultiplierPct, protectedLimitOverridePct, adBudgetOverrides, runSim]);

  const handleApplySimulation = async () => {
    setApplying(true);
    setAppliedBanner(null);
    try {
      const resp = await fetch('/api/simulate/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          campaignId: selectedCampaignId,
          budgetMultiplierPct,
          protectedLimitOverridePct,
          adBudgetOverrides,
        }),
      });
      const data = await resp.json();
      if (resp.ok && data.plan && data.evaluation) {
        onSimulationApplied(
          selectedCampaignId,
          data.plan,
          data.evaluation,
          data.approval ?? null
        );
        setAppliedBanner(
          `Simulation applied to ${selectedCampaignId} draft plan and routed to Human Approval.`
        );
      }
    } finally {
      setApplying(false);
    }
  };

  // SVG Chart geometry for Diminishing Returns Curve
  const chartW = 640;
  const chartH = 220;
  const padL = 52;
  const padR = 20;
  const padT = 18;
  const padB = 32;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const curve = simulation?.curve ?? [];
  const maxBudget = Math.max(1, ...curve.map((p) => p.budgetUsd));
  const minBudget = Math.min(...curve.map((p) => p.budgetUsd), 0);
  const maxOutcome = Math.max(10, ...curve.map((p) => p.predictedOutcomesP90));

  const xPos = (budget: number) => {
    const span = Math.max(1, maxBudget - minBudget);
    return padL + ((budget - minBudget) / span) * innerW;
  };
  const yPos = (outcomes: number) => padT + innerH - (outcomes / maxOutcome) * innerH;

  const p50Path = curve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xPos(pt.budgetUsd).toFixed(1)} ${yPos(pt.predictedOutcomesP50).toFixed(1)}`)
    .join(' ');

  const bandPath =
    curve.length > 0
      ? [
          ...curve.map(
            (pt, i) =>
              `${i === 0 ? 'M' : 'L'} ${xPos(pt.budgetUsd).toFixed(1)} ${yPos(pt.predictedOutcomesP90).toFixed(1)}`
          ),
          ...[...curve]
            .reverse()
            .map(
              (pt) =>
                `L ${xPos(pt.budgetUsd).toFixed(1)} ${yPos(pt.predictedOutcomesP10).toFixed(1)}`
            ),
          'Z',
        ].join(' ')
      : '';

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              What-If Simulator &amp; Outcome Predictor
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Adjust budget scale or safety limits to preview predicted outcomes (P10–P90) before applying.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <select
              value={selectedCampaignId}
              onChange={(e) => onSelectCampaign(e.target.value)}
              aria-label="Select campaign to simulate"
              className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {campaigns.map((c) => (
                <option key={c.campaignId} value={c.campaignId}>
                  {c.campaignId} · {c.campaignName}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                setBudgetMultiplierPct(100);
                setProtectedLimitOverridePct(activeCampaign?.protectedLimitPct ?? 8);
                setAdBudgetOverrides({});
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Optimal</span>
            </button>

            <button
              type="button"
              disabled={applying || !simulation}
              onClick={handleApplySimulation}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <span>{applying ? 'Applying...' : 'Apply to Draft Plan'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Sliders */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-medium text-slate-700 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
                <span>Budget Scale Multiplier</span>
              </span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {budgetMultiplierPct}% (${simulation?.simulatedTotalBudgetUsd.toLocaleString() ?? '—'})
              </span>
            </div>
            <input
              type="range"
              min={50}
              max={160}
              step={5}
              value={budgetMultiplierPct}
              onChange={(e) => {
                setBudgetMultiplierPct(Number(e.target.value));
                setAdBudgetOverrides({});
              }}
              className="w-full accent-blue-700"
            />
            <div className="flex justify-between text-[11px] text-slate-400 font-mono mt-1">
              <span>50% (Defensive)</span>
              <span>100% (Baseline)</span>
              <span>160% (Aggressive)</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-medium text-slate-700">
                Simulated {activeCampaign?.protectedMetric ?? 'Protected Metric'} Cap
              </span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                &le; {protectedLimitOverridePct.toFixed(1)}%
                <span className="text-slate-400 font-normal ml-1">
                  (Client Limit: {activeCampaign?.protectedLimitPct}%)
                </span>
              </span>
            </div>
            <input
              type="range"
              min={1.0}
              max={15.0}
              step={0.5}
              value={protectedLimitOverridePct}
              onChange={(e) => {
                setProtectedLimitOverridePct(Number(e.target.value));
                setAdBudgetOverrides({});
              }}
              className="w-full accent-blue-700"
            />
            <div className="flex justify-between text-[11px] text-slate-400 font-mono mt-1">
              <span>1.0% (Strictest)</span>
              <span>{activeCampaign?.protectedLimitPct}% (Contracted)</span>
              <span>15.0% (Permissive)</span>
            </div>
          </div>
        </div>

        {appliedBanner && (
          <div className="px-4 py-2.5 rounded-lg border border-emerald-200 bg-emerald-50 text-xs text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{appliedBanner}</span>
          </div>
        )}
      </div>

      {/* KPI Predictor Strip */}
      {simulation && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs font-medium text-slate-500">
              Predicted Outcomes (P50)
            </p>
            <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {simulation.predictedOutcomesP50.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              Range: {simulation.predictedOutcomesP10.toLocaleString()} –{' '}
              {simulation.predictedOutcomesP90.toLocaleString()} ({simulation.targetAchievementPct}% of target)
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs font-medium text-slate-500">Predicted Blended CPA &amp; ROAS</p>
            <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
              ${simulation.predictedBlendedCpaUsd.toFixed(2)}
            </p>
            <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              {simulation.predictedRoas.toFixed(2)}x ROAS · Target ${activeCampaign?.targetCpaUsd}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs font-medium text-slate-500">Allocated vs. Unallocated Reserve</p>
            <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
              ${simulation.simulatedAllocatedUsd.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-amber-700 font-mono tabular-nums">
              ${simulation.simulatedReserveUsd.toLocaleString()} reserve ({simulation.unlockedAdsCount} eligible / {simulation.lockedAdsCount} locked)
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs font-medium text-slate-500">Predicted Guardrail Exposure</p>
            <p
              className={`mt-2 text-2xl font-semibold font-mono tabular-nums ${
                simulation.guardrailRiskStatus === 'breach'
                  ? 'text-red-700'
                  : simulation.guardrailRiskStatus === 'elevated'
                  ? 'text-amber-700'
                  : 'text-emerald-700'
              }`}
            >
              {simulation.predictedProtectedMetricPct}%
            </p>
            <p className="mt-1 text-xs flex items-center gap-1 text-slate-600">
              {simulation.guardrailRiskStatus === 'breach' ? (
                <>
                  <ShieldAlert className="w-3.5 h-3.5 text-red-600" />
                  <span className="text-red-700 font-medium">
                    Breaches client {activeCampaign?.protectedLimitPct}% limit
                  </span>
                </>
              ) : simulation.guardrailRiskStatus === 'elevated' ? (
                <>
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  <span>Elevated (within client cap)</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Safe within client cap</span>
                </>
              )}
            </p>
          </div>
        </div>
      )}

      {/* Diminishing Returns Outcome Curve + Per-Ad Override Table */}
      {simulation && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5">
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Outcome Predictor Elasticity Curve (P10–P90)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Forecasted verified outcomes accounting for marginal CPA saturation
              </p>
            </div>

            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-56 overflow-visible"
              role="img"
              aria-label="Predicted outcomes curve"
            >
              {/* Grid lines */}
              {[0.25, 0.5, 0.75, 1].map((frac) => {
                const y = padT + innerH * (1 - frac);
                const val = Math.round(maxOutcome * frac);
                return (
                  <g key={frac}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={chartW - padR}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={padL - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 text-[11px] font-mono"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {/* Confidence Band */}
              {bandPath && <path d={bandPath} fill="#dbeafe" opacity={0.65} />}

              {/* P50 Curve */}
              {p50Path && (
                <path
                  d={p50Path}
                  fill="none"
                  stroke="#1d4ed8"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />
              )}

              {/* Current Simulated Point */}
              <circle
                cx={xPos(simulation.simulatedAllocatedUsd)}
                cy={yPos(simulation.predictedOutcomesP50)}
                r={5.5}
                fill="#1d4ed8"
                stroke="#ffffff"
                strokeWidth={2}
              />

              {/* X Axis Labels */}
              {curve.map((pt, i) => (
                <text
                  key={i}
                  x={xPos(pt.budgetUsd)}
                  y={chartH - 8}
                  textAnchor="middle"
                  className="fill-slate-500 text-[10px] font-mono"
                >
                  ${Math.round(pt.budgetUsd / 1000)}k
                </text>
              ))}
            </svg>

            <div className="mt-2 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
              <span>Shaded band: P10–P90 forecast uncertainty</span>
              <span className="font-mono">
                {loading ? 'Updating...' : `${curve.length}-point curve`}
              </span>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h3 className="text-sm font-semibold text-slate-900">
                Simulated Ad-Level Spend &amp; Manual Overrides
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Adjust individual ad allocations to see marginal CPA and outcome impact
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4">Ad &amp; Market</th>
                    <th className="py-2.5 px-4">Eligibility</th>
                    <th className="py-2.5 px-4 text-right">Allocated ($)</th>
                    <th className="py-2.5 px-4 text-right">Pred. Outcomes</th>
                    <th className="py-2.5 px-4 text-right">Marginal CPA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {simulation.adBreakdown.map((item) => (
                    <tr key={item.adId} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900">{item.adName}</div>
                        <div className="text-slate-500 font-mono">
                          {item.adId} · {item.market} · {item.creativeVersion}
                        </div>
                      </td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`font-medium ${
                            item.eligible ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        >
                          {item.eligible ? 'Eligible' : 'Locked'}
                        </span>
                        <div className="text-[11px] text-slate-500 max-w-[190px] truncate" title={item.eligibilityReason}>
                          {item.eligibilityReason}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <input
                          type="number"
                          min={0}
                          step={500}
                          disabled={!item.eligible}
                          value={item.allocatedUsd}
                          onChange={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            setAdBudgetOverrides((prev) => ({
                              ...prev,
                              [item.adId]: val,
                            }));
                          }}
                          className="w-24 px-2 py-1 text-right font-mono tabular-nums border border-slate-200 rounded bg-white disabled:bg-slate-100 disabled:text-slate-400"
                        />
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                        {item.predictedOutcomes.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        ${item.marginalCpaUsd.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
