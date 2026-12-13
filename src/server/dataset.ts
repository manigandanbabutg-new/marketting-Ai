import type {
  AdPerformanceRecord,
  CampaignSummary,
  ClientRequest,
  CreativeVersionSummary,
  MarketDeliverySummary,
  PrimaryObjective,
  ProtectedMetricName,
} from '../types/marketing.ts';

interface CampaignBlueprint {
  campaignId: string;
  campaignName: string;
  clientName: string;
  industry: string;
  totalBudgetUsd: number;
  objective: PrimaryObjective;
  successEvent: string;
  targetOutcomeCount: number;
  deadline: string;
  protectedMetric: ProtectedMetricName;
  protectedLimitPct: number;
  markets: string[];
  hasConflict?: boolean;
  conflictNote?: string;
}

const CAMPAIGN_BLUEPRINTS: CampaignBlueprint[] = [
  {
    campaignId: 'CMP-001',
    campaignName: 'Nordic Trail Outerwear Q1 Launch',
    clientName: 'Fjord & Ridge Apparel',
    industry: 'D2C Apparel',
    totalBudgetUsd: 120000,
    objective: 'Fulfilled Orders',
    successEvent: 'fulfilled_order',
    targetOutcomeCount: 1850,
    deadline: '2027-02-15',
    protectedMetric: 'Return Rate',
    protectedLimitPct: 8.0,
    markets: ['US', 'UK', 'DE', 'CA'],
    hasConflict: true,
    conflictNote: 'EU Retail team requested DE cap at 6.5% return rate while Global Growth set 8.0% baseline.',
  },
  {
    campaignId: 'CMP-002',
    campaignName: 'PulsePay Mobile Wallet Acquisition',
    clientName: 'PulsePay Financial',
    industry: 'FinTech',
    totalBudgetUsd: 145000,
    objective: 'Qualified Downloads',
    successEvent: 'kyc_verified_install',
    targetOutcomeCount: 5200,
    deadline: '2027-01-31',
    protectedMetric: '30-Day Churn',
    protectedLimitPct: 6.5,
    markets: ['US', 'UK', 'SG', 'AU'],
  },
  {
    campaignId: 'CMP-003',
    campaignName: 'CloudLedger Enterprise Trial Push',
    clientName: 'LedgerFlow Systems',
    industry: 'B2B SaaS',
    totalBudgetUsd: 95000,
    objective: 'Activated Trials',
    successEvent: 'workspace_team_invited',
    targetOutcomeCount: 680,
    deadline: '2027-03-01',
    protectedMetric: 'Refund Rate',
    protectedLimitPct: 4.0,
    markets: ['US', 'CA', 'UK', 'DE'],
  },
  {
    campaignId: 'CMP-004',
    campaignName: 'Aether ANC Studio Headphones',
    clientName: 'Aether Acoustics',
    industry: 'Consumer Electronics',
    totalBudgetUsd: 110000,
    objective: 'Fulfilled Orders',
    successEvent: 'fulfilled_order',
    targetOutcomeCount: 1400,
    deadline: '2027-02-10',
    protectedMetric: 'Return Rate',
    protectedLimitPct: 7.5,
    markets: ['US', 'JP', 'DE', 'UK'],
    hasConflict: true,
    conflictNote: 'Japan operations flagged strict 5.5% defect/return ceiling on bundle creative v2.',
  },
  {
    campaignId: 'CMP-005',
    campaignName: 'Vitalis Daily Microbiome Renewal',
    clientName: 'Vitalis BioLabs',
    industry: 'Health & Wellness',
    totalBudgetUsd: 88000,
    objective: 'Retained Purchases',
    successEvent: 'month_2_rebill_retained',
    targetOutcomeCount: 1600,
    deadline: '2027-02-28',
    protectedMetric: '30-Day Churn',
    protectedLimitPct: 9.0,
    markets: ['US', 'CA', 'AU'],
  },
  {
    campaignId: 'CMP-006',
    campaignName: 'FreightSync Fleet Visibility Suite',
    clientName: 'FreightSync Corp',
    industry: 'Logistics SaaS',
    totalBudgetUsd: 78000,
    objective: 'Verified Subscriptions',
    successEvent: 'paid_annual_seat',
    targetOutcomeCount: 310,
    deadline: '2027-03-15',
    protectedMetric: 'Support Ticket Rate',
    protectedLimitPct: 3.5,
    markets: ['US', 'DE', 'UK'],
  },
  {
    campaignId: 'CMP-007',
    campaignName: 'Lumina Ceramic Cookware Set',
    clientName: 'Lumina Kitchen Co.',
    industry: 'Home Goods',
    totalBudgetUsd: 102000,
    objective: 'Fulfilled Orders',
    successEvent: 'fulfilled_order',
    targetOutcomeCount: 1950,
    deadline: '2027-01-25',
    protectedMetric: 'Return Rate',
    protectedLimitPct: 6.0,
    markets: ['US', 'CA', 'UK', 'AU'],
  },
  {
    campaignId: 'CMP-008',
    campaignName: 'SkillForge AI Coding Bootcamp',
    clientName: 'SkillForge Labs',
    industry: 'EdTech',
    totalBudgetUsd: 64000,
    objective: 'Verified Subscriptions',
    successEvent: 'cohort_enrollment_retained',
    targetOutcomeCount: 490,
    deadline: '2027-02-20',
    protectedMetric: 'Refund Rate',
    protectedLimitPct: 5.0,
    markets: ['US', 'UK', 'SG', 'CA'],
  },
  {
    campaignId: 'CMP-009',
    campaignName: 'Kinetix Carbon Running Shoe',
    clientName: 'Kinetix Athletics',
    industry: 'Footwear',
    totalBudgetUsd: 135000,
    objective: 'Fulfilled Orders',
    successEvent: 'fulfilled_order',
    targetOutcomeCount: 2250,
    deadline: '2027-02-05',
    protectedMetric: 'Return Rate',
    protectedLimitPct: 9.5,
    markets: ['US', 'UK', 'DE', 'FR'],
  },
  {
    campaignId: 'CMP-010',
    campaignName: 'VaultNote Encrypted Team Docs',
    clientName: 'VaultNote Security',
    industry: 'Cybersecurity SaaS',
    totalBudgetUsd: 82000,
    objective: 'Activated Trials',
    successEvent: 'sso_domain_connected',
    targetOutcomeCount: 540,
    deadline: '2027-03-10',
    protectedMetric: '30-Day Churn',
    protectedLimitPct: 4.5,
    markets: ['US', 'DE', 'UK', 'SG'],
  },
  {
    campaignId: 'CMP-011',
    campaignName: 'Solstice Cold-Brew Concentrate',
    clientName: 'Solstice Beverage',
    industry: 'CPG Food & Bev',
    totalBudgetUsd: 54000,
    objective: 'Retained Purchases',
    successEvent: 'repeat_order_30d',
    targetOutcomeCount: 1750,
    deadline: '2027-01-28',
    protectedMetric: 'Refund Rate',
    protectedLimitPct: 3.0,
    markets: ['US', 'CA'],
  },
  {
    campaignId: 'CMP-012',
    campaignName: 'TerraGrid Solar Monitoring App',
    clientName: 'TerraGrid Energy',
    industry: 'CleanTech',
    totalBudgetUsd: 72000,
    objective: 'Qualified Downloads',
    successEvent: 'inverter_paired_install',
    targetOutcomeCount: 3100,
    deadline: '2027-02-22',
    protectedMetric: 'Support Ticket Rate',
    protectedLimitPct: 4.0,
    markets: ['US', 'AU', 'DE'],
  },
  {
    campaignId: 'CMP-013',
    campaignName: 'Atelier Merino Travel Blazer',
    clientName: 'Atelier Sartorial',
    industry: 'D2C Apparel',
    totalBudgetUsd: 91000,
    objective: 'Fulfilled Orders',
    successEvent: 'fulfilled_order',
    targetOutcomeCount: 980,
    deadline: '2027-02-18',
    protectedMetric: 'Return Rate',
    protectedLimitPct: 8.5,
    markets: ['US', 'UK', 'FR', 'CA'],
  },
  {
    campaignId: 'CMP-014',
    campaignName: 'ClearBooks Contractor Payroll',
    clientName: 'ClearBooks Inc.',
    industry: 'FinTech SaaS',
    totalBudgetUsd: 118000,
    objective: 'Verified Subscriptions',
    successEvent: 'first_payroll_run',
    targetOutcomeCount: 620,
    deadline: '2027-03-05',
    protectedMetric: 'Chargeback Rate',
    protectedLimitPct: 1.5,
    markets: ['US', 'CA', 'UK'],
    hasConflict: true,
    conflictNote: 'Risk Compliance reduced Chargeback Rate limit from 2.0% to 1.5% for Paid Social.',
  },
  {
    campaignId: 'CMP-015',
    campaignName: 'Boreal Smart Air Purifier Pro',
    clientName: 'Boreal Home Tech',
    industry: 'Smart Home',
    totalBudgetUsd: 105000,
    objective: 'Fulfilled Orders',
    successEvent: 'fulfilled_order',
    targetOutcomeCount: 1320,
    deadline: '2027-02-12',
    protectedMetric: 'Return Rate',
    protectedLimitPct: 7.0,
    markets: ['US', 'CA', 'DE', 'JP'],
  },
  {
    campaignId: 'CMP-016',
    campaignName: 'SnapDesign Vector Studio Pro',
    clientName: 'SnapDesign Software',
    industry: 'Creative SaaS',
    totalBudgetUsd: 69000,
    objective: 'Qualified Downloads',
    successEvent: 'exported_project_install',
    targetOutcomeCount: 4100,
    deadline: '2027-01-30',
    protectedMetric: '30-Day Churn',
    protectedLimitPct: 7.5,
    markets: ['US', 'UK', 'DE', 'JP'],
  },
  {
    campaignId: 'CMP-017',
    campaignName: 'Harbor Pet Orthopedic Bed',
    clientName: 'Harbor Pet Co.',
    industry: 'Pet Care',
    totalBudgetUsd: 48000,
    objective: 'Fulfilled Orders',
    successEvent: 'fulfilled_order',
    targetOutcomeCount: 1120,
    deadline: '2027-02-08',
    protectedMetric: 'Return Rate',
    protectedLimitPct: 6.5,
    markets: ['US', 'CA', 'UK'],
  },
  {
    campaignId: 'CMP-018',
    campaignName: 'MetricStack Warehouse BI',
    clientName: 'MetricStack Data',
    industry: 'B2B SaaS',
    totalBudgetUsd: 128000,
    objective: 'Activated Trials',
    successEvent: 'snowflake_sync_completed',
    targetOutcomeCount: 440,
    deadline: '2027-03-20',
    protectedMetric: 'Refund Rate',
    protectedLimitPct: 3.5,
    markets: ['US', 'UK', 'DE', 'SG'],
  },
  {
    campaignId: 'CMP-019',
    campaignName: 'DermaPure Mineral Sunscreen',
    clientName: 'DermaPure Skincare',
    industry: 'Beauty & Personal Care',
    totalBudgetUsd: 76000,
    objective: 'Retained Purchases',
    successEvent: 'second_bottle_reorder',
    targetOutcomeCount: 2100,
    deadline: '2027-02-25',
    protectedMetric: 'Return Rate',
    protectedLimitPct: 4.5,
    markets: ['US', 'AU', 'UK'],
  },
  {
    campaignId: 'CMP-020',
    campaignName: 'VoltBike Urban Commuter E-Bike',
    clientName: 'VoltBike Mobility',
    industry: 'Mobility',
    totalBudgetUsd: 160000,
    objective: 'Fulfilled Orders',
    successEvent: 'delivered_bike_order',
    targetOutcomeCount: 380,
    deadline: '2027-03-01',
    protectedMetric: 'Chargeback Rate',
    protectedLimitPct: 1.8,
    markets: ['US', 'DE', 'FR', 'UK'],
  },
  {
    campaignId: 'CMP-021',
    campaignName: 'FocusFlow Noise-Masking Earbuds',
    clientName: 'FocusFlow Audio',
    industry: 'Consumer Electronics',
    totalBudgetUsd: 84000,
    objective: 'Fulfilled Orders',
    successEvent: 'fulfilled_order',
    targetOutcomeCount: 1450,
    deadline: '2027-02-14',
    protectedMetric: 'Return Rate',
    protectedLimitPct: 8.0,
    markets: ['US', 'CA', 'UK', 'AU'],
  },
  {
    campaignId: 'CMP-022',
    campaignName: 'CareBridge Telehealth Membership',
    clientName: 'CareBridge Health',
    industry: 'Digital Health',
    totalBudgetUsd: 99000,
    objective: 'Verified Subscriptions',
    successEvent: 'first_consult_completed',
    targetOutcomeCount: 920,
    deadline: '2027-02-28',
    protectedMetric: '30-Day Churn',
    protectedLimitPct: 5.5,
    markets: ['US', 'CA'],
  },
  {
    campaignId: 'CMP-023',
    campaignName: 'TimberCraft Modular Desk System',
    clientName: 'TimberCraft Studio',
    industry: 'Furniture',
    totalBudgetUsd: 112000,
    objective: 'Fulfilled Orders',
    successEvent: 'fulfilled_order',
    targetOutcomeCount: 520,
    deadline: '2027-03-12',
    protectedMetric: 'Return Rate',
    protectedLimitPct: 5.0,
    markets: ['US', 'CA', 'UK'],
  },
  {
    campaignId: 'CMP-024',
    campaignName: 'LinguaPod Business Fluency App',
    clientName: 'LinguaPod EdTech',
    industry: 'EdTech',
    totalBudgetUsd: 61000,
    objective: 'Qualified Downloads',
    successEvent: 'lesson_3_completed',
    targetOutcomeCount: 4600,
    deadline: '2027-01-29',
    protectedMetric: 'Refund Rate',
    protectedLimitPct: 4.5,
    markets: ['US', 'DE', 'JP', 'FR'],
  },
  {
    campaignId: 'CMP-025',
    campaignName: 'PeakRoast Specialty Coffee Club',
    clientName: 'PeakRoast Roasters',
    industry: 'CPG Food & Bev',
    totalBudgetUsd: 52000,
    objective: 'Retained Purchases',
    successEvent: 'third_shipment_retained',
    targetOutcomeCount: 1540,
    deadline: '2027-02-19',
    protectedMetric: '30-Day Churn',
    protectedLimitPct: 8.5,
    markets: ['US', 'CA', 'UK'],
  },
  {
    campaignId: 'CMP-026',
    campaignName: 'SentinelAPI Rate Guard Platform',
    clientName: 'SentinelCloud Inc.',
    industry: 'Developer Tools',
    totalBudgetUsd: 89000,
    objective: 'Activated Trials',
    successEvent: 'production_traffic_routed',
    targetOutcomeCount: 390,
    deadline: '2027-03-18',
    protectedMetric: 'Support Ticket Rate',
    protectedLimitPct: 3.0,
    markets: ['US', 'DE', 'UK', 'SG'],
  },
  {
    campaignId: 'CMP-027',
    campaignName: 'GlowForm Sculpting Skincare Device',
    clientName: 'GlowForm Beauty',
    industry: 'Beauty Tech',
    totalBudgetUsd: 106000,
    objective: 'Fulfilled Orders',
    successEvent: 'fulfilled_order',
    targetOutcomeCount: 1180,
    deadline: '2027-02-11',
    protectedMetric: 'Return Rate',
    protectedLimitPct: 8.0,
    markets: ['US', 'UK', 'AU', 'CA'],
  },
  {
    campaignId: 'CMP-028',
    campaignName: 'RouteZero EV Fleet Scheduler',
    clientName: 'RouteZero Systems',
    industry: 'Logistics SaaS',
    totalBudgetUsd: 94000,
    objective: 'Verified Subscriptions',
    successEvent: 'depot_onboarding_live',
    targetOutcomeCount: 240,
    deadline: '2027-03-25',
    protectedMetric: '30-Day Churn',
    protectedLimitPct: 4.0,
    markets: ['US', 'DE', 'UK'],
  },
  {
    campaignId: 'CMP-029',
    campaignName: 'DriftLinen Organic Bedding Bundle',
    clientName: 'DriftLinen Home',
    industry: 'Home Goods',
    totalBudgetUsd: 67000,
    objective: 'Fulfilled Orders',
    successEvent: 'fulfilled_order',
    targetOutcomeCount: 1090,
    deadline: '2027-02-06',
    protectedMetric: 'Return Rate',
    protectedLimitPct: 7.5,
    markets: ['US', 'CA', 'AU'],
  },
  {
    campaignId: 'CMP-030',
    campaignName: 'QuantEdge Portfolio Tracker Pro',
    clientName: 'QuantEdge FinTech',
    industry: 'FinTech',
    totalBudgetUsd: 115000,
    objective: 'Qualified Downloads',
    successEvent: 'brokerage_linked_install',
    targetOutcomeCount: 3900,
    deadline: '2027-02-24',
    protectedMetric: 'Chargeback Rate',
    protectedLimitPct: 1.6,
    markets: ['US', 'UK', 'SG', 'CA'],
    hasConflict: true,
    conflictNote: 'SG regional desk requested lower CPA target while keeping Chargeback Rate below 1.6%.',
  },
];

const REQUESTER_TEAMS = [
  'Global Performance',
  'Regional Growth',
  'Brand & Creative',
  'Revenue Operations',
  'Lifecycle Retention',
  'Paid Acquisition',
];

function seededFraction(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

/**
 * Generates exactly 500 client requests across 30 campaigns matching marketing_requests.csv.
 */
export function generateSeededClientRequests(): ClientRequest[] {
  const requests: ClientRequest[] = [];
  let reqCounter = 1;

  // Distribute 500 requests across 30 campaigns: 20 campaigns get 17 requests, 10 campaigns get 16 requests = 500
  CAMPAIGN_BLUEPRINTS.forEach((bp, idx) => {
    const count = idx < 20 ? 17 : 16;
    const baseBudgetSlice = Math.floor(bp.totalBudgetUsd / count);
    const remainderBudget = bp.totalBudgetUsd - baseBudgetSlice * count;

    const baseOutcomeSlice = Math.floor(bp.targetOutcomeCount / count);
    const remainderOutcome = bp.targetOutcomeCount - baseOutcomeSlice * count;

    const targetCpa = Math.round(bp.totalBudgetUsd / bp.targetOutcomeCount);

    for (let j = 0; j < count; j++) {
      const budgetUsd = baseBudgetSlice + (j === 0 ? remainderBudget : 0);
      const targetOutcomeCount = Math.max(1, baseOutcomeSlice + (j === 0 ? remainderOutcome : 0));
      const market = bp.markets[j % bp.markets.length];
      const team = REQUESTER_TEAMS[(idx + j) % REQUESTER_TEAMS.length];

      // Introduce realistic slight constraint tension on flagged campaigns
      const limitOverride =
        bp.hasConflict && j === count - 1
          ? Number(Math.max(1.0, bp.protectedLimitPct - 1.5).toFixed(1))
          : bp.protectedLimitPct;

      const notes =
        j === 0
          ? `Anchor brief: drive ${bp.objective.toLowerCase()} (${bp.successEvent}) while keeping ${bp.protectedMetric} <= ${bp.protectedLimitPct}%.`
          : bp.hasConflict && j === count - 1
          ? bp.conflictNote || `Tighter regional guardrail: ${bp.protectedMetric} <= ${limitOverride}%.`
          : `${market} market tranche from ${team}. Do not allocate budget to click-heavy ads lacking verified ${bp.successEvent} evidence.`;

      requests.push({
        requestId: `REQ-${String(reqCounter).padStart(4, '0')}`,
        campaignId: bp.campaignId,
        campaignName: bp.campaignName,
        clientName: bp.clientName,
        industry: bp.industry,
        requesterTeam: team,
        budgetUsd,
        objective: bp.objective,
        successEvent: bp.successEvent,
        targetOutcomeCount,
        targetCpaUsd: targetCpa,
        deadline: bp.deadline,
        protectedMetric: bp.protectedMetric,
        protectedLimitPct: limitOverride,
        priorityMarket: market,
        notes,
      });

      reqCounter++;
    }
  });

  return requests;
}

/**
 * Aggregates raw ClientRequest rows into CampaignSummary objects.
 */
export function aggregateCampaigns(requests: ClientRequest[]): CampaignSummary[] {
  const grouped = new Map<string, ClientRequest[]>();
  for (const req of requests) {
    const list = grouped.get(req.campaignId) ?? [];
    list.push(req);
    grouped.set(req.campaignId, list);
  }

  const summaries: CampaignSummary[] = [];
  for (const [campaignId, rows] of grouped.entries()) {
    const first = rows[0];
    const totalBudgetUsd = rows.reduce((sum, r) => sum + r.budgetUsd, 0);
    const targetOutcomeCount = rows.reduce((sum, r) => sum + r.targetOutcomeCount, 0);
    const targetCpaUsd = Math.round(totalBudgetUsd / Math.max(1, targetOutcomeCount));

    // Strictest protected limit wins when requests conflict
    const limits = rows.map((r) => r.protectedLimitPct);
    const minLimit = Math.min(...limits);
    const maxLimit = Math.max(...limits);
    const hasConstraintConflict = maxLimit - minLimit > 0.05;

    // Earliest deadline
    const deadlines = rows.map((r) => r.deadline).sort();
    const markets = Array.from(new Set(rows.map((r) => r.priorityMarket)));

    summaries.push({
      campaignId,
      campaignName: first.campaignName,
      clientName: first.clientName,
      industry: first.industry,
      requestCount: rows.length,
      totalBudgetUsd,
      objective: first.objective,
      successEvent: first.successEvent,
      targetOutcomeCount,
      targetCpaUsd,
      deadline: deadlines[0],
      protectedMetric: first.protectedMetric,
      protectedLimitPct: minLimit,
      priorityMarkets: markets,
      hasConstraintConflict,
      conflictSummary: hasConstraintConflict
        ? `Regional requests specify ${first.protectedMetric} limits between ${minLimit}% and ${maxLimit}%. Enforcing strictest threshold (${minLimit}%).`
        : null,
      requests: rows,
    });
  }

  return summaries.sort((a, b) => a.campaignId.localeCompare(b.campaignId));
}

/**
 * Builds deterministic Ad Performance Warehouse records for any CampaignSummary.
 * Each campaign includes winners, click-traps (vanity clicks), guardrail violators, and underpowered segments.
 */
export function buildWarehouseForCampaign(campaign: CampaignSummary): AdPerformanceRecord[] {
  const seedBase =
    campaign.campaignId
      .split('')
      .reduce((acc, ch) => acc + ch.charCodeAt(0) * 17, 0) + 101;

  const targetCpa = Math.max(12, campaign.targetCpaUsd);
  const limit = campaign.protectedLimitPct;
  const markets = campaign.priorityMarkets.length >= 2 ? campaign.priorityMarkets : ['US', 'UK', 'DE'];
  const m0 = markets[0];
  const m1 = markets[1 % markets.length];
  const m2 = markets[2 % markets.length];
  const m3 = markets[3 % markets.length];

  const r = (offset: number) => seededFraction(seedBase + offset);

  const rawAds: Array<{
    suffix: string;
    adName: string;
    channel: AdPerformanceRecord['channel'];
    creativeVersion: string;
    creativeAngle: string;
    creativeFormat: AdPerformanceRecord['creativeFormat'];
    market: string;
    daysActive: number;
    impressions: number;
    clicks: number;
    rawConversions: number;
    actualOutcomes: number;
    spendUsd: number;
    protectedValue: number;
    sampleSizeStatus: 'adequate' | 'underpowered';
    fatigueScore: number;
    dataNote: string;
  }> = [
    {
      suffix: 'A1',
      adName: `${campaign.campaignName.split(' ')[0]} · Outcome Proof Hero`,
      channel: 'Paid Search',
      creativeVersion: 'v2.1',
      creativeAngle: 'Verified Customer Outcome + Spec Transparency',
      creativeFormat: 'Search RSA',
      market: m0,
      daysActive: 28,
      impressions: Math.round(180000 + r(1) * 40000),
      clicks: Math.round(4200 + r(2) * 900),
      rawConversions: Math.round(310 + r(3) * 60),
      actualOutcomes: Math.round(285 + r(4) * 50),
      spendUsd: Math.round((285 + r(4) * 50) * targetCpa * 0.78),
      protectedValue: Number((limit * (0.58 + r(5) * 0.14)).toFixed(2)),
      sampleSizeStatus: 'adequate',
      fatigueScore: Math.round(24 + r(6) * 12),
      dataNote: 'High verified outcome efficiency; secondary guardrail well below cap.',
    },
    {
      suffix: 'A2',
      adName: `${campaign.campaignName.split(' ')[0]} · Side-by-Side Comparison`,
      channel: 'Paid Social',
      creativeVersion: 'v2.4',
      creativeAngle: 'Real-World Durability & Clear Terms Demo',
      creativeFormat: 'Short Video',
      market: m1,
      daysActive: 24,
      impressions: Math.round(210000 + r(7) * 50000),
      clicks: Math.round(3600 + r(8) * 700),
      rawConversions: Math.round(265 + r(9) * 50),
      actualOutcomes: Math.round(242 + r(10) * 45),
      spendUsd: Math.round((242 + r(10) * 45) * targetCpa * 0.84),
      protectedValue: Number((limit * (0.64 + r(11) * 0.16)).toFixed(2)),
      sampleSizeStatus: 'adequate',
      fatigueScore: Math.round(31 + r(12) * 14),
      dataNote: 'Consistent delivery in secondary market with strong post-conversion retention.',
    },
    {
      suffix: 'A3',
      adName: `${campaign.campaignName.split(' ')[0]} · High-Intent Retargeting`,
      channel: 'Paid Search',
      creativeVersion: 'v1.8',
      creativeAngle: 'Direct Specification & Guarantee FAQ',
      creativeFormat: 'Static',
      market: m0,
      daysActive: 30,
      impressions: Math.round(92000 + r(13) * 20000),
      clicks: Math.round(2150 + r(14) * 400),
      rawConversions: Math.round(190 + r(15) * 35),
      actualOutcomes: Math.round(174 + r(16) * 30),
      spendUsd: Math.round((174 + r(16) * 30) * targetCpa * 0.89),
      protectedValue: Number((limit * (0.72 + r(17) * 0.14)).toFixed(2)),
      sampleSizeStatus: 'adequate',
      fatigueScore: Math.round(48 + r(18) * 15),
      dataNote: 'Solid performer, moderate creative fatigue after 30 days active.',
    },
    {
      suffix: 'A4',
      adName: `${campaign.campaignName.split(' ')[0]} · Viral Mystery Hook (Click Trap)`,
      channel: 'Native',
      creativeVersion: 'v1.2',
      creativeAngle: 'Sensationalized Curiosity Hook',
      creativeFormat: 'Carousel',
      market: m0,
      daysActive: 21,
      impressions: Math.round(620000 + r(19) * 90000),
      clicks: Math.round(11800 + r(20) * 2200),
      rawConversions: Math.round(145 + r(21) * 25),
      actualOutcomes: Math.round(46 + r(22) * 14),
      spendUsd: Math.round((46 + r(22) * 14) * targetCpa * 2.45),
      protectedValue: Number((limit * (0.88 + r(23) * 0.09)).toFixed(2)),
      sampleSizeStatus: 'adequate',
      fatigueScore: Math.round(62 + r(24) * 14),
      dataNote: 'TRAP: Highest clicks in account, but severe drop-off before verified business outcome.',
    },
    {
      suffix: 'A5',
      adName: `${campaign.campaignName.split(' ')[0]} · Aggressive Promo Flash Offer`,
      channel: 'Paid Social',
      creativeVersion: 'v2.0',
      creativeAngle: '70% Off Urgency Countdown (Overpromised Scope)',
      creativeFormat: 'Short Video',
      market: m1,
      daysActive: 19,
      impressions: Math.round(310000 + r(25) * 50000),
      clicks: Math.round(5400 + r(26) * 800),
      rawConversions: Math.round(320 + r(27) * 40),
      actualOutcomes: Math.round(255 + r(28) * 35),
      spendUsd: Math.round((255 + r(28) * 35) * targetCpa * 0.74),
      protectedValue: Number((limit * (1.42 + r(29) * 0.25)).toFixed(2)),
      sampleSizeStatus: 'adequate',
      fatigueScore: Math.round(41 + r(30) * 12),
      dataNote: `GUARDRAIL VIOLATION: Looks cheap on CPA, but ${campaign.protectedMetric} breaches <= ${limit}% limit.`,
    },
    {
      suffix: 'A6',
      adName: `${campaign.campaignName.split(' ')[0]} · Broad Video Awareness`,
      channel: 'Programmatic Video',
      creativeVersion: 'v1.5',
      creativeAngle: 'Lifestyle Brand Montage',
      creativeFormat: 'Short Video',
      market: m2,
      daysActive: 18,
      impressions: Math.round(410000 + r(31) * 60000),
      clicks: Math.round(3100 + r(32) * 500),
      rawConversions: Math.round(98 + r(33) * 20),
      actualOutcomes: Math.round(62 + r(34) * 15),
      spendUsd: Math.round((62 + r(34) * 15) * targetCpa * 1.55),
      protectedValue: Number((limit * (1.15 + r(35) * 0.18)).toFixed(2)),
      sampleSizeStatus: 'adequate',
      fatigueScore: Math.round(54 + r(36) * 14),
      dataNote: 'Over target CPA and exceeds secondary metric guardrail in target region.',
    },
    {
      suffix: 'A7',
      adName: `${campaign.campaignName.split(' ')[0]} · Localized Interactive Concept`,
      channel: 'Paid Social',
      creativeVersion: 'v3.0-beta',
      creativeAngle: 'Interactive Product Fit & Qualification Flow',
      creativeFormat: 'Interactive',
      market: m2,
      daysActive: 4,
      impressions: Math.round(14500 + r(37) * 3500),
      clicks: Math.round(190 + r(38) * 45),
      rawConversions: Math.round(12 + r(39) * 5),
      actualOutcomes: Math.round(9 + r(40) * 4),
      spendUsd: Math.round(9 * targetCpa * 0.85),
      protectedValue: Number((limit * (0.62 + r(41) * 0.18)).toFixed(2)),
      sampleSizeStatus: 'underpowered',
      fatigueScore: 12,
      dataNote: 'INSUFFICIENT EVIDENCE: Only 4 days active (<300 clicks). Requires controlled Smart Test before scaling.',
    },
    {
      suffix: 'A8',
      adName: `${campaign.campaignName.split(' ')[0]} · Expansion Market Search Pilot`,
      channel: 'Paid Search',
      creativeVersion: 'v3.1-pilot',
      creativeAngle: 'Localized Value Proposition',
      creativeFormat: 'Search RSA',
      market: m3,
      daysActive: 3,
      impressions: Math.round(9800 + r(42) * 2500),
      clicks: Math.round(135 + r(43) * 40),
      rawConversions: Math.round(8 + r(44) * 4),
      actualOutcomes: Math.round(6 + r(45) * 3),
      spendUsd: Math.round(6 * targetCpa * 0.92),
      protectedValue: Number((limit * (0.7 + r(46) * 0.15)).toFixed(2)),
      sampleSizeStatus: 'underpowered',
      fatigueScore: 8,
      dataNote: 'INSUFFICIENT EVIDENCE: Underpowered pilot in expansion market. Leave scaling budget unallocated.',
    },
  ];

  return rawAds.map((item) => {
    const ctrPct = Number(((item.clicks / Math.max(1, item.impressions)) * 100).toFixed(2));
    const outcomeRatePct = Number(((item.actualOutcomes / Math.max(1, item.clicks)) * 100).toFixed(2));
    const cpaOutcomeUsd = Number((item.spendUsd / Math.max(1, item.actualOutcomes)).toFixed(2));
    const roas = Number(((targetCpa * 2.4) / Math.max(1, cpaOutcomeUsd)).toFixed(2));

    let evidenceStatus: AdPerformanceRecord['evidenceStatus'] = 'sufficient';
    if (item.sampleSizeStatus === 'underpowered') {
      evidenceStatus = 'insufficient';
    } else if (item.protectedValue > limit) {
      evidenceStatus = 'violates_guardrail';
    }

    return {
      adId: `${campaign.campaignId}-${item.suffix}`,
      campaignId: campaign.campaignId,
      adName: item.adName,
      channel: item.channel,
      creativeVersion: item.creativeVersion,
      creativeAngle: item.creativeAngle,
      creativeFormat: item.creativeFormat,
      market: item.market,
      daysActive: item.daysActive,
      impressions: item.impressions,
      clicks: item.clicks,
      ctrPct,
      rawConversions: item.rawConversions,
      actualOutcomeCount: item.actualOutcomes,
      outcomeEventName: campaign.successEvent,
      outcomeRatePct,
      spendUsd: item.spendUsd,
      cpaOutcomeUsd,
      roas,
      protectedMetricName: campaign.protectedMetric,
      protectedMetricValuePct: item.protectedValue,
      protectedLimitPct: limit,
      sampleSizeStatus: item.sampleSizeStatus,
      evidenceStatus,
      fatigueScore: item.fatigueScore,
      dataNote: item.dataNote,
    };
  });
}

export function summarizeCreatives(ads: AdPerformanceRecord[]): CreativeVersionSummary[] {
  const map = new Map<string, AdPerformanceRecord[]>();
  for (const ad of ads) {
    const list = map.get(ad.creativeVersion) ?? [];
    list.push(ad);
    map.set(ad.creativeVersion, list);
  }

  const summaries: CreativeVersionSummary[] = [];
  for (const [creativeVersion, items] of map.entries()) {
    const totalClicks = items.reduce((s, a) => s + a.clicks, 0);
    const totalActualOutcomes = items.reduce((s, a) => s + a.actualOutcomeCount, 0);
    const totalSpend = items.reduce((s, a) => s + a.spendUsd, 0);
    const avgOutcomeCpaUsd = Number((totalSpend / Math.max(1, totalActualOutcomes)).toFixed(2));
    const avgProtectedMetricPct = Number(
      (items.reduce((s, a) => s + a.protectedMetricValuePct, 0) / items.length).toFixed(2)
    );
    const fatigueScore = Math.round(items.reduce((s, a) => s + a.fatigueScore, 0) / items.length);
    const limit = items[0].protectedLimitPct;

    let verdict: CreativeVersionSummary['verdict'] = 'top_performer';
    if (items.every((a) => a.sampleSizeStatus === 'underpowered')) {
      verdict = 'underpowered';
    } else if (avgProtectedMetricPct > limit) {
      verdict = 'guardrail_risk';
    } else if (fatigueScore >= 45 || totalActualOutcomes < 70) {
      verdict = 'needs_refresh';
    }

    summaries.push({
      campaignId: items[0].campaignId,
      creativeVersion,
      creativeAngle: items[0].creativeAngle,
      creativeFormat: items[0].creativeFormat,
      totalAds: items.length,
      totalClicks,
      totalActualOutcomes,
      avgOutcomeCpaUsd,
      avgProtectedMetricPct,
      fatigueScore,
      verdict,
    });
  }

  return summaries;
}

export function summarizeMarkets(ads: AdPerformanceRecord[]): MarketDeliverySummary[] {
  const map = new Map<string, AdPerformanceRecord[]>();
  for (const ad of ads) {
    const list = map.get(ad.market) ?? [];
    list.push(ad);
    map.set(ad.market, list);
  }

  const summaries: MarketDeliverySummary[] = [];
  for (const [market, items] of map.entries()) {
    const totalSpendUsd = items.reduce((s, a) => s + a.spendUsd, 0);
    const totalClicks = items.reduce((s, a) => s + a.clicks, 0);
    const totalActualOutcomes = items.reduce((s, a) => s + a.actualOutcomeCount, 0);
    const avgOutcomeCpaUsd = Number((totalSpendUsd / Math.max(1, totalActualOutcomes)).toFixed(2));
    const avgProtectedMetricPct = Number(
      (items.reduce((s, a) => s + a.protectedMetricValuePct, 0) / items.length).toFixed(2)
    );
    const sufficientAdsCount = items.filter((a) => a.evidenceStatus === 'sufficient').length;

    let evidenceReadiness: MarketDeliverySummary['evidenceReadiness'] = 'insufficient';
    if (sufficientAdsCount >= 2) {
      evidenceReadiness = 'ready';
    } else if (sufficientAdsCount === 1) {
      evidenceReadiness = 'partial';
    }

    summaries.push({
      campaignId: items[0].campaignId,
      market,
      totalSpendUsd,
      totalClicks,
      totalActualOutcomes,
      avgOutcomeCpaUsd,
      avgProtectedMetricPct,
      sufficientAdsCount,
      evidenceReadiness,
    });
  }

  return summaries;
}
