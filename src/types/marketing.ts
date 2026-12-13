export type PrimaryObjective =
  | 'Fulfilled Orders'
  | 'Qualified Downloads'
  | 'Retained Purchases'
  | 'Activated Trials'
  | 'Verified Subscriptions';

export type ProtectedMetricName =
  | 'Return Rate'
  | 'Refund Rate'
  | '30-Day Churn'
  | 'Chargeback Rate'
  | 'Support Ticket Rate';

export type EvidenceStatus = 'sufficient' | 'insufficient' | 'violates_guardrail';

export interface ClientRequest {
  requestId: string;
  campaignId: string;
  campaignName: string;
  clientName: string;
  industry: string;
  requesterTeam: string;
  budgetUsd: number;
  objective: PrimaryObjective;
  successEvent: string;
  targetOutcomeCount: number;
  targetCpaUsd: number;
  deadline: string;
  protectedMetric: ProtectedMetricName;
  protectedLimitPct: number;
  priorityMarket: string;
  notes: string;
}

export interface CampaignSummary {
  campaignId: string;
  campaignName: string;
  clientName: string;
  industry: string;
  requestCount: number;
  totalBudgetUsd: number;
  objective: PrimaryObjective;
  successEvent: string;
  targetOutcomeCount: number;
  targetCpaUsd: number;
  deadline: string;
  protectedMetric: ProtectedMetricName;
  protectedLimitPct: number;
  priorityMarkets: string[];
  hasConstraintConflict: boolean;
  conflictSummary: string | null;
  requests: ClientRequest[];
}

export interface AdPerformanceRecord {
  adId: string;
  campaignId: string;
  adName: string;
  channel: 'Paid Search' | 'Paid Social' | 'Programmatic Video' | 'App Store Ads' | 'Native';
  creativeVersion: string;
  creativeAngle: string;
  creativeFormat: 'Static' | 'Short Video' | 'Carousel' | 'Search RSA' | 'Interactive';
  market: string;
  daysActive: number;
  impressions: number;
  clicks: number;
  ctrPct: number;
  rawConversions: number;
  actualOutcomeCount: number;
  outcomeEventName: string;
  outcomeRatePct: number;
  spendUsd: number;
  cpaOutcomeUsd: number;
  roas: number;
  protectedMetricName: ProtectedMetricName;
  protectedMetricValuePct: number;
  protectedLimitPct: number;
  sampleSizeStatus: 'adequate' | 'underpowered';
  evidenceStatus: EvidenceStatus;
  fatigueScore: number;
  dataNote: string;
  pausedByOperator?: boolean;
}

export interface CreativeVersionSummary {
  campaignId: string;
  creativeVersion: string;
  creativeAngle: string;
  creativeFormat: string;
  totalAds: number;
  totalClicks: number;
  totalActualOutcomes: number;
  avgOutcomeCpaUsd: number;
  avgProtectedMetricPct: number;
  fatigueScore: number;
  verdict: 'top_performer' | 'guardrail_risk' | 'needs_refresh' | 'underpowered';
}

export interface MarketDeliverySummary {
  campaignId: string;
  market: string;
  totalSpendUsd: number;
  totalClicks: number;
  totalActualOutcomes: number;
  avgOutcomeCpaUsd: number;
  avgProtectedMetricPct: number;
  sufficientAdsCount: number;
  evidenceReadiness: 'ready' | 'partial' | 'insufficient';
}

export interface AgentToolTrace {
  step: number;
  toolName: string;
  args: Record<string, unknown>;
  recordCount: number;
  summary: string;
  durationMs: number;
}

export interface ExplainableFactor {
  factor: string;
  weightPct: number;
  direction: 'positive' | 'negative' | 'neutral';
  evidenceValue: string;
}

export interface BudgetAllocationItem {
  adId: string;
  adName: string;
  channel: string;
  creativeVersion: string;
  market: string;
  recommendedAction: 'scale' | 'maintain' | 'cap_and_monitor' | 'pause';
  allocatedBudgetUsd: number;
  budgetSharePct: number;
  expectedOutcomes: number;
  expectedCpaUsd: number;
  observedProtectedMetricPct: number;
  protectedLimitPct: number;
  evidenceCitations: string;
  rationale: string;
  decisionFactors?: ExplainableFactor[];
  counterfactualNote?: string;
}

export interface RejectedSegment {
  adId: string;
  adName: string;
  creativeVersion: string;
  market: string;
  reasonCategory: 'guardrail_violation' | 'vanity_clicks' | 'insufficient_evidence' | 'high_cpa';
  clicks: number;
  actualOutcomes: number;
  observedProtectedMetricPct: number;
  explanation: string;
}

export interface SmartTestProposal {
  testId: string;
  targetMarket: string;
  targetCreativeVersion: string;
  hypothesis: string;
  creativeChange: string;
  suggestedTestBudgetUsd: number;
  minimumSampleClicks: number;
  stopLossCondition: string;
  successCriterion: string;
}

export interface CampaignActionPlan {
  campaignId: string;
  campaignName: string;
  generatedAt: string;
  modelUsed: string;
  calibrationRulesApplied?: string[];
  clientUnderstanding: {
    totalBudgetUsd: number;
    objective: string;
    successEvent: string;
    targetOutcomeCount: number;
    deadline: string;
    protectedMetricRule: string;
    requestCountProcessed: number;
  };
  executiveSummary: string;
  totalAllocatedUsd: number;
  unallocatedReserveUsd: number;
  unallocatedReason: string;
  projectedOutcomes: number;
  projectedBlendedCpaUsd: number;
  allocations: BudgetAllocationItem[];
  rejectedSegments: RejectedSegment[];
  smartTests: SmartTestProposal[];
  timelineMilestones: Array<{
    phase: string;
    window: string;
    action: string;
  }>;
  toolTrace: AgentToolTrace[];
}

export interface EvaluationCheck {
  id: string;
  dimension:
    | 'Budget Limits'
    | 'Protected Metrics'
    | 'Evidence Accuracy'
    | 'Outcome vs Clicks Quality'
    | 'Smart Testing & Unallocated Discipline'
    | 'Deadline & Justification';
  passed: boolean;
  severity: 'critical' | 'warning';
  detail: string;
  checkedItems: number;
}

export interface EvaluationReport {
  campaignId: string;
  campaignName: string;
  evaluatedAt: string;
  overallPassed: boolean;
  passedCount: number;
  totalChecks: number;
  complianceScorePct: number;
  checks: EvaluationCheck[];
  auditorSummary: string;
}

export interface BatchEvaluationItem {
  campaignId: string;
  campaignName: string;
  totalBudgetUsd: number;
  allocatedUsd: number;
  unallocatedUsd: number;
  overallPassed: boolean;
  complianceScorePct: number;
  criticalFailures: string[];
}

// --- Addon Types ---

export interface WhatIfSimulationRequest {
  campaignId: string;
  budgetMultiplierPct: number; // e.g. 60 to 160
  protectedLimitOverridePct: number;
  adBudgetOverrides: Record<string, number>;
}

export interface OutcomePredictionPoint {
  budgetUsd: number;
  predictedOutcomesP10: number;
  predictedOutcomesP50: number;
  predictedOutcomesP90: number;
  projectedCpaUsd: number;
}

export interface WhatIfSimulationResult {
  campaignId: string;
  simulatedTotalBudgetUsd: number;
  simulatedAllocatedUsd: number;
  simulatedReserveUsd: number;
  protectedLimitUsedPct: number;
  predictedOutcomesP10: number;
  predictedOutcomesP50: number;
  predictedOutcomesP90: number;
  predictedBlendedCpaUsd: number;
  predictedRoas: number;
  predictedProtectedMetricPct: number;
  targetAchievementPct: number;
  guardrailRiskStatus: 'safe' | 'elevated' | 'breach';
  unlockedAdsCount: number;
  lockedAdsCount: number;
  curve: OutcomePredictionPoint[];
  adBreakdown: Array<{
    adId: string;
    adName: string;
    market: string;
    creativeVersion: string;
    allocatedUsd: number;
    predictedOutcomes: number;
    marginalCpaUsd: number;
    protectedMetricPct: number;
    eligible: boolean;
    eligibilityReason: string;
  }>;
}

export type ApprovalStatus =
  | 'pending_review'
  | 'approved_executed'
  | 'changes_requested'
  | 'rejected';

export interface HumanApprovalRecord {
  campaignId: string;
  campaignName: string;
  status: ApprovalStatus;
  reviewerName: string;
  reviewedAt: string;
  approvedBudgetUsd: number;
  unallocatedReserveUsd: number;
  humanModifiedAllocations: boolean;
  reviewerNotes: string;
  executionDispatches: Array<{
    adId: string;
    adName: string;
    channel: string;
    market: string;
    dispatchedBudgetUsd: number;
    executionState: 'active' | 'paused' | 'queued';
  }>;
}

export type ExperimentStatus =
  | 'queued'
  | 'running'
  | 'winner_validated'
  | 'stopped_guardrail'
  | 'inconclusive';

export interface TrackedExperiment {
  experimentId: string;
  campaignId: string;
  campaignName: string;
  testId: string;
  targetMarket: string;
  targetCreativeVersion: string;
  hypothesis: string;
  creativeChange: string;
  budgetCapUsd: number;
  spentUsd: number;
  minimumSampleClicks: number;
  observedClicks: number;
  observedOutcomes: number;
  observedProtectedMetricPct: number;
  protectedLimitPct: number;
  stopLossCondition: string;
  successCriterion: string;
  status: ExperimentStatus;
  autonomousDecisionNote: string;
  lastUpdatedAt: string;
  promotedToScale?: boolean;
}

export interface CampaignAnomaly {
  anomalyId: string;
  campaignId: string;
  campaignName: string;
  adId: string;
  adName: string;
  market: string;
  creativeVersion: string;
  category:
    | 'click_trap_divergence'
    | 'protected_metric_spike'
    | 'creative_fatigue_decay'
    | 'cpa_burn_outlier'
    | 'constraint_conflict';
  severity: 'critical' | 'warning';
  metricObserved: string;
  expectedBaseline: string;
  impactUsd: number;
  explanation: string;
  recommendedMitigation: string;
  resolved: boolean;
}

export interface FeedbackLoopEntry {
  feedbackId: string;
  campaignId: string;
  campaignName: string;
  createdAt: string;
  reviewerName: string;
  feedbackType: 'outcome_actuals' | 'human_override' | 'risk_correction';
  predictedOutcomes: number;
  actualObservedOutcomes: number;
  predictedProtectedMetricPct: number;
  actualProtectedMetricPct: number;
  learnedRule: string;
  notes: string;
}
