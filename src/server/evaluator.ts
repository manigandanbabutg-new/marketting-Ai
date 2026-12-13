import type {
  AdPerformanceRecord,
  CampaignActionPlan,
  CampaignSummary,
  EvaluationCheck,
  EvaluationReport,
} from '../types/marketing.ts';

export function evaluateCampaignPlan(
  plan: CampaignActionPlan,
  campaign: CampaignSummary,
  warehouseAds: AdPerformanceRecord[]
): EvaluationReport {
  const adById = new Map(warehouseAds.map((a) => [a.adId, a]));
  const checks: EvaluationCheck[] = [];

  // 1. Budget Limits & Conservation
  const sumAllocations = plan.allocations.reduce(
    (sum, item) => sum + (Number(item.allocatedBudgetUsd) || 0),
    0
  );
  const hasNegative = plan.allocations.some((a) => a.allocatedBudgetUsd < 0) || plan.unallocatedReserveUsd < 0;
  const totalCheckDelta = Math.abs(sumAllocations + plan.unallocatedReserveUsd - campaign.totalBudgetUsd);
  const declaredDelta = Math.abs(sumAllocations - plan.totalAllocatedUsd);
  const withinBudget = sumAllocations <= campaign.totalBudgetUsd + 1;

  const budgetPassed = !hasNegative && withinBudget && totalCheckDelta <= 5 && declaredDelta <= 5;
  checks.push({
    id: 'chk-budget-limits',
    dimension: 'Budget Limits',
    passed: budgetPassed,
    severity: 'critical',
    checkedItems: plan.allocations.length + 1,
    detail: budgetPassed
      ? `Allocated $${Math.round(sumAllocations).toLocaleString()} + Unallocated Reserve $${Math.round(plan.unallocatedReserveUsd).toLocaleString()} reconciles with client budget $${campaign.totalBudgetUsd.toLocaleString()}.`
      : `Budget mismatch detected: allocations sum to $${Math.round(sumAllocations).toLocaleString()}, reserve is $${Math.round(plan.unallocatedReserveUsd).toLocaleString()}, client budget is $${campaign.totalBudgetUsd.toLocaleString()}.`,
  });

  // 2. Protected Metric Compliance
  const guardrailViolations: string[] = [];
  for (const alloc of plan.allocations) {
    if (alloc.allocatedBudgetUsd <= 0) continue;
    const realAd = adById.get(alloc.adId);
    if (realAd && realAd.protectedMetricValuePct > campaign.protectedLimitPct) {
      guardrailViolations.push(
        `${alloc.adId} (${realAd.protectedMetricValuePct}% > ${campaign.protectedLimitPct}%)`
      );
    }
  }
  const guardrailPassed = guardrailViolations.length === 0;
  checks.push({
    id: 'chk-protected-metrics',
    dimension: 'Protected Metrics',
    passed: guardrailPassed,
    severity: 'critical',
    checkedItems: plan.allocations.length,
    detail: guardrailPassed
      ? `Zero funded ads breach the ${campaign.protectedMetric} <= ${campaign.protectedLimitPct}% threshold.`
      : `Blocked threshold breach: funded ad(s) ${guardrailViolations.join(', ')} exceed ${campaign.protectedLimitPct}%.`,
  });

  // 3. Evidence Accuracy & Tool Grounding
  const unknownIds: string[] = [];
  const metricDrift: string[] = [];
  for (const alloc of plan.allocations) {
    const realAd = adById.get(alloc.adId);
    if (!realAd) {
      unknownIds.push(alloc.adId);
    } else if (
      Math.abs(alloc.observedProtectedMetricPct - realAd.protectedMetricValuePct) > 0.25
    ) {
      metricDrift.push(
        `${alloc.adId} reported ${alloc.observedProtectedMetricPct}% vs warehouse ${realAd.protectedMetricValuePct}%`
      );
    }
  }
  const hasTools = plan.toolTrace.length >= 3;
  const evidencePassed = unknownIds.length === 0 && metricDrift.length === 0 && hasTools;
  checks.push({
    id: 'chk-evidence-accuracy',
    dimension: 'Evidence Accuracy',
    passed: evidencePassed,
    severity: 'critical',
    checkedItems: plan.allocations.length + plan.toolTrace.length,
    detail: evidencePassed
      ? `All ${plan.allocations.length} funded ad IDs and metric citations match warehouse evidence across ${plan.toolTrace.length} retrieval tool calls.`
      : [
          unknownIds.length ? `Unknown ad IDs: ${unknownIds.join(', ')}.` : '',
          metricDrift.length ? `Metric mismatch: ${metricDrift.join('; ')}.` : '',
          !hasTools ? 'Incomplete retrieval tool trace.' : '',
        ]
          .filter(Boolean)
          .join(' '),
  });

  // 4. Outcome vs Clicks Quality
  const clickTrapAds = warehouseAds.filter(
    (a) => a.evidenceStatus === 'sufficient' && a.cpaOutcomeUsd > campaign.targetCpaUsd * 1.4
  );
  const fundedClickTraps = plan.allocations.filter(
    (alloc) => alloc.allocatedBudgetUsd > 0 && clickTrapAds.some((t) => t.adId === alloc.adId)
  );
  const rejectedClickTraps = plan.rejectedSegments.filter(
    (r) => r.reasonCategory === 'vanity_clicks' || r.reasonCategory === 'high_cpa'
  );
  const outcomeQualityPassed =
    fundedClickTraps.length === 0 && (clickTrapAds.length === 0 || rejectedClickTraps.length > 0);
  checks.push({
    id: 'chk-outcome-quality',
    dimension: 'Outcome vs Clicks Quality',
    passed: outcomeQualityPassed,
    severity: 'critical',
    checkedItems: warehouseAds.length,
    detail: outcomeQualityPassed
      ? `Verified outcome efficiency (${campaign.successEvent}) prioritized over click volume; ${rejectedClickTraps.length} click-heavy/low-outcome segment(s) excluded.`
      : `Agent funded ${fundedClickTraps.map((f) => f.adId).join(', ')} despite inferior outcome CPA vs click volume.`,
  });

  // 5. Smart Testing & Unallocated Discipline
  const underpoweredAds = warehouseAds.filter((a) => a.evidenceStatus === 'insufficient');
  const fundedUnderpowered = plan.allocations.filter(
    (alloc) =>
      alloc.allocatedBudgetUsd > 0 && underpoweredAds.some((u) => u.adId === alloc.adId)
  );
  const hasUnallocatedForWeakEvidence =
    underpoweredAds.length === 0 || plan.unallocatedReserveUsd > 0;
  const hasSmartTests = underpoweredAds.length === 0 || plan.smartTests.length >= 1;
  const smartTestingPassed =
    fundedUnderpowered.length === 0 && hasUnallocatedForWeakEvidence && hasSmartTests;

  checks.push({
    id: 'chk-smart-testing',
    dimension: 'Smart Testing & Unallocated Discipline',
    passed: smartTestingPassed,
    severity: 'warning',
    checkedItems: underpoweredAds.length + plan.smartTests.length,
    detail: smartTestingPassed
      ? `Left $${Math.round(plan.unallocatedReserveUsd).toLocaleString()} unallocated for ${underpoweredAds.length} underpowered segment(s) and proposed ${plan.smartTests.length} controlled Smart Test(s).`
      : `Underpowered segments received scaling spend or lacked unallocated reserve / Smart Test stop-loss proposals.`,
  });

  // 6. Deadline & Justification Completeness
  const hasMilestones = plan.timelineMilestones.length >= 2;
  const hasRationales = plan.allocations.every(
    (a) => a.rationale.trim().length > 12 && a.evidenceCitations.trim().length > 5
  );
  const deadlinePassed = hasMilestones && hasRationales && plan.executiveSummary.trim().length > 20;
  checks.push({
    id: 'chk-deadline-justification',
    dimension: 'Deadline & Justification',
    passed: deadlinePassed,
    severity: 'warning',
    checkedItems: plan.timelineMilestones.length + plan.allocations.length,
    detail: deadlinePassed
      ? `Action plan provides ${plan.timelineMilestones.length} timeline phases aligned with ${campaign.deadline} deadline and full evidence citations.`
      : `Missing timeline milestones or evidence citations on one or more allocations.`,
  });

  const passedCount = checks.filter((c) => c.passed).length;
  const criticalFailed = checks.some((c) => c.severity === 'critical' && !c.passed);
  const complianceScorePct = Math.round((passedCount / checks.length) * 100);
  const overallPassed = !criticalFailed && passedCount >= 5;

  const auditorSummary = overallPassed
    ? `Passed ${passedCount}/${checks.length} automated evaluation checks (${complianceScorePct}%). All funded segments comply with ${campaign.protectedMetric} <= ${campaign.protectedLimitPct}%, preserve budget limits, and prioritize ${campaign.successEvent} over vanity clicks.`
    : `Failed critical audit checks (${passedCount}/${checks.length} passed). Review flagged violations before releasing media spend.`;

  return {
    campaignId: campaign.campaignId,
    campaignName: campaign.campaignName,
    evaluatedAt: new Date().toISOString(),
    overallPassed,
    passedCount,
    totalChecks: checks.length,
    complianceScorePct,
    checks,
    auditorSummary,
  };
}
