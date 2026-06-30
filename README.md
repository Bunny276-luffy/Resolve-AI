<div align="center">

# ResolveAI – Enterprise IT Incident Resolution Agent

**AI-Powered Triaging · UiPath Maestro BPMN Orchestration · Human-in-the-Loop Approval**

*Built for the [UiPath AgentHack](https://agenthack.uipath.com/) – an enterprise-grade, zero-infrastructure-required demonstration.*

[![License: MIT](https://img.shields.io/github/license/Bunny276-luffy/Resolve-AI?style=flat-square&color=2563EB)](LICENSE)
[![GitHub Stars](https://img.shields.io/github/stars/Bunny276-luffy/Resolve-AI?style=flat-square&color=7C3AED)](https://github.com/Bunny276-luffy/Resolve-AI/stargazers)
[![GitHub Forks](https://img.shields.io/github/forks/Bunny276-luffy/Resolve-AI?style=flat-square&color=10B981)](https://github.com/Bunny276-luffy/Resolve-AI/network/members)
[![Issues](https://img.shields.io/github/issues/Bunny276-luffy/Resolve-AI?style=flat-square&color=EF4444)](https://github.com/Bunny276-luffy/Resolve-AI/issues)
[![Last Commit](https://img.shields.io/github/last-commit/Bunny276-luffy/Resolve-AI?style=flat-square&color=F59E0B)](https://github.com/Bunny276-luffy/Resolve-AI/commits/main)
[![Repo Size](https://img.shields.io/github/repo-size/Bunny276-luffy/Resolve-AI?style=flat-square)](https://github.com/Bunny276-luffy/Resolve-AI)
[![Language](https://img.shields.io/github/languages/top/Bunny276-luffy/Resolve-AI?style=flat-square)](https://github.com/Bunny276-luffy/Resolve-AI)

</div>

---

## 📋 Table of Contents

1. [Problem Statement](#-problem-statement)
2. [Solution Overview](#-solution-overview)
3. [Key Features](#-key-features)
4. [System Architecture](#-system-architecture)
5. [Workflow](#-workflow)
6. [Screenshots](#-screenshots)
7. [Technology Stack](#-technology-stack)
8. [Project Structure](#-project-structure)
9. [Installation](#-installation)
10. [API Documentation](#-api-documentation)
11. [UiPath Integration](#-uipath-integration)
12. [AI Decision Engine](#-ai-decision-engine)
13. [Demo Mode](#-demo-mode)
14. [Role-Based Access Control](#-role-based-access-control)
15. [Executive Dashboard Metrics](#-executive-dashboard-metrics)
16. [Future Improvements](#-future-improvements)
17. [Contributors](#-contributors)
18. [License](#-license)
19. [Acknowledgements](#-acknowledgements)

---

## ⚠️ Problem Statement

Enterprise IT service desks are overwhelmed by high volumes of repetitive tickets – password resets, sandbox provisioning, access requests – leading to:

- **High MTTR**: Manual triage and routing adds hours of delay to critical incidents.
- **Human error**: Misclassified priority levels cause SLA breaches.
- **Rising costs**: Analysts spend up to 60% of their time on automatable tasks.
- **Poor auditability**: Manual workflows leave no structured execution trail.

---

## 💡 Solution Overview

ResolveAI is an intelligent orchestration layer that sits between corporate employees and IT systems. It combines a **6-stage AI agent pipeline** with **UiPath Maestro BPMN** robot execution to classify, route, approve, and resolve incidents with minimal human intervention.

**Key differentiators:**
- Runs fully offline – no cloud credentials needed for the demo.
- Dual-mode: REST backend (Node.js) *or* in-browser memory fallback.
- 500-ticket dataset generated on load for realistic dashboard metrics.
- 35-second automated Hackathon Demo Mode for live presentations.

---

## 🚀 Key Features

| Feature | Implementation |
|---|---|
| 6-stage AI agent pipeline | `js/api.js` + `server.js` (`simulatePipeline`) |
| UiPath Maestro BPMN canvas (animated) | `index.html` `#workflow-page`, `app.js` `runBPMNWorkflow` |
| Human-in-the-Loop approval hub | `js/components.js` `renderHumanApproval` |
| 500-ticket realistic dataset | `js/dataset.js` `generateTicketsDataset` |
| Client-side pagination (10/page) | `app.js` `nextPage / prevPage` |
| Role-Based Access Control (4 roles) | `app.js` `handleRoleChange`, `style.css` CSS filters |
| Robot failure + retry overlay | `app.js` `simulateRobotFailure`, `#retry-animation-overlay` |
| CSV & JSON report export | `app.js` `exportReport` |
| Dark / Light theme toggle | `js/utils.js` `toggleTheme` |
| Executive ROI dashboard | `index.html` `#executive-metrics-section` |
| Incident details modal drawer | `js/components.js` `renderIncidentDetails` |
| Toast notification system | `js/components.js` `showToast` |
| Real-time notification dropdown | `js/components.js` `renderNotificationCenter` |
| Chart.js analytics charts | `js/charts.js` |
| Node.js REST backend | `server.js` (6 endpoints) |
| Offline fallback engine | `js/api.js` (auto-detects server unavailability) |
| UiPath Orchestrator integration layer | `integration/uipath.js` |
| Hackathon Demo Mode (35s autoplay) | `app.js` `startHackathonDemo` |
| Settings: theme, API keys, integrations | `index.html` `#settings-page` |

---

## 🏛️ System Architecture

```mermaid
graph TD
    A[👤 Employee / Submit Form] -->|POST /api/tickets| B[Node.js REST Server]
    B -->|simulatePipeline| C{AI Decision Engine}

    C -->|Step 1| D[🔍 Classification Agent\nNLP keyword extraction]
    C -->|Step 2| E[⚡ Priority Agent\nImpact scoring]
    C -->|Step 3| F[📚 Knowledge Base Agent\nSemantics search]
    C -->|Step 4| G[🤖 Automation Recommendation\nRPA feasibility check]
    C -->|Step 5| H[✋ Human Approval Gate\nhigh-risk verification]

    H -->|Ticket status → Awaiting Approval| I[👔 Manager Approval Hub]
    I -->|POST /api/approve| J[UiPath Integration Layer\nintegration/uipath.js]
    J -->|StartJobs OData API| K[🤖 UiPath Robot Pool]

    K -->|Execution callback| B
    B -->|State refresh| L[📊 Command Center Dashboard]

    style D fill:#2563EB,color:#fff
    style E fill:#7C3AED,color:#fff
    style F fill:#10B981,color:#fff
    style G fill:#F59E0B,color:#fff
    style H fill:#EF4444,color:#fff
    style K fill:#1D4ED8,color:#fff
```

---

## 🔄 Workflow

```
👤 Employee submits ticket via form
          │
          ▼
📥 Ticket ingested (POST /api/tickets)
          │
          ▼
🔍 Classification Agent  →  category detected
          │
          ▼
⚡ Priority Agent  →  HIGH / MEDIUM / LOW assigned
          │
          ▼
📚 Knowledge Base Agent  →  KB article matched
          │
          ▼
🤖 Automation Recommendation  →  UiPath robot selected
          │
          ▼
✋ Human Approval Gate  →  manager reviews & approves
          │
          ▼
🤖 UiPath Robot Execution  →  BPMN workflow animated
          │
          ▼
✅ Incident Resolved  →  audit log written
          │
          ▼
📊 Dashboard metrics refreshed
```

---

## 🖼️ Screenshots

> Place screenshots captured from the running application in the [`screenshots/`](screenshots/) folder.

| Page | File |
|---|---|
| Landing Page | `screenshots/landing_page.png` |
| Dashboard | `screenshots/dashboard.png` |
| Create Ticket | `screenshots/create_ticket.png` |
| AI Decision Engine | `screenshots/ai_pipeline.png` |
| UiPath Maestro | `screenshots/bpmn_workflow.png` |
| Human Approval | `screenshots/human_approval.png` |
| Analytics | `screenshots/analytics.png` |
| Execution Audit | `screenshots/audit_logs.png` |
| Executive Dashboard | `screenshots/executive_dashboard.png` |

---

## 💻 Technology Stack

| Layer | Technology | File(s) |
|---|---|---|
| **Frontend** | Vanilla HTML5, CSS3 (Glassmorphism), ES6 JS | `index.html`, `style.css` |
| **Backend** | Node.js native `http` module (zero dependencies) | `server.js` |
| **State** | Global `window.state` object | `js/state.js` |
| **AI Pipeline** | Simulated NLP agents with real API-compatible structure | `js/api.js`, `server.js` |
| **Automation** | UiPath Orchestrator REST (OData) | `integration/uipath.js` |
| **Charts** | Chart.js 4.x (CDN) | `js/charts.js` |
| **Icons** | Lucide Icons (CDN) | `index.html` |
| **Fonts** | Google Fonts – Inter | `style.css` |
| **Dataset** | In-memory generator (500 tickets) | `js/dataset.js` |

---

## 📂 Project Structure

```
Resolve-AI/
├── index.html              # Single-page application – all 10 views
├── style.css               # Design system: variables, glassmorphism, BPMN, RBAC
├── app.js                  # Router, controller, demo player, exports
├── server.js               # Node.js REST API (6 endpoints) + static file server
├── package.json            # Project metadata & start script
├── LICENSE                 # MIT License
├── .gitignore              # Node.js + OS artefacts ignored
├── .env.example            # Environment variable template
├── README.md               # This file
│
├── integration/
│   └── uipath.js           # UiPath Automation Cloud REST layer (isolated)
│
├── js/
│   ├── state.js            # Shared reactive application state
│   ├── dataset.js          # 500-ticket realistic incident generator
│   ├── api.js              # REST wrappers + offline in-memory fallback
│   ├── components.js       # Modal drawer, approval panel, toast, notifications
│   ├── charts.js           # Chart.js dashboard & analytics initialisation
│   └── utils.js            # Dark/light theme toggle, time formatter
│
└── screenshots/
    └── README.md           # Screenshot placement guide
```

---

## ⚙️ Installation

### Prerequisites
- Node.js 18+ (only required for the REST backend; not needed for local file preview)

### Option A – Local preview (no server, no dependencies)

```bash
git clone https://github.com/Bunny276-luffy/Resolve-AI.git
cd Resolve-AI
# Open index.html in Chrome
start index.html        # Windows
open index.html         # macOS
```

The app auto-detects that the REST server is unavailable and switches to its in-memory fallback engine seamlessly.

### Option B – Full stack with REST backend

```bash
git clone https://github.com/Bunny276-luffy/Resolve-AI.git
cd Resolve-AI
node server.js
# Navigate to http://localhost:3000
```

> No `npm install` is required. `server.js` uses only Node.js built-in modules (`http`, `fs`, `path`, `url`).

### Environment variables (optional)

```bash
cp .env.example .env
# Edit .env with your UiPath tenant credentials and optional OpenAI key
```

Environment variables are read from `.env` when connecting `integration/uipath.js` to a real UiPath Automation Cloud tenant. They are **not** required for the hackathon demo.

---

## 📡 API Documentation

Base URL (local): `http://localhost:3000`

All API routes are defined in `server.js`. All responses are `application/json`.

---

### `GET /api/tickets`

Returns the full in-memory ticket queue.

**Response `200`**
```json
[
  {
    "id": "TKT-7821",
    "employee": "Alice Vance",
    "department": "IT Operations",
    "title": "Oracle Database Connection Timeout",
    "desc": "Queries taking >30s causing application crash.",
    "priority": "HIGH",
    "status": "Resolved",
    "date": "2026-06-30",
    "confidence": 0.98,
    "classification": "Database Error",
    "solution": "Increase connection pool limits...",
    "rootCause": "DB Session Leaks",
    "riskScore": 0.25,
    "businessImpact": "High - affects main transaction pipeline.",
    "approvals": [{ "user": "Admin System", "action": "Approved", "timestamp": "..." }]
  }
]
```

---

### `POST /api/tickets`

Creates a new ticket and starts the AI pipeline simulation.

**Request body**
```json
{
  "employee": "Jane Smith",
  "department": "IT Operations",
  "title": "VPN client disconnecting after upgrade",
  "desc": "Users cannot reconnect to corporate gateway."
}
```

**Response `201`**
```json
{
  "id": "TKT-3847",
  "priority": "PENDING",
  "status": "Processing",
  ...
}
```

---

### `GET /api/ai/analyze?id=TKT-3847`

Returns the live pipeline state for a ticket. If the ticket has an active pipeline, returns live step states; otherwise returns a completed mock pipeline.

**Response `200`**
```json
{
  "steps": [
    { "name": "Ticket Received",       "status": "completed", "val": "OK",              "time": "...", "explanation": "..." },
    { "name": "Classification Agent",  "status": "completed", "val": "RPA Setup Required","time": "...", "explanation": "..." },
    { "name": "Priority Agent",        "status": "completed", "val": "HIGH",            "time": "...", "explanation": "..." },
    { "name": "Knowledge Base Agent",  "status": "completed", "val": "KB-8821 Match",   "time": "...", "explanation": "..." },
    { "name": "Automation Recommendation","status":"completed","val": "UiPath-VM-Orch",  "time": "...", "explanation": "..." },
    { "name": "Human Approval Decision","status":"completed", "val": "Awaiting Approval","time": "...", "explanation": "..." }
  ]
}
```

---

### `POST /api/approve`

Approves or rejects a pending ticket. On approval, simulates UiPath execution and resolves the ticket after 5 seconds.

**Request body**
```json
{
  "id": "TKT-7823",
  "approved": true,
  "comment": "VM setup authorised for developer sandbox."
}
```

**Response `200`**
```json
{ "success": true, "ticket": { "id": "TKT-7823", "status": "Processing", ... } }
```

**Response `404`**
```json
{ "error": "Ticket not found" }
```

---

### `GET /api/analytics`

Returns high-level KPI metrics computed from the in-memory ticket store.

**Response `200`**
```json
{
  "avgResolutionTime": "4.8m",
  "automationSuccessRate": "94.2%",
  "pendingApprovals": 1,
  "robotUtilization": "88.5%",
  "aiAccuracy": "96.4%",
  "openIncidents": 2,
  "resolvedToday": 142,
  "slaCompliance": "98.8%"
}
```

---

### `GET /api/logs`

Returns the robot execution audit log.

**Response `200`**
```json
[
  {
    "id": "EXE-4901",
    "robot": "RPA-VM-004",
    "duration": "14.2s",
    "status": "Completed",
    "started": "10:14:02",
    "completed": "10:14:16",
    "retryCount": 0,
    "tktId": "TKT-7821"
  }
]
```

---

## 🤖 UiPath Integration

The entire UiPath API surface is **isolated** in [`integration/uipath.js`](integration/uipath.js). No other file calls UiPath directly. To switch from demo mode to a live UiPath Automation Cloud tenant, only this one file needs updating.

### Configuration

Edit the top of `integration/uipath.js`:

```js
const uipathConfig = {
  clientId:    'your-cloud-app-client-id',    // Obtain from UiPath Cloud Portal → Admin → API Access
  userKey:     'your-refresh-token',          // Personal Access Token (PAT)
  accountName: 'your-tenant-name',
  serviceName: 'MaestroOrchestratorFolder',
  authUrl:     'https://account.uipath.com/oauth/token',
  apiUrl:      'https://cloud.uipath.com/{accountName}/{serviceName}/odata'
};
```

### Exposed functions

| Function | UiPath API endpoint | Purpose |
|---|---|---|
| `startWorkflow(ticket)` | `POST /Jobs/StartJobs` | Dispatch robot with ticket input arguments |
| `getWorkflowStatus(jobKey)` | `GET /Jobs(key)` | Poll execution state |
| `approveWorkflow(actionId)` | `POST /Tasks/CompleteTask` | Complete human action task |
| `retryWorkflow(queueItemId)` | `POST /QueueItems/RetryQueueItem` | Retry a failed queue item |
| `cancelWorkflow(jobKey)` | `POST /Jobs(key)/StopJob` | Kill a running job |

### Mock vs Real

Every function follows the same pattern:

```js
try {
  const res = await fetch(uipathConfig.apiUrl + '/...', { ... });
  if (res.ok) return await res.json();   // ← REAL path
} catch {
  console.warn('UiPath API unavailable, using simulation.');
}
return simulatedResponse;               // ← MOCK fallback
```

The mock fallback generates a structurally identical response so the UI is never broken regardless of network availability.

---

## 🧠 AI Decision Engine

The pipeline is simulated in `server.js` (`simulatePipeline`) and mirrored locally in `js/api.js` (`createTicket` offline fallback). Steps advance every ~1.2 seconds and are polled by the frontend via `GET /api/ai/analyze`.

| Step | Agent | What it produces |
|---|---|---|
| 1 | **Ticket Received** | Confirms ingestion – always `completed` instantly |
| 2 | **Classification Agent** | Detects incident category (e.g. `RPA Setup Required`) |
| 3 | **Priority Agent** | Assigns `HIGH / MEDIUM / LOW` based on system keywords |
| 4 | **Knowledge Base Agent** | Matches a KB article (e.g. `KB-8821 Match`) |
| 5 | **Automation Recommendation** | Selects the UiPath process (e.g. `UiPath-VM-Orch`) |
| 6 | **Human Approval Decision** | Sets ticket to `Awaiting Approval` and notifies manager |

Each step exposes `{ name, status, time, val, explanation }` – the same schema whether the server or the offline fallback is active.

---

## 🎮 Demo Mode

Click the glowing **"Hackathon Demo Mode"** button in the top navigation bar. The automated sequence runs for approximately 35 seconds:

| Second | Action |
|---|---|
| 0 | Navigate to Create Ticket; form pre-filled with demo data |
| 3 | Ticket auto-submitted; AI pipeline view opens |
| 3–10 | Each agent step activates and completes with a 1.2s interval |
| 10 | Pipeline complete; manager approval view auto-opens |
| 10+ | Manager clicks Approve; BPMN Maestro canvas animates all 8 nodes |
| ~25 | All nodes complete; toast confirms resolution |
| ~27 | Dashboard refreshes; resolved ticket appears in queue |

---

## 🔐 Role-Based Access Control

Role is switched via the **"ACTIVE ROLE"** selector in the top navbar. CSS class `role-{role}` is applied to `#app-layout`, which activates visibility rules in `style.css`.

| Role | Access Granted | Hidden From |
|---|---|---|
| **Employee** | Create Ticket, personal queue | Analytics, Logs, Settings, Approval, Executive KPIs |
| **IT Engineer** | All queues, AI pipeline, Maestro, Audit logs | Settings, Executive KPIs |
| **Manager** | All above + Approval Hub, Analytics | Settings |
| **Administrator** | Full access – all pages and all metrics | Nothing |

---

## 📊 Executive Dashboard Metrics

Located in the Command Center dashboard (visible to Manager and Administrator roles).

| KPI | Value shown | Calculation basis |
|---|---|---|
| **Hours Saved** | 1,482 hrs | Resolved tickets × avg 3 hr manual time |
| **Cost Saved** | $74,100 | Hours saved × $50/hr IT analyst rate |
| **Automation Rate** | 91.4% | Zero-touch resolutions ÷ total resolved |
| **Monthly ROI** | 324% | Cost saved ÷ system monthly cost × 100 |
| **Average SLA Reduction** | 84.2% | Compared to pre-automation MTTR baseline |
| **Customer Satisfaction** | 4.82/5 | Simulated CSAT score from resolved tickets |
| **AI Decisions** | 476 | Total pipeline completions |
| **Manual Interventions** | 41 | Tickets requiring human approval |

---

## 🚀 Future Improvements

- **Live NLP model**: Replace keyword classification with a fine-tuned GPT-4o / Gemini call in `server.js`.
- **Azure AD integration**: Bind the login page SSO button to a real MSAL.js flow.
- **Real UiPath credentials**: Populate `.env` with tenant credentials; `integration/uipath.js` handles the rest.
- **ServiceNow sync**: Push resolved tickets back to a ServiceNow CMDB via REST.
- **Database persistence**: Replace in-memory arrays in `server.js` with SQLite or PostgreSQL.
- **WebSocket live updates**: Replace polling (`setInterval`) with `ws://` push for real-time pipeline progress.
- **PDF export**: Add a `jsPDF` export for the Executive Dashboard metrics.
- **Email escalation**: Hook manager alerts to SendGrid/Nodemailer on robot failure.

---

## 👥 Contributors

| Contributor | Role |
|---|---|
| [@Bunny276-luffy](https://github.com/Bunny276-luffy) | Project Creator & Lead Developer |

Contributions are welcome! Open an issue or submit a pull request.

---

## 📄 License

This project is licensed under the **MIT License** – see the [LICENSE](LICENSE) file for details.

---

## 💖 Acknowledgements

| Technology | Usage |
|---|---|
| [UiPath Maestro](https://docs.uipath.com/maestro) | BPMN orchestration and robot execution APIs |
| [UiPath Automation Cloud](https://cloud.uipath.com) | Orchestrator REST (OData) endpoints |
| [Chart.js](https://www.chartjs.org/) | Trend, doughnut, and bar analytics charts |
| [Lucide Icons](https://lucide.dev/) | Icon set throughout the UI |
| [Google Fonts – Inter](https://fonts.google.com/specimen/Inter) | Typography |
| Node.js | Zero-dependency REST backend |
