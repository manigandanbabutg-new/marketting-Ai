import {
  GoogleGenAI,
  Type,
  type Content,
  type FunctionDeclaration,
  type Part,
} from '@google/genai';
import type {
  AdPerformanceRecord,
  AgentToolTrace,
  CampaignActionPlan,
  CampaignSummary,
  CreativeVersionSummary,
  FeedbackLoopEntry,
  MarketDeliverySummary,
} from '../types/marketing.ts';

function createAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is missing. Configure your Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const RETRIEVAL_TOOLS: FunctionDeclaration[] = [
  {
    name: 'get_campaign_constraints',
    description:
      'Retrieve aggregated client requests, total budget, objective, success event, target outcomes, deadline, and protected metric limits for a campaign.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        campaignId: {
          type: Type.STRING,
          description: 'Campaign ID such as CMP-001',
        },
      },
      required: ['campaignId'],
    },
  },
  {
    name: 'retrieve_ad_performance',
    description:
      'Retrieve ad-level performance records including impressions, clicks, raw conversions, actual business outcomes, spend, CPA, secondary protected metric rates, and evidence sufficiency.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        campaignId: {
          type: Type.STRING,
          description: 'Campaign ID such as CMP-001',
        },
      },
      required: ['campaignId'],
    },
  },
  {
    name: 'retrieve_creative_versions',
    description:
      'Retrieve creative-version performance summaries (angles, formats, fatigue scores, outcome CPAs, and guardrail risk verdicts).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        campaignId: {
          type: Type.STRING,
          description: 'Campaign ID such as CMP-001',
        },
      },
      required: ['campaignId'],
    },
  },
  {
    name: 'retrieve_market_delivery',
    description:
      'Retrieve market-level delivery totals, outcome CPAs, protected metric averages, and evidence readiness across target countries.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        campaignId: {
          type: Type.STRING,
          description: 'Campaign ID such as CMP-001',
        },
      },
      required: ['campaignId'],
    },
  },
];

const ACTION_PLAN_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    executiveSummary: {
      type: Type.STRING,
      description: 'Concise 2-3 sentence executive summary of the allocation plan.',
    },
    totalAllocatedUsd: {
      type: Type.NUMBER,
      description: 'Total USD allocated across funded ads. Must be <= totalBudgetUsd.',
    },
    unallocatedReserveUsd: {
      type: Type.NUMBER,
      description:
        'Remaining USD intentionally left unallocated due to insufficient evidence or guardrail caps. Must satisfy totalAllocatedUsd + unallocatedReserveUsd = totalBudgetUsd.',
    },
    unallocatedReason: {
      type: Type.STRING,
      description:
        'Clear explanation of why unsupported or underpowered budget was left unallocated.',
    },
    projectedOutcomes: {
      type: Type.NUMBER,
      description: 'Expected total verified business outcomes from allocated budget.',
    },
    projectedBlendedCpaUsd: {
      type: Type.NUMBER,
      description: 'Projected blended CPA across funded allocations in USD.',
    },
    allocations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          adId: { type: Type.STRING },
          adName: { type: Type.STRING },
          channel: { type: Type.STRING },
          creativeVersion: { type: Type.STRING },
          market: { type: Type.STRING },
          recommendedAction: {
            type: Type.STRING,
            description: 'One of: scale, maintain, cap_and_monitor, pause',
          },
          allocatedBudgetUsd: { type: Type.NUMBER },
          budgetSharePct: { type: Type.NUMBER },
          expectedOutcomes: { type: Type.NUMBER },
          expectedCpaUsd: { type: Type.NUMBER },
          observedProtectedMetricPct: { type: Type.NUMBER },
          protectedLimitPct: { type: Type.NUMBER },
          evidenceCitations: { type: Type.STRING },
          rationale: { type: Type.STRING },
          counterfactualNote: {
            type: Type.STRING,
            description:
              'Specific threshold change that would reverse or cap this allocation decision.',
          },
          decisionFactors: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                factor: { type: Type.STRING },
                weightPct: { type: Type.NUMBER },
                direction: {
                  type: Type.STRING,
                  description: 'One of: positive, negative, neutral',
                },
                evidenceValue: { type: Type.STRING },
              },
              required: ['factor', 'weightPct', 'direction', 'evidenceValue'],
            },
          },
        },
        required: [
          'adId',
          'adName',
          'channel',
          'creativeVersion',
          'market',
          'recommendedAction',
          'allocatedBudgetUsd',
          'budgetSharePct',
          'expectedOutcomes',
          'expectedCpaUsd',
          'observedProtectedMetricPct',
          'protectedLimitPct',
          'evidenceCitations',
          'rationale',
          'counterfactualNote',
          'decisionFactors',
        ],
      },
    },
    rejectedSegments: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          adId: { type: Type.STRING },
          adName: { type: Type.STRING },
          creativeVersion: { type: Type.STRING },
          market: { type: Type.STRING },
          reasonCategory: {
            type: Type.STRING,
            description:
              'One of: guardrail_violation, vanity_clicks, insufficient_evidence, high_cpa',
          },
          clicks: { type: Type.NUMBER },
          actualOutcomes: { type: Type.NUMBER },
          observedProtectedMetricPct: { type: Type.NUMBER },
          explanation: { type: Type.STRING },
        },
        required: [
          'adId',
          'adName',
          'creativeVersion',
          'market',
          'reasonCategory',
          'clicks',
          'actualOutcomes',
          'observedProtectedMetricPct',
          'explanation',
        ],
      },
    },
    smartTests: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          testId: { type: Type.STRING },
          targetMarket: { type: Type.STRING },
          targetCreativeVersion: { type: Type.STRING },
          hypothesis: { type: Type.STRING },
          creativeChange: { type: Type.STRING },
          suggestedTestBudgetUsd: { type: Type.NUMBER },
          minimumSampleClicks: { type: Type.NUMBER },
          stopLossCondition: { type: Type.STRING },
          successCriterion: { type: Type.STRING },
        },
        required: [
          'testId',
          'targetMarket',
          'targetCreativeVersion',
          'hypothesis',
          'creativeChange',
          'suggestedTestBudgetUsd',
          'minimumSampleClicks',
          'stopLossCondition',
          'successCriterion',
        ],
      },
    },
    timelineMilestones: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          phase: { type: Type.STRING },
          window: { type: Type.STRING },
          action: { type: Type.STRING },
        },
        required: ['phase', 'window', 'action'],
      },
    },
  },
  required: [
    'executiveSummary',
    'totalAllocatedUsd',
    'unallocatedReserveUsd',
    'unallocatedReason',
    'projectedOutcomes',
    'projectedBlendedCpaUsd',
    'allocations',
    'rejectedSegments',
    'smartTests',
    'timelineMilestones',
  ],
};

export interface WarehouseLookup {
  getCampaign: (campaignId: string) => CampaignSummary | undefined;
  getAds: (campaignId: string) => AdPerformanceRecord[];
  getCreatives: (campaignId: string) => CreativeVersionSummary[];
  getMarkets: (campaignId: string) => MarketDeliverySummary[];
}

export async function runBudgetAllocationAgent(
  campaignId: string,
  warehouse: WarehouseLookup,
  calibrationHistory: FeedbackLoopEntry[] = []
): Promise<CampaignActionPlan> {
  const campaign = warehouse.getCampaign(campaignId);
  if (!campaign) {
    throw new Error(`Campaign ${campaignId} was not found.`);
  }

  const ai = createAiClient();
  const toolTrace: AgentToolTrace[] = [];
  let stepCounter = 1;

  const executeTool = (name: string, args: Record<string, unknown>) => {
    const start = Date.now();
    const targetId = String(args.campaignId || campaignId);

    if (name === 'get_campaign_constraints') {
      const c = warehouse.getCampaign(targetId);
      const payload = c
        ? {
            campaignId: c.campaignId,
            campaignName: c.campaignName,
            clientName: c.clientName,
            requestCount: c.requestCount,
            totalBudgetUsd: c.totalBudgetUsd,
            objective: c.objective,
            successEvent: c.successEvent,
            targetOutcomeCount: c.targetOutcomeCount,
            targetCpaUsd: c.targetCpaUsd,
            deadline: c.deadline,
            protectedMetric: c.protectedMetric,
            protectedLimitPct: c.protectedLimitPct,
            priorityMarkets: c.priorityMarkets,
            hasConstraintConflict: c.hasConstraintConflict,
            conflictSummary: c.conflictSummary,
          }
        : { error: 'Not found' };
      toolTrace.push({
        step: stepCounter++,
        toolName: name,
        args,
        recordCount: c ? c.requestCount : 0,
        summary: c
          ? `Aggregated ${c.requestCount} requests: $${c.totalBudgetUsd.toLocaleString()} budget, ${c.protectedMetric} <= ${c.protectedLimitPct}%`
          : 'Campaign not found',
        durationMs: Math.max(4, Date.now() - start),
      });
      return payload;
    }

    if (name === 'retrieve_ad_performance') {
      const ads = warehouse.getAds(targetId);
      toolTrace.push({
        step: stepCounter++,
        toolName: name,
        args,
        recordCount: ads.length,
        summary: `Retrieved ${ads.length} ad-level records (${ads.filter((a) => a.evidenceStatus === 'sufficient' && !a.pausedByOperator).length} sufficient, ${ads.filter((a) => a.evidenceStatus === 'violates_guardrail').length} guardrail violations, ${ads.filter((a) => a.evidenceStatus === 'insufficient').length} underpowered)`,
        durationMs: Math.max(5, Date.now() - start),
      });
      return ads;
    }

    if (name === 'retrieve_creative_versions') {
      const creatives = warehouse.getCreatives(targetId);
      toolTrace.push({
        step: stepCounter++,
        toolName: name,
        args,
        recordCount: creatives.length,
        summary: `Retrieved ${creatives.length} creative version summaries`,
        durationMs: Math.max(4, Date.now() - start),
      });
      return creatives;
    }

    if (name === 'retrieve_market_delivery') {
      const markets = warehouse.getMarkets(targetId);
      toolTrace.push({
        step: stepCounter++,
        toolName: name,
        args,
        recordCount: markets.length,
        summary: `Retrieved ${markets.length} market delivery summaries`,
        durationMs: Math.max(4, Date.now() - start),
      });
      return markets;
    }

    return { error: `Unknown tool ${name}` };
  };

  const learnedRules = calibrationHistory
    .slice(-5)
    .map((f) => `- ${f.learnedRule} (from ${f.campaignId}: ${f.notes})`)
    .filter(Boolean);

  const retrievalSystemPrompt = `You are an enterprise Explainable AI Marketing Budget Allocation Agent.
Your task is to investigate campaign "${campaign.campaignId}" (${campaign.campaignName}).
First, call ALL four retrieval tools (get_campaign_constraints, retrieve_ad_performance, retrieve_creative_versions, retrieve_market_delivery) for campaignId "${campaign.campaignId}" to gather complete evidence.
Once you have received all tool results, write a concise analytical memo comparing actual business outcomes (${campaign.successEvent}) against clicks, identifying any protected metric guardrail violations (${campaign.protectedMetric} > ${campaign.protectedLimitPct}%), noting any paused/quarantined ads, and flagging underpowered segments where budget must remain unallocated.`;

  const contents: Content[] = [
    {
      role: 'user',
      parts: [
        {
          text: `Investigate campaign ${campaign.campaignId} and retrieve all constraints, ad-level performance, creative versions, and market delivery evidence before recommending allocations.`,
        },
      ],
    },
  ];

  let investigativeMemo = '';
  for (let turn = 0; turn < 5; turn++) {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents,
      config: {
        systemInstruction: retrievalSystemPrompt,
        tools: [{ functionDeclarations: RETRIEVAL_TOOLS }],
      },
    });

    const modelContent = response.candidates?.[0]?.content;
    if (modelContent) {
      contents.push(modelContent);
    }

    const calls = response.functionCalls;
    if (!calls || calls.length === 0) {
      investigativeMemo = response.text ?? '';
      break;
    }

    const functionResponseParts: Part[] = calls.map((call) => {
      const result = executeTool(call.name ?? '', (call.args ?? {}) as Record<string, unknown>);
      return {
        functionResponse: {
          id: call.id,
          name: call.name ?? '',
          response: { result },
        },
      };
    });

    contents.push({
      role: 'user',
      parts: functionResponseParts,
    });
  }

  const calledTools = new Set(toolTrace.map((t) => t.toolName));
  if (!calledTools.has('get_campaign_constraints')) {
    executeTool('get_campaign_constraints', { campaignId });
  }
  if (!calledTools.has('retrieve_ad_performance')) {
    executeTool('retrieve_ad_performance', { campaignId });
  }
  if (!calledTools.has('retrieve_creative_versions')) {
    executeTool('retrieve_creative_versions', { campaignId });
  }
  if (!calledTools.has('retrieve_market_delivery')) {
    executeTool('retrieve_market_delivery', { campaignId });
  }

  const ads = warehouse.getAds(campaignId);
  const creatives = warehouse.getCreatives(campaignId);
  const markets = warehouse.getMarkets(campaignId);

  const decisionPrompt = `Produce the final JSON Explainable Marketing Budget Allocation Plan for campaign ${campaign.campaignId}.

CLIENT CONSTRAINTS (aggregated from ${campaign.requestCount} requests):
- Total Budget: $${campaign.totalBudgetUsd}
- Objective: ${campaign.objective} (Success Event: ${campaign.successEvent})
- Target Outcome Count: ${campaign.targetOutcomeCount} (Target CPA: $${campaign.targetCpaUsd})
- Deadline: ${campaign.deadline}
- Protected Metric Rule: ${campaign.protectedMetric} MUST BE <= ${campaign.protectedLimitPct}%
${campaign.conflictSummary ? `- Constraint Note: ${campaign.conflictSummary}` : ''}

${learnedRules.length > 0 ? `CALIBRATION FEEDBACK RULES FROM PRIOR HUMAN REVIEWS & OUTCOMES:\n${learnedRules.join('\n')}\n` : ''}
AD PERFORMANCE EVIDENCE:
${JSON.stringify(ads, null, 2)}

CREATIVE VERSION SUMMARIES:
${JSON.stringify(creatives, null, 2)}

MARKET DELIVERY SUMMARIES:
${JSON.stringify(markets, null, 2)}

INVESTIGATIVE MEMO:
${investigativeMemo}

STRICT DECISION & EXPLAINABILITY RULES:
1. NEVER fund (allocate > $0 to) any ad where pausedByOperator === true, evidenceStatus === "violates_guardrail", or protectedMetricValuePct > ${campaign.protectedLimitPct}%. Put those in rejectedSegments with reasonCategory "guardrail_violation".
2. NEVER fund click-trap / vanity-click ads (high clicks, terrible actualOutcomeCount and high cpaOutcomeUsd). Put those in rejectedSegments with reasonCategory "vanity_clicks".
3. NEVER assign scaling budget to underpowered / insufficient-evidence ads (evidenceStatus === "insufficient"). Put those in rejectedSegments with reasonCategory "insufficient_evidence", leave the unsupported portion of the client budget in unallocatedReserveUsd (typically 10% to 25% of totalBudgetUsd when expansion segments lack statistical power), and create structured Smart Test proposals in smartTests for them.
4. Allocate ONLY to proven, compliant ads (evidenceStatus === "sufficient", !pausedByOperator, and protectedMetricValuePct <= ${campaign.protectedLimitPct}%).
5. For EVERY funded allocation, include 4 decisionFactors (Outcome Efficiency, Guardrail Safety Margin, Sample Confidence, Creative Freshness) with weights summing near 100 and a clear counterfactualNote explaining what threshold change would flip the decision.
6. MATH CONSERVATION: totalAllocatedUsd MUST equal the exact sum of allocations[].allocatedBudgetUsd. And totalAllocatedUsd + unallocatedReserveUsd MUST equal ${campaign.totalBudgetUsd} exactly!
7. Cite exact adId, actualOutcomeCount, cpaOutcomeUsd, and protectedMetricValuePct from AD PERFORMANCE EVIDENCE. Do not invent any adId or metric value.`;

  const decisionResponse = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: decisionPrompt,
    config: {
      systemInstruction:
        'You are an Explainable AI marketing capital allocator. Output valid JSON strictly adhering to the provided schema, feature attribution factors, and arithmetic rules.',
      responseMimeType: 'application/json',
      responseSchema: ACTION_PLAN_SCHEMA,
    },
  });

  const rawJson = (decisionResponse.text ?? '{}').trim();
  const parsed = JSON.parse(rawJson) as Omit<
    CampaignActionPlan,
    | 'campaignId'
    | 'campaignName'
    | 'generatedAt'
    | 'modelUsed'
    | 'calibrationRulesApplied'
    | 'clientUnderstanding'
    | 'toolTrace'
  >;

  return {
    campaignId: campaign.campaignId,
    campaignName: campaign.campaignName,
    generatedAt: new Date().toISOString(),
    modelUsed: 'Gemini 4 Hydrogen',
    calibrationRulesApplied: calibrationHistory.slice(-5).map((f) => f.learnedRule),
    clientUnderstanding: {
      totalBudgetUsd: campaign.totalBudgetUsd,
      objective: campaign.objective,
      successEvent: campaign.successEvent,
      targetOutcomeCount: campaign.targetOutcomeCount,
      deadline: campaign.deadline,
      protectedMetricRule: `${campaign.protectedMetric} <= ${campaign.protectedLimitPct}%`,
      requestCountProcessed: campaign.requestCount,
    },
    ...parsed,
    toolTrace,
  };
}
