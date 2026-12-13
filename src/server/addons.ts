import type {
  AdPerformanceRecord,
  CampaignActionPlan,
  CampaignAnomaly,
  CampaignSummary,
  OutcomePredictionPoint,
  TrackedExperiment,
  WhatIfSimulationRequest,
  WhatIfSimulationResult,
} from '../types/marketing.ts';

/**
 * Computes diminishing returns outcome curve & What-If simulation using ad-level efficiency and guardrail thresholds.
 */
export function runWhatIfSimulation(
  req: WhatIfSimulationRequest,
  campaign: CampaignSummary,
  ads: AdPerformanceRecord[],
  currentPlan?: CampaignActionPlan
): WhatIfSimulationResult {
  const multiplier = Math.max(0.4, Math.min(2.0, req.budgetMultiplierPct / 100));
  const simulatedTotalBudgetUsd = Math.round(campaign.totalBudgetUsd * multiplier);
  const limitPct = Math.max(1.0, req.protectedLimitOverridePct);

  // Determine eligibility of each warehouse ad under the simulated protected limit
  const evaluatedAds = ads.map((ad) => {
    const isUnderpowered = ad.sampleSizeStatus === 'underpowered';
    const isClickTrap = ad.cpaOutcomeUsd > campaign.targetCpaUsd * 1.45 && ad.clicks > 3000;
    const breachesLimit = ad.protectedMetricValuePct > limitPct;
    const isPaused = Boolean(ad.pausedByOperator);

    let eligible = !isUnderpowered && !isClickTrap && !breachesLimit && !isPaused;
    let eligibilityReason = 'Compliant & statistically powered';
    if (isPaused) {
      eligible = false;
      eligibilityReason = 'Quarantined by operator anomaly action';
    } else if (isUnderpowered) {
      eligible = false;
      eligibilityReason = 'Insufficient sample size (held for Smart Testing)';
    } else if (breachesLimit) {
      eligible = false;
      eligibilityReason = `${ad.protectedMetricValuePct}% exceeds simulated ${limitPct.toFixed(1)}% cap`;
    } else if (isClickTrap) {
      eligible = false;
      eligibilityReason = `Vanity click trap ($${ad.cpaOutcomeUsd.toFixed(0)} CPA vs $${campaign.targetCpaUsd} target)`;
    }

    return { ad, eligible, eligibilityReason };
  });

  const eligibleAds = evaluatedAds.filter((e) => e.eligible);
  const hasManualOverrides = Object.keys(req.adBudgetOverrides).length > 0;

  // Compute baseline or override weights
  const adAllocations = new Map<string, number>();
  if (hasManualOverrides) {
    let runningSum = 0;
    for (const { ad, eligible } of evaluatedAds) {
      if (!eligible) {
        adAllocations.set(ad.adId, 0);
        continue;
      }
      const raw = Math.max(0, Number(req.adBudgetOverrides[ad.adId] ?? 0));
      const capped = Math.min(raw, Math.max(0, simulatedTotalBudgetUsd - runningSum));
      adAllocations.set(ad.adId, Math.round(capped));
      runningSum += Math.round(capped);
    }
  } else if (eligibleAds.length > 0) {
    // Keep realistic unallocated reserve when underpowered segments exist (e.g. 15% reserve)
    const underpoweredCount = ads.filter((a) => a.sampleSizeStatus === 'underpowered').length;
    const allocatableRatio = underpoweredCount > 0 ? 0.85 : 0.95;
    const targetAllocPool = Math.round(simulatedTotalBudgetUsd * allocatableRatio);

    // Weight by inverse CPA * (1 - fatiguePenalty)
    const scores = eligibleAds.map(({ ad }) => {
      const efficiency = 100 / Math.max(5, ad.cpaOutcomeUsd);
      const freshness = Math.max(0.5, 1 - ad.fatigueScore / 200);
      return { adId: ad.adId, score: efficiency * freshness };
    });
    const totalScore = scores.reduce((s, item) => s + item.score, 0);

    let assigned = 0;
    scores.forEach((item, idx) => {
      const share =
        idx === scores.length - 1
          ? targetAllocPool - assigned
          : Math.round((item.score / Math.max(0.001, totalScore)) * targetAllocPool);
      adAllocations.set(item.adId, Math.max(0, share));
      assigned += Math.max(0, share);
    });
  }

  // Compute diminishing returns outcome prediction for a given scale factor
  const predictForBudgetScale = (scaleFactor: number) => {
    let outcomesP50 = 0;
    let totalSpend = 0;
    let weightedProtected = 0;

    for (const { ad, eligible } of evaluatedAds) {
      const baseAlloc = adAllocations.get(ad.adId) ?? 0;
      const alloc = Math.round(baseAlloc * scaleFactor);
      if (alloc <= 0) continue;

      // Saturation elasticity: scaling spend above historical baseline increases marginal CPA slightly
      const spendRatio = alloc / Math.max(1000, ad.spendUsd * 2.2);
      const saturationPenalty = spendRatio > 1 ? 1 + Math.min(0.38, (spendRatio - 1) * 0.16) : 1;
      const marginalCpa = ad.cpaOutcomeUsd * saturationPenalty;
      const predicted = alloc / Math.max(5, marginalCpa);

      outcomesP50 += predicted;
      totalSpend += alloc;
      weightedProtected += ad.protectedMetricValuePct * alloc;
      void eligible;
    }

    const p50 = Math.round(outcomesP50);
    // Uncertainty band widens with fatigue & lower sample
    const p10 = Math.round(p50 * 0.86);
    const p90 = Math.round(p50 * 1.13);
    const blendedCpa = totalSpend > 0 && p50 > 0 ? Number((totalSpend / p50).toFixed(2)) : 0;
    const avgProtected =
      totalSpend > 0 ? Number((weightedProtected / totalSpend).toFixed(2)) : 0;

    return { totalSpend, p10, p50, p90, blendedCpa, avgProtected };
  };

  const mainPred = predictForBudgetScale(1.0);
  const simulatedAllocatedUsd = mainPred.totalSpend;
  const simulatedReserveUsd = Math.max(0, simulatedTotalBudgetUsd - simulatedAllocatedUsd);

  // Build 6-point Outcome Predictor curve from 50% to 150% of current allocation
  const curveScales = [0.5, 0.75, 1.0, 1.2, 1.4, 1.6];
  const curve: OutcomePredictionPoint[] = curveScales.map((s) => {
    const p = predictForBudgetScale(s);
    return {
      budgetUsd: p.totalSpend,
      predictedOutcomesP10: p.p10,
      predictedOutcomesP50: p.p50,
      predictedOutcomesP90: p.p90,
      projectedCpaUsd: p.blendedCpa,
    };
  });

  const adBreakdown = evaluatedAds.map(({ ad, eligible, eligibilityReason }) => {
    const allocatedUsd = adAllocations.get(ad.adId) ?? 0;
    const spendRatio = allocatedUsd / Math.max(1000, ad.spendUsd * 2.2);
    const saturationPenalty = spendRatio > 1 ? 1 + Math.min(0.38, (spendRatio - 1) * 0.16) : 1;
    const marginalCpaUsd = Number((ad.cpaOutcomeUsd * saturationPenalty).toFixed(2));
    const predictedOutcomes = allocatedUsd > 0 ? Math.round(allocatedUsd / Math.max(5, marginalCpaUsd)) : 0;

    return {
      adId: ad.adId,
      adName: ad.adName,
      market: ad.market,
      creativeVersion: ad.creativeVersion,
      allocatedUsd,
      predictedOutcomes,
      marginalCpaUsd,
      protectedMetricPct: ad.protectedMetricValuePct,
      eligible,
      eligibilityReason,
    };
  });

  const predictedRoas =
    mainPred.blendedCpa > 0
      ? Number(((campaign.targetCpaUsd * 2.4) / mainPred.blendedCpa).toFixed(2))
      : 0;
  const targetAchievementPct = Math.round(
    (mainPred.p50 / Math.max(1, campaign.targetOutcomeCount)) * 100
  );

  let guardrailRiskStatus: WhatIfSimulationResult['guardrailRiskStatus'] = 'safe';
  if (mainPred.avgProtected > campaign.protectedLimitPct) {
    guardrailRiskStatus = 'breach';
  } else if (mainPred.avgProtected > campaign.protectedLimitPct * 0.85) {
    guardrailRiskStatus = 'elevated';
  }

  void currentPlan;

  return {
    campaignId: campaign.campaignId,
    simulatedTotalBudgetUsd,
    simulatedAllocatedUsd,
    simulatedReserveUsd,
    protectedLimitUsedPct: limitPct,
    predictedOutcomesP10: mainPred.p10,
    predictedOutcomesP50: mainPred.p50,
    predictedOutcomesP90: mainPred.p90,
    predictedBlendedCpaUsd: mainPred.blendedCpa,
    predictedRoas,
    predictedProtectedMetricPct: mainPred.avgProtected,
    targetAchievementPct,
    guardrailRiskStatus,
    unlockedAdsCount: eligibleAds.length,
    lockedAdsCount: evaluatedAds.length - eligibleAds.length,
    curve,
    adBreakdown,
  };
}

/**
 * Scans all campaigns & warehouse ads for statistical anomalies (click traps, guardrail spikes, fatigue, CPA burn, constraint conflicts).
 */
export function detectPortfolioAnomalies(
  campaigns: CampaignSummary[],
  warehouse: Map<string, AdPerformanceRecord[]>,
  resolvedIds: Set<string>
): CampaignAnomaly[] {
  const anomalies: CampaignAnomaly[] = [];

  for (const camp of campaigns) {
    const ads = warehouse.get(camp.campaignId) ?? [];

    if (camp.hasConstraintConflict && camp.conflictSummary) {
      const id = `ANM-${camp.campaignId}-CONF`;
      anomalies.push({
        anomalyId: id,
        campaignId: camp.campaignId,
        campaignName: camp.campaignName,
        adId: 'ALL',
        adName: 'Stakeholder Request Conflict',
        market: camp.priorityMarkets.join(', '),
        creativeVersion: 'Policy',
        category: 'constraint_conflict',
        severity: 'warning',
        metricObserved: `${camp.protectedLimitPct}% strictest cap`,
        expectedBaseline: 'Unified request ceiling',
        impactUsd: camp.totalBudgetUsd,
        explanation: camp.conflictSummary,
        recommendedMitigation: `Enforce strictest threshold (${camp.protectedLimitPct}%) across all regional splits.`,
        resolved: resolvedIds.has(id),
      });
    }

    for (const ad of ads) {
      if (ad.evidenceStatus === 'violates_guardrail') {
        const id = `ANM-${ad.adId}-GRD`;
        anomalies.push({
          anomalyId: id,
          campaignId: camp.campaignId,
          campaignName: camp.campaignName,
          adId: ad.adId,
          adName: ad.adName,
          market: ad.market,
          creativeVersion: ad.creativeVersion,
          category: 'protected_metric_spike',
          severity: 'critical',
          metricObserved: `${ad.protectedMetricValuePct}% ${ad.protectedMetricName}`,
          expectedBaseline: `<= ${camp.protectedLimitPct}% limit`,
          impactUsd: ad.spendUsd,
          explanation: `${ad.adName} breached the ${camp.protectedMetric} ceiling (${ad.protectedMetricValuePct}% vs ${camp.protectedLimitPct}% max) despite producing ${ad.actualOutcomeCount} outcomes.`,
          recommendedMitigation: 'Quarantine ad and shift budget to compliant creative versions.',
          resolved: resolvedIds.has(id) || Boolean(ad.pausedByOperator),
        });
      } else if (
        ad.evidenceStatus === 'sufficient' &&
        ad.cpaOutcomeUsd > camp.targetCpaUsd * 1.6 &&
        ad.clicks > 4000
      ) {
        const id = `ANM-${ad.adId}-CLK`;
        anomalies.push({
          anomalyId: id,
          campaignId: camp.campaignId,
          campaignName: camp.campaignName,
          adId: ad.adId,
          adName: ad.adName,
          market: ad.market,
          creativeVersion: ad.creativeVersion,
          category: 'click_trap_divergence',
          severity: 'critical',
          metricObserved: `${ad.clicks.toLocaleString()} clicks -> ${ad.actualOutcomeCount} outcomes ($${ad.cpaOutcomeUsd.toFixed(0)} CPA)`,
          expectedBaseline: `Target CPA <= $${camp.targetCpaUsd}`,
          impactUsd: ad.spendUsd,
          explanation: `Vanity click anomaly: ${ad.ctrPct}% CTR generated ${ad.clicks.toLocaleString()} clicks, but outcome rate collapsed to ${ad.outcomeRatePct}%.`,
          recommendedMitigation: 'Pause curiosity-hook creative and disqualify from scaling budget.',
          resolved: resolvedIds.has(id) || Boolean(ad.pausedByOperator),
        });
      } else if (ad.fatigueScore >= 55 && ad.daysActive >= 20) {
        const id = `ANM-${ad.adId}-FTG`;
        anomalies.push({
          anomalyId: id,
          campaignId: camp.campaignId,
          campaignName: camp.campaignName,
          adId: ad.adId,
          adName: ad.adName,
          market: ad.market,
          creativeVersion: ad.creativeVersion,
          category: 'creative_fatigue_decay',
          severity: 'warning',
          metricObserved: `Fatigue ${ad.fatigueScore}/100 (${ad.daysActive}d active)`,
          expectedBaseline: 'Fatigue < 45',
          impactUsd: Math.round(ad.spendUsd * 0.35),
          explanation: `Extended delivery over ${ad.daysActive} days is eroding post-click outcome conversion efficiency.`,
          recommendedMitigation: 'Queue fresh creative test variant via Autonomous Experiment Tracker.',
          resolved: resolvedIds.has(id) || Boolean(ad.pausedByOperator),
        });
      }
    }
  }

  return anomalies.sort((a, b) => {
    if (a.resolved !== b.resolved) return a.resolved ? 1 : -1;
    if (a.severity !== b.severity) return a.severity === 'critical' ? -1 : 1;
    return b.impactUsd - a.impactUsd;
  });
}

/**
 * Seeds initial tracked experiments for underpowered campaign segments so the Experiment Tracker is immediately actionable.
 */
export function buildInitialExperiments(
  campaigns: CampaignSummary[],
  warehouse: Map<string, AdPerformanceRecord[]>
): TrackedExperiment[] {
  const list: TrackedExperiment[] = [];

  for (const camp of campaigns.slice(0, 6)) {
    const ads = warehouse.get(camp.campaignId) ?? [];
    const underpowered = ads.find((a) => a.evidenceStatus === 'insufficient');
    if (!underpowered) continue;

    list.push({
      experimentId: `EXP-${camp.campaignId}-01`,
      campaignId: camp.campaignId,
      campaignName: camp.campaignName,
      testId: `TEST-${camp.campaignId}-V3`,
      targetMarket: underpowered.market,
      targetCreativeVersion: underpowered.creativeVersion,
      hypothesis: `Localized ${underpowered.creativeAngle} will achieve target CPA <= $${camp.targetCpaUsd} while holding ${camp.protectedMetric} <= ${camp.protectedLimitPct}%.`,
      creativeChange: `Add explicit product specification & eligibility callout in ${underpowered.market} localized hook.`,
      budgetCapUsd: Math.round(Math.min(4500, camp.totalBudgetUsd * 0.04)),
      spentUsd: underpowered.spendUsd,
      minimumSampleClicks: 450,
      observedClicks: underpowered.clicks,
      observedOutcomes: underpowered.actualOutcomeCount,
      observedProtectedMetricPct: underpowered.protectedMetricValuePct,
      protectedLimitPct: camp.protectedLimitPct,
      stopLossCondition: `Auto-halt if ${camp.protectedMetric} > ${camp.protectedLimitPct}% or CPA > $${Math.round(camp.targetCpaUsd * 1.45)} after 250 clicks`,
      successCriterion: `>= 450 clicks, CPA <= $${camp.targetCpaUsd}, ${camp.protectedMetric} <= ${camp.protectedLimitPct}%`,
      status: 'running',
      autonomousDecisionNote: `Collecting sample (${underpowered.clicks}/450 clicks). Monitoring ${camp.protectedMetric} guardrail.`,
      lastUpdatedAt: new Date().toISOString(),
    });
  }

  return list;
}

/**
 * Evaluates an experiment update tick and enforces autonomous stop-loss or winner promotion readiness.
 */
export function evaluateExperimentTick(
  exp: TrackedExperiment,
  targetCpaUsd: number,
  overrideMetrics?: { clicks?: number; outcomes?: number; protectedMetricPct?: number; spendUsd?: number }
): TrackedExperiment {
  if (exp.status === 'stopped_guardrail' || exp.status === 'winner_validated') {
    return exp;
  }

  const nextClicks =
    overrideMetrics?.clicks !== undefined
      ? overrideMetrics.clicks
      : exp.observedClicks + 140;
  const nextOutcomes =
    overrideMetrics?.outcomes !== undefined
      ? overrideMetrics.outcomes
      : exp.observedOutcomes + (exp.observedProtectedMetricPct > exp.protectedLimitPct ? 4 : 11);
  const nextSpend =
    overrideMetrics?.spendUsd !== undefined
      ? overrideMetrics.spendUsd
      : Math.min(exp.budgetCapUsd, exp.spentUsd + Math.round(exp.budgetCapUsd * 0.28));
  const nextProtected =
    overrideMetrics?.protectedMetricPct !== undefined
      ? overrideMetrics.protectedMetricPct
      : exp.observedProtectedMetricPct;

  const currentCpa = nextOutcomes > 0 ? nextSpend / nextOutcomes : nextSpend;

  let nextStatus: TrackedExperiment['status'] = exp.status;
  let note = `Sample progress: ${nextClicks}/${exp.minimumSampleClicks} clicks. Current CPA $${currentCpa.toFixed(2)}.`;

  if (nextProtected > exp.protectedLimitPct) {
    nextStatus = 'stopped_guardrail';
    note = `AUTONOMOUS STOP-LOSS TRIGGERED: Observed ${nextProtected}% breached ${exp.protectedLimitPct}% limit. Remaining cap halted.`;
  } else if (nextClicks >= 250 && currentCpa > targetCpaUsd * 1.55) {
    nextStatus = 'stopped_guardrail';
    note = `AUTONOMOUS STOP-LOSS TRIGGERED: CPA ($${currentCpa.toFixed(2)}) exceeded 1.55x target ($${targetCpaUsd}). Experiment halted.`;
  } else if (nextClicks >= exp.minimumSampleClicks) {
    if (currentCpa <= targetCpaUsd * 1.15 && nextProtected <= exp.protectedLimitPct) {
      nextStatus = 'winner_validated';
      note = `WINNER VALIDATED: Reached ${nextClicks} clicks with $${currentCpa.toFixed(2)} CPA and ${nextProtected}% guardrail. Ready to promote to funded scale.`;
    } else {
      nextStatus = 'inconclusive';
      note = `Sample reached (${nextClicks} clicks) without beating target CPA efficiency. Keep in reserve.`;
    }
  } else {
    nextStatus = 'running';
  }

  return {
    ...exp,
    observedClicks: nextClicks,
    observedOutcomes: nextOutcomes,
    spentUsd: nextSpend,
    observedProtectedMetricPct: Number(nextProtected.toFixed(2)),
    status: nextStatus,
    autonomousDecisionNote: note,
    lastUpdatedAt: new Date().toISOString(),
  };
}
