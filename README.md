# Allocore — AI Marketing Budget Allocation Agent

**Evidence-backed marketing budget allocation powered by AI.**

Allocore is a full-stack SaaS platform that helps marketing teams allocate campaign budgets using verified business outcomes instead of vanity metrics such as clicks and impressions.

Powered by server-side Gemini function calling, Allocore retrieves campaign performance evidence, evaluates business constraints, enforces protected metric guardrails, and generates explainable budget allocation plans with human approval.

---

## 🚀 Key Features

### 1. Five-Stage AI Allocation Pipeline

| Stage | Description |
|---|---|
| Client Understanding | Parses campaign requests, budgets, objectives, CPAs, deadlines, and constraints. |
| Evidence Retrieval | Retrieves ad, creative, and market performance through Gemini function calling. |
| Outcome-First Allocation | Prioritizes verified conversions and business outcomes over vanity clicks. |
| Smart Testing | Identifies insufficient evidence, reserves unallocated budgets, and proposes experiments. |
| Automated Evaluation | Audits allocation plans across six quality and compliance dimensions. |

### 2. Advanced AI Capabilities

- **Explainable AI:** Allocation factor attribution and counterfactual decision boundaries.
- **Budget Simulator:** Interactive budget multipliers and protected metric controls.
- **Outcome Predictor:** P10–P90 outcome projections and marginal CPA saturation modeling.
- **Human Approval:** Manual overrides, compliance warnings, and execution sign-off.
- **Experiment Tracker:** Automated testing, stop-loss enforcement, and winner promotion.
- **Anomaly Detection:** Detects click-trap divergence, metric spikes, creative fatigue, and constraint conflicts.
- **AI Feedback Loop:** Learns from campaign results and operator decisions to improve future allocations.

### 3. Automated Plan Evaluator

Every allocation plan is audited across six dimensions:

1. Budget Limits
2. Protected Metrics
3. Evidence Accuracy
4. Outcome vs. Clicks Quality
5. Smart Testing Discipline
6. Deadline & Justification

Supports individual campaign evaluations and multi-campaign batch testing.

---

## 🧠 AI Agent Architecture

Allocore uses a multi-stage, evidence-driven agent workflow.

```text
Marketing Requests (CSV)
          |
          v
   Client Understanding
          |
          v
    Gemini AI Agent
          |
          v
   Evidence Retrieval
          |
          +----------------------+
          |          |           |
          v          v           v
       Ad Data   Creative Data  Market Data
          |          |           |
          +----------+-----------+
                     |
                     v
          Outcome-Based Allocation
                     |
                     v
             Smart Testing
                     |
                     v
             Plan Evaluator
                     |
                     v
             Human Approval
                     |
                     v
          Execution & Feedback
```

**Performance warehouse tools:**
- `get_campaign_constraints`
- `retrieve_ad_performance`
- `retrieve_creative_versions`
- `retrieve_market_delivery`

Gemini retrieves evidence through server-side function calling before generating allocation decisions.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Tailwind CSS v4 |
| Backend | Node.js 22+, Express |
| AI Engine | Google Gemini, `@google/genai` |
| Build Tool | Vite 8 |
| Development | tsx |
| Production | Native Node.js TypeScript execution |
| Icons | Lucide Icons |
| Data Processing | CSV Parser, Performance Warehouse |

---

## 📁 Project Structure

```text
Allocore/
│
├── server.ts
│
├── src/
│   ├── App.tsx
│   │
│   ├── types/
│   │   └── marketing.ts
│   │
│   ├── utils/
│   │   └── csvParser.ts
│   │
│   ├── server/
│   │   ├── dataset.ts
│   │   ├── geminiAgent.ts
│   │   ├── evaluator.ts
│   │   └── addons.ts
│   │
│   └── components/
│       ├── IntroPage.tsx
│       ├── PortfolioView.tsx
│       ├── AgentWorkspaceView.tsx
│       ├── SimulatorPredictorView.tsx
│       ├── ApprovalFeedbackView.tsx
│       ├── ExperimentsAnomaliesView.tsx
│       └── EvaluatorView.tsx
│
├── .env.example
├── package.json
└── README.md
```

---

## 📊 CSV Input Format

Upload your own campaign requests using a CSV file.

**Required header structure:**

```csv
request_id,campaign_id,campaign_name,client_name,industry,requester_team,budget_usd,objective,success_event,target_outcome_count,target_cpa_usd,deadline,protected_metric,protected_limit_pct,priority_market,notes
```

The platform processes campaign budgets, business objectives, target CPAs, deadlines, and protected performance limits.

**Input options:**
- Upload a custom CSV file.
- Drag and drop a CSV file.
- Download a sample CSV template.
- Load a sample dataset containing 500 requests across 30 campaigns.

---

## ⚙️ Getting Started

### 1. Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd Allocore
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file:

```env
GEMINI_API_KEY=your_gemini_api_key
PORT=3000
APP_URL=http://localhost:3000
```

### 4. Start Development Server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

### 5. Build for Production

```bash
npm run lint
npm run build
npm start
```

---

## 🔌 API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Server health and workspace counts |
| GET | `/api/workspace` | Retrieve complete workspace state |
| POST | `/api/requests/upload` | Upload campaign CSV |
| GET | `/api/requests/export` | Export campaign requests |
| GET | `/api/requests/sample` | Download sample CSV |
| POST | `/api/workspace/load-sample` | Load sample dataset |
| POST | `/api/workspace/clear` | Reset workspace |
| GET | `/api/campaigns/:campaignId/evidence` | Retrieve campaign evidence |
| POST | `/api/agent/run` | Execute AI allocation agent |
| POST | `/api/simulate` | Run budget simulation |
| POST | `/api/simulate/apply` | Apply simulated allocation |
| POST | `/api/approvals/submit` | Submit approval or override |
| POST | `/api/experiments/launch` | Launch an experiment |
| POST | `/api/experiments/tick` | Advance experiment evaluation |
| POST | `/api/experiments/promote` | Promote validated experiment |
| POST | `/api/anomalies/quarantine` | Quarantine anomalous ads |
| POST | `/api/feedback` | Save AI calibration feedback |
| POST | `/api/evaluate/batch` | Run batch campaign evaluations |

---

## 🔄 Workspace Management

Allocore supports a clean-start workflow:

- **Empty Startup:** Starts with zero campaigns, plans, experiments, anomalies, and feedback rules.
- **Back to Intro:** Returns to the landing page without deleting loaded data.
- **Clear All Data:** Resets the entire workspace.
- **Sample Dataset:** Loads 500 marketing requests across 30 campaigns for testing.

---

## 🎯 Core Value Proposition

Traditional marketing allocation often rewards clicks, impressions, and engagement without verifying actual business outcomes.

Allocore changes the decision-making process:

| Traditional Marketing | Allocore |
|---|---|
| Click-driven allocation | Outcome-driven allocation |
| Manual performance analysis | AI-powered evidence retrieval |
| Fixed budget distribution | Dynamic budget allocation |
| Limited constraint checking | Protected metric guardrails |
| Manual experimentation | Autonomous experiment tracking |
| Black-box recommendations | Explainable AI decisions |

**The objective is simple: Allocate marketing capital where verified business outcomes justify the investment.**

---

## 📌 Project Summary

**Project:** Allocore  
**Category:** AI Agent / Marketing SaaS  
**Architecture:** Full-Stack AI Agent  
**AI Integration:** Gemini Function Calling  
**Data Input:** CSV + Performance Warehouse  
**Decision Model:** Evidence-Based Budget Allocation  
**Human Oversight:** Approval & Execution Gate  

*Allocore — Smarter marketing decisions. Evidence-backed capital allocation.*
