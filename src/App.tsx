import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Bot,
  LayoutGrid,
  Menu,
  Play,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { AgentWorkspaceView } from './components/AgentWorkspaceView.tsx';
import { ApprovalFeedbackView } from './components/ApprovalFeedbackView.tsx';
import { EvaluatorView } from './components/EvaluatorView.tsx';
import { ExperimentsAnomaliesView } from './components/ExperimentsAnomaliesView.tsx';
import { IntroPage } from './components/IntroPage.tsx';
import { PortfolioView } from './components/PortfolioView.tsx';
import { SimulatorPredictorView } from './components/SimulatorPredictorView.tsx';
import type {
  CampaignActionPlan,
  CampaignAnomaly,
  CampaignSummary,
  EvaluationReport,
  FeedbackLoopEntry,
  HumanApprovalRecord,
  TrackedExperiment,
} from './types/marketing.ts';

type WorkspaceTab =
  | 'portfolio'
  | 'agent'
  | 'simulator'
  | 'approval'
  | 'experiments'
  | 'evaluator';

const NAV_ITEMS: Array<{
  id: WorkspaceTab;
  label: string;
  icon: typeof LayoutGrid;
}> = [
  { id: 'portfolio', label: 'Campaigns', icon: LayoutGrid },
  { id: 'agent', label: 'AI Decision', icon: Bot },
  { id: 'simulator', label: 'What-If Simulator', icon: SlidersHorizontal },
  { id: 'approval', label: 'Approve & Feedback', icon: UserCheck },
  { id: 'experiments', label: 'Tests & Alerts', icon: Activity },
  { id: 'evaluator', label: 'Evaluator', icon: ShieldCheck },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('portfolio');
  const [showIntro, setShowIntro] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [requestCount, setRequestCount] = useState(0);
  const [totalBudgetUsd, setTotalBudgetUsd] = useState(0);
  const [unresolvedAnomaliesCount, setUnresolvedAnomaliesCount] = useState(0);
  const [campaigns, setCampaigns] = useState<Omit<CampaignSummary, 'requests'>[]>([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>('CMP-001');

  const [plans, setPlans] = useState<Record<string, CampaignActionPlan>>({});
  const [evaluations, setEvaluations] = useState<Record<string, EvaluationReport>>({});
  const [approvals, setApprovals] = useState<Record<string, HumanApprovalRecord>>({});
  const [experiments, setExperiments] = useState<TrackedExperiment[]>([]);
  const [anomalies, setAnomalies] = useState<CampaignAnomaly[]>([]);
  const [feedbackHistory, setFeedbackHistory] = useState<FeedbackLoopEntry[]>([]);

  const [runningAgent, setRunningAgent] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);

  const fetchWorkspace = useCallback(async () => {
    try {
      setWorkspaceError(null);
      const resp = await fetch('/api/workspace');
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to load workspace');
      }
      setRequestCount(data.requestCount ?? 0);
      setTotalBudgetUsd(data.totalBudgetUsd ?? 0);
      setUnresolvedAnomaliesCount(data.unresolvedAnomaliesCount ?? 0);
      const list = (data.campaigns ?? []) as Omit<CampaignSummary, 'requests'>[];
      setCampaigns(list);
      setPlans(data.plans ?? {});
      setEvaluations(data.evaluations ?? {});
      setApprovals(data.approvals ?? {});
      setExperiments(data.experiments ?? []);
      setAnomalies(data.anomalies ?? []);
      setFeedbackHistory(data.feedbackHistory ?? []);

      if (list.length > 0 && !list.some((c) => c.campaignId === selectedCampaignId)) {
        setSelectedCampaignId(list[0].campaignId);
      }
      if (list.length === 0) {
        setShowIntro(true);
      }
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Unable to reach server.');
    } finally {
      setLoading(false);
    }
  }, [selectedCampaignId]);

  useEffect(() => {
    fetchWorkspace();
  }, [fetchWorkspace]);

  const handleRunAgent = async (campaignId: string) => {
    if (!campaignId) return;
    setSelectedCampaignId(campaignId);
    setActiveTab('agent');
    setRunningAgent(true);
    setAgentError(null);
    try {
      const resp = await fetch('/api/agent/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ campaignId }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Agent execution failed.');
      }
      if (data.plan) {
        setPlans((prev) => ({ ...prev, [campaignId]: data.plan }));
      }
      if (data.evaluation) {
        setEvaluations((prev) => ({ ...prev, [campaignId]: data.evaluation }));
      }
      if (data.approval) {
        setApprovals((prev) => ({ ...prev, [campaignId]: data.approval }));
      }
      if (data.experiments) {
        setExperiments(data.experiments);
      }
    } catch (err) {
      setAgentError(err instanceof Error ? err.message : 'Agent execution failed.');
    } finally {
      setRunningAgent(false);
    }
  };

  const handleOpenAgent = (campaignId: string) => {
    setSelectedCampaignId(campaignId);
    setAgentError(null);
    setActiveTab('agent');
    if (!plans[campaignId]) {
      handleRunAgent(campaignId);
    }
  };

  const handleDatasetAttached = async () => {
    await fetchWorkspace();
    setActiveTab('portfolio');
    setShowIntro(false);
  };

  const handleClearAllData = async () => {
    try {
      await fetch('/api/workspace/clear', { method: 'POST' });
      setActiveTab('portfolio');
      setAgentError(null);
      setShowIntro(true);
      await fetchWorkspace();
    } catch {
      setWorkspaceError('Failed to clear workspace data.');
    }
  };

  const currentTabLabel = NAV_ITEMS.find((n) => n.id === activeTab)?.label ?? 'Campaigns';

  if (!loading && (campaigns.length === 0 || showIntro) && !workspaceError) {
    return (
      <IntroPage
        hasLoadedData={campaigns.length > 0}
        loadedCampaignCount={campaigns.length}
        loadedRequestCount={requestCount}
        onContinueToWorkspace={() => setShowIntro(false)}
        onDatasetAttached={handleDatasetAttached}
      />
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 bg-white border-r border-slate-200 shrink-0">
        <div className="h-14 px-6 border-b border-slate-200 flex items-center">
          <button
            type="button"
            onClick={() => setActiveTab('portfolio')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Allocore
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-blue-50 text-blue-700 font-medium'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="px-5 py-4 border-t border-slate-200 text-xs text-slate-500 space-y-2.5">
          <div className="space-y-1">
            <div className="font-medium text-slate-700">Portfolio Scope</div>
            <div className="tabular-nums">
              {campaigns.length} Campaigns · {requestCount.toLocaleString()} Requests
            </div>
            <div className="tabular-nums">
              {feedbackHistory.length} Feedback Rules · {unresolvedAnomaliesCount} Anomalies
            </div>
          </div>
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setShowIntro(true)}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Intro</span>
            </button>
            <button
              type="button"
              onClick={handleClearAllData}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-red-700 hover:bg-slate-50 rounded-md transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear All Data</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/30"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-white border-r border-slate-200 flex flex-col z-50">
            <div className="h-14 px-5 border-b border-slate-200 flex items-center justify-between">
              <span className="font-display text-lg font-bold text-slate-900">Allocore</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-blue-50 text-blue-700 font-medium'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  setShowIntro(true);
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Intro</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  handleClearAllData();
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded-md"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All Data</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar (Strict 3-Zone Contract) */}
        <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-6 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (activeTab !== 'portfolio') {
                  setActiveTab('portfolio');
                } else {
                  setShowIntro(true);
                }
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{activeTab !== 'portfolio' ? 'Campaigns' : 'Intro'}</span>
            </button>
            <span className="text-slate-300" aria-hidden="true">|</span>
            <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-500 truncate">
              <span className="font-medium text-slate-900 truncate">{currentTabLabel}</span>
              {activeTab !== 'portfolio' && activeTab !== 'experiments' && selectedCampaignId && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-slate-600">{selectedCampaignId}</span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={runningAgent || campaigns.length === 0}
            onClick={() => handleRunAgent(selectedCampaignId)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{runningAgent ? 'Running...' : 'Run Agent'}</span>
          </button>
        </header>

        {/* Viewport Canvas */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {workspaceError && (
            <div className="mb-6 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-900">
              {workspaceError}
            </div>
          )}

          {loading ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-24 bg-white border border-slate-200 rounded-lg animate-pulse" />
                ))}
              </div>
              <div className="h-72 bg-white border border-slate-200 rounded-lg animate-pulse" />
            </div>
          ) : activeTab === 'portfolio' ? (
            <PortfolioView
              campaigns={campaigns}
              totalRequests={requestCount}
              totalBudgetUsd={totalBudgetUsd}
              unresolvedAnomaliesCount={unresolvedAnomaliesCount}
              plans={plans}
              evaluations={evaluations}
              approvals={approvals}
              selectedCampaignId={selectedCampaignId}
              onSelectCampaign={setSelectedCampaignId}
              onOpenAgent={handleOpenAgent}
              onOpenSimulator={(id) => {
                setSelectedCampaignId(id);
                setActiveTab('simulator');
              }}
              onDatasetUpdated={fetchWorkspace}
            />
          ) : activeTab === 'agent' ? (
            <AgentWorkspaceView
              campaigns={campaigns}
              selectedCampaignId={selectedCampaignId}
              onSelectCampaign={(id) => {
                setSelectedCampaignId(id);
                setAgentError(null);
              }}
              plan={plans[selectedCampaignId] ?? null}
              evaluation={evaluations[selectedCampaignId] ?? null}
              running={runningAgent}
              error={agentError}
              onRunAgent={handleRunAgent}
              onOpenSimulator={() => setActiveTab('simulator')}
              onOpenApproval={() => setActiveTab('approval')}
            />
          ) : activeTab === 'simulator' ? (
            <SimulatorPredictorView
              campaigns={campaigns}
              selectedCampaignId={selectedCampaignId}
              onSelectCampaign={setSelectedCampaignId}
              onSimulationApplied={(cid, newPlan, newEval, newApproval) => {
                setPlans((prev) => ({ ...prev, [cid]: newPlan }));
                setEvaluations((prev) => ({ ...prev, [cid]: newEval }));
                if (newApproval) {
                  setApprovals((prev) => ({ ...prev, [cid]: newApproval }));
                }
              }}
            />
          ) : activeTab === 'approval' ? (
            <ApprovalFeedbackView
              campaigns={campaigns}
              selectedCampaignId={selectedCampaignId}
              onSelectCampaign={setSelectedCampaignId}
              plans={plans}
              approvals={approvals}
              feedbackHistory={feedbackHistory}
              onApprovalUpdated={(cid, approval, nextFeedback) => {
                setApprovals((prev) => ({ ...prev, [cid]: approval }));
                setFeedbackHistory(nextFeedback);
              }}
              onFeedbackAdded={(nextFeedback) => setFeedbackHistory(nextFeedback)}
              onRunAgent={handleRunAgent}
            />
          ) : activeTab === 'experiments' ? (
            <ExperimentsAnomaliesView
              experiments={experiments}
              anomalies={anomalies}
              onExperimentsUpdated={setExperiments}
              onAnomaliesUpdated={(nextAnomalies) => {
                setAnomalies(nextAnomalies);
                setUnresolvedAnomaliesCount(nextAnomalies.filter((a) => !a.resolved).length);
              }}
              onInvestigateCampaign={handleOpenAgent}
            />
          ) : (
            <EvaluatorView
              campaigns={campaigns}
              selectedCampaignId={selectedCampaignId}
              onSelectCampaign={setSelectedCampaignId}
              plans={plans}
              evaluations={evaluations}
              onBatchComplete={(newPlans, newEvals) => {
                setPlans((prev) => ({ ...prev, ...newPlans }));
                setEvaluations((prev) => ({ ...prev, ...newEvals }));
              }}
              onOpenAgent={handleOpenAgent}
            />
          )}
        </main>
      </div>
    </div>
  );
}
