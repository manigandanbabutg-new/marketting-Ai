import type {
  CampaignActionPlan,
  ClientRequest,
  EvaluationReport,
  HumanApprovalRecord,
  PrimaryObjective,
  ProtectedMetricName,
} from '../types/marketing.ts';

const OBJECTIVES: Set<PrimaryObjective> = new Set([
  'Fulfilled Orders',
  'Qualified Downloads',
  'Retained Purchases',
  'Activated Trials',
  'Verified Subscriptions',
]);

const PROTECTED_METRICS: Set<ProtectedMetricName> = new Set([
  'Return Rate',
  'Refund Rate',
  '30-Day Churn',
  'Chargeback Rate',
  'Support Ticket Rate',
]);

/**
 * RFC-4180 compliant CSV row splitter supporting quoted values and escaped quotes.
 */
export function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  const cleanText = csvText.replace(/^\uFEFF/, '');
  for (let i = 0; i < cleanText.length; i++) {
    const char = cleanText[i];
    const nextChar = cleanText[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentCell += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentCell += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentCell.trim());
        currentCell = '';
      } else if (char === '\r' && nextChar === '\n') {
        currentRow.push(currentCell.trim());
        if (currentRow.some((cell) => cell.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentCell = '';
        i++;
      } else if (char === '\n' || char === '\r') {
        currentRow.push(currentCell.trim());
        if (currentRow.some((cell) => cell.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += char;
      }
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    if (currentRow.some((cell) => cell.length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
}

function normalizeHeader(header: string): string {
  return header.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function coerceObjective(raw: string): PrimaryObjective {
  const trimmed = raw.trim();
  if (OBJECTIVES.has(trimmed as PrimaryObjective)) {
    return trimmed as PrimaryObjective;
  }
  const lower = trimmed.toLowerCase();
  if (lower.includes('download')) return 'Qualified Downloads';
  if (lower.includes('retain')) return 'Retained Purchases';
  if (lower.includes('trial')) return 'Activated Trials';
  if (lower.includes('sub')) return 'Verified Subscriptions';
  return 'Fulfilled Orders';
}

function coerceProtectedMetric(raw: string): ProtectedMetricName {
  const trimmed = raw.trim();
  if (PROTECTED_METRICS.has(trimmed as ProtectedMetricName)) {
    return trimmed as ProtectedMetricName;
  }
  const lower = trimmed.toLowerCase();
  if (lower.includes('refund')) return 'Refund Rate';
  if (lower.includes('churn')) return '30-Day Churn';
  if (lower.includes('chargeback')) return 'Chargeback Rate';
  if (lower.includes('ticket') || lower.includes('complaint')) return 'Support Ticket Rate';
  return 'Return Rate';
}

export function parseMarketingRequestsCsv(csvText: string): {
  requests: ClientRequest[];
  warnings: string[];
} {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    throw new Error('CSV must include a header row and at least one client request row.');
  }

  const headers = rows[0].map(normalizeHeader);
  const colIndex = (candidates: string[]): number => {
    for (const c of candidates) {
      const idx = headers.indexOf(c);
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const idxReqId = colIndex(['requestid', 'reqid', 'id']);
  const idxCampId = colIndex(['campaignid', 'campid']);
  const idxCampName = colIndex(['campaignname', 'campaign', 'title']);
  const idxClient = colIndex(['clientname', 'client', 'account', 'brand']);
  const idxIndustry = colIndex(['industry', 'vertical', 'sector']);
  const idxTeam = colIndex(['requesterteam', 'team', 'requester', 'stakeholder']);
  const idxBudget = colIndex(['budgetusd', 'budget', 'spendlimit', 'allocatedbudget']);
  const idxObjective = colIndex(['objective', 'goal', 'campaigngoal']);
  const idxSuccessEvent = colIndex(['successevent', 'targetresult', 'kpi', 'primaryevent']);
  const idxTargetOutcomes = colIndex(['targetoutcomecount', 'targetresults', 'targetconversions', 'targetorders']);
  const idxTargetCpa = colIndex(['targetcpausd', 'targetcpa', 'maxcpa']);
  const idxDeadline = colIndex(['deadline', 'enddate', 'duedate']);
  const idxProtectedMetric = colIndex(['protectedmetric', 'secondarymetric', 'guardrailmetric']);
  const idxProtectedLimit = colIndex(['protectedlimitpct', 'protectedlimit', 'metriclimit', 'maxlimitpct']);
  const idxMarket = colIndex(['prioritymarket', 'market', 'region', 'country']);
  const idxNotes = colIndex(['notes', 'constraints', 'brief']);

  const warnings: string[] = [];
  if (idxCampId === -1 && idxCampName === -1) {
    throw new Error('CSV is missing a campaign_id or campaign_name column.');
  }

  const requests: ClientRequest[] = [];
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const get = (idx: number, fallback = '') => (idx >= 0 && idx < row.length ? row[idx] : fallback);

    const rawBudget = get(idxBudget, '10000').replace(/[^0-9.-]/g, '');
    const budgetUsd = Math.max(500, Number.parseFloat(rawBudget) || 10000);

    const rawTargetCount = get(idxTargetOutcomes, '150').replace(/[^0-9.-]/g, '');
    const targetOutcomeCount = Math.max(10, Number.parseInt(rawTargetCount, 10) || 150);

    const rawCpa = get(idxTargetCpa, String(Math.round(budgetUsd / targetOutcomeCount))).replace(/[^0-9.-]/g, '');
    const targetCpaUsd = Math.max(5, Number.parseFloat(rawCpa) || Math.round(budgetUsd / targetOutcomeCount));

    const rawLimit = get(idxProtectedLimit, '8.0').replace(/[^0-9.-]/g, '');
    const protectedLimitPct = Math.max(0.5, Number.parseFloat(rawLimit) || 8.0);

    const campaignId =
      get(idxCampId) ||
      `CMP-${String(((r - 1) % 30) + 1).padStart(3, '0')}`;
    const campaignName = get(idxCampName) || `Campaign ${campaignId}`;

    requests.push({
      requestId: get(idxReqId) || `REQ-${String(r).padStart(4, '0')}`,
      campaignId,
      campaignName,
      clientName: get(idxClient) || 'Enterprise Client',
      industry: get(idxIndustry) || 'E-Commerce',
      requesterTeam: get(idxTeam) || 'Growth Marketing',
      budgetUsd,
      objective: coerceObjective(get(idxObjective, 'Fulfilled Orders')),
      successEvent: get(idxSuccessEvent) || 'fulfilled_order',
      targetOutcomeCount,
      targetCpaUsd,
      deadline: get(idxDeadline) || '2027-01-31',
      protectedMetric: coerceProtectedMetric(get(idxProtectedMetric, 'Return Rate')),
      protectedLimitPct,
      priorityMarket: get(idxMarket) || 'US',
      notes: get(idxNotes) || 'Prioritize verified outcome efficiency over click volume.',
    });
  }

  if (requests.length === 0) {
    warnings.push('No valid request rows were parsed.');
  }

  return { requests, warnings };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function serializeMarketingRequestsCsv(requests: ClientRequest[]): string {
  const header = [
    'request_id',
    'campaign_id',
    'campaign_name',
    'client_name',
    'industry',
    'requester_team',
    'budget_usd',
    'objective',
    'success_event',
    'target_outcome_count',
    'target_cpa_usd',
    'deadline',
    'protected_metric',
    'protected_limit_pct',
    'priority_market',
    'notes',
  ].join(',');

  const lines = requests.map((req) =>
    [
      req.requestId,
      req.campaignId,
      req.campaignName,
      req.clientName,
      req.industry,
      req.requesterTeam,
      req.budgetUsd,
      req.objective,
      req.successEvent,
      req.targetOutcomeCount,
      req.targetCpaUsd,
      req.deadline,
      req.protectedMetric,
      req.protectedLimitPct,
      req.priorityMarket,
      req.notes,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return [header, ...lines].join('\n');
}

export function serializeAnalysisReportCsv(
  plans: CampaignActionPlan[],
  evaluations: Record<string, EvaluationReport>,
  approvals: Record<string, HumanApprovalRecord> = {}
): string {
  const header = [
    'campaign_id',
    'campaign_name',
    'objective',
    'success_event',
    'client_budget_usd',
    'record_type',
    'ad_or_test_id',
    'placement_name',
    'channel',
    'creative_version',
    'market',
    'decision_action',
    'allocated_budget_usd',
    'budget_share_pct',
    'expected_outcomes',
    'expected_cpa_usd',
    'observed_protected_metric_pct',
    'protected_metric_rule',
    'evaluator_verdict',
    'approval_status',
    'analysis_rationale_and_evidence',
  ].join(',');

  const rows: string[] = [header];

  for (const plan of plans) {
    const ev = evaluations[plan.campaignId];
    const ap = approvals[plan.campaignId];
    const evalLabel = ev
      ? `${ev.overallPassed ? 'PASSED' : 'FAILED'} (${ev.complianceScorePct}%)`
      : 'PENDING';
    const approvalLabel = ap ? ap.status.toUpperCase() : 'PENDING_REVIEW';
    const totalBudget = plan.clientUnderstanding.totalBudgetUsd;

    // 1. Funded Ad Allocations
    for (const alloc of plan.allocations) {
      rows.push(
        [
          plan.campaignId,
          plan.campaignName,
          plan.clientUnderstanding.objective,
          plan.clientUnderstanding.successEvent,
          totalBudget,
          'FUNDED_ALLOCATION',
          alloc.adId,
          alloc.adName,
          alloc.channel,
          alloc.creativeVersion,
          alloc.market,
          alloc.recommendedAction.toUpperCase(),
          alloc.allocatedBudgetUsd,
          alloc.budgetSharePct,
          alloc.expectedOutcomes,
          alloc.expectedCpaUsd,
          alloc.observedProtectedMetricPct,
          plan.clientUnderstanding.protectedMetricRule,
          evalLabel,
          approvalLabel,
          `${alloc.rationale} | Evidence: ${alloc.evidenceCitations}`,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }

    // 2. Unallocated Reserve
    const reserveShare =
      totalBudget > 0 ? Number(((plan.unallocatedReserveUsd / totalBudget) * 100).toFixed(1)) : 0;
    rows.push(
      [
        plan.campaignId,
        plan.campaignName,
        plan.clientUnderstanding.objective,
        plan.clientUnderstanding.successEvent,
        totalBudget,
        'UNALLOCATED_RESERVE',
        `${plan.campaignId}-RESERVE`,
        'Held Unallocated Budget',
        'Reserve',
        'N/A',
        'All',
        'HOLD_UNALLOCATED',
        plan.unallocatedReserveUsd,
        reserveShare,
        0,
        0,
        0,
        plan.clientUnderstanding.protectedMetricRule,
        evalLabel,
        approvalLabel,
        plan.unallocatedReason,
      ]
        .map(escapeCsvCell)
        .join(',')
    );

    // 3. Excluded Segments (Click Traps & Guardrail Breaches)
    for (const seg of plan.rejectedSegments) {
      rows.push(
        [
          plan.campaignId,
          plan.campaignName,
          plan.clientUnderstanding.objective,
          plan.clientUnderstanding.successEvent,
          totalBudget,
          'EXCLUDED_SEGMENT',
          seg.adId,
          seg.adName,
          'Excluded',
          seg.creativeVersion,
          seg.market,
          `REJECT_${seg.reasonCategory.toUpperCase()}`,
          0,
          0,
          seg.actualOutcomes,
          0,
          seg.observedProtectedMetricPct,
          plan.clientUnderstanding.protectedMetricRule,
          evalLabel,
          approvalLabel,
          `${seg.clicks} clicks -> ${seg.actualOutcomes} outcomes. ${seg.explanation}`,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }

    // 4. Smart Testing Proposals
    for (const test of plan.smartTests) {
      rows.push(
        [
          plan.campaignId,
          plan.campaignName,
          plan.clientUnderstanding.objective,
          plan.clientUnderstanding.successEvent,
          totalBudget,
          'SMART_TEST',
          test.testId,
          `Smart Test (${test.targetCreativeVersion})`,
          'Experiment',
          test.targetCreativeVersion,
          test.targetMarket,
          'RUN_CONTROLLED_TEST',
          test.suggestedTestBudgetUsd,
          totalBudget > 0
            ? Number(((test.suggestedTestBudgetUsd / totalBudget) * 100).toFixed(1))
            : 0,
          0,
          0,
          0,
          plan.clientUnderstanding.protectedMetricRule,
          evalLabel,
          approvalLabel,
          `Hypothesis: ${test.hypothesis} | Change: ${test.creativeChange} | Stop-Loss: ${test.stopLossCondition}`,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }

    // 5. Evaluator Summary Row
    if (ev) {
      rows.push(
        [
          plan.campaignId,
          plan.campaignName,
          plan.clientUnderstanding.objective,
          plan.clientUnderstanding.successEvent,
          totalBudget,
          'EVALUATOR_AUDIT',
          `${plan.campaignId}-AUDIT`,
          'Automated Plan Verification',
          'Governance',
          'All',
          'All',
          ev.overallPassed ? 'AUDIT_PASSED' : 'AUDIT_FAILED',
          plan.totalAllocatedUsd,
          totalBudget > 0
            ? Number(((plan.totalAllocatedUsd / totalBudget) * 100).toFixed(1))
            : 0,
          plan.projectedOutcomes,
          plan.projectedBlendedCpaUsd,
          0,
          plan.clientUnderstanding.protectedMetricRule,
          evalLabel,
          approvalLabel,
          ev.auditorSummary,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }
  }

  return rows.join('\n');
}

