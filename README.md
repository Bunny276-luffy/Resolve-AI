<div align="center">

# ResolveAI – Enterprise IT Incident Resolution Agent

**AI-Powered Triaging · UiPath Maestro BPMN Orchestration · Human-in-the-Loop Approval · HMAC-SHA256 Auth · Atomic Persistence**

*Built for the [UiPath AgentHack](https://agenthack.uipath.com/) – an enterprise-grade, production-ready demonstration.*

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
14. [Authentication & RBAC](#-authentication--rbac)
15. [Executive Dashboard Metrics](#-executive-dashboard-metrics)
16. [Testing](#-testing)
17. [Future Improvements](#-future-improvements)
18. [Contributors](#-contributors)
19. [License](#-license)
20. [Acknowledgements](#-acknowledgements)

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
- **Real authentication**: HMAC-SHA256 signed JWT tokens with server-side validation
- **Server-side RBAC**: Role-based access control enforced at the API layer (Employee cannot approve tickets)
- **Durable persistence**: Atomic JSON file storage (`data/resolveai.json`) with write-temp-rename survives restarts
- **Hybrid AI pipeline**: Real LLM (OpenAI GPT-3.5 / Google Gemini) when API keys configured, seamless fallback to deterministic rule-based classification
- **Risk-based workflow routing**: High-risk or low-confidence incidents lock in `Awaiting Approval` until Manager/Administrator signs off
- **XSS hardened**: All user-supplied content escaped before DOM rendering
- **Full audit trail**: Immutable log of all state changes with CSV/JSON export
- **SLA timers**: Priority-based SLA deadlines (HIGH=4h, MEDIUM=8h, LOW=24h) with breach detection
- **Dual-mode operation**: Runs fully offline (in-browser fallback) or with REST backend
- **500-ticket realistic dataset**: Generated on first boot for credible dashboard metrics
- **35-second automated Hackathon Demo Mode** for live presentations
- **Automated test suite**: `npm test` (Node.js built-in test runner) covering auth, RBAC, XSS, persistence, workflow

---

## 🚀 Key Features

| Feature | Implementation |
|---|---|
| HMAC-SHA256 Authentication | `server.js` – `POST /api/auth/login`, `GET /api/auth/me`, stateless tokens |
| Server-Side RBAC | `server.js` – middleware enforcing 401/403 on all endpoints |
| Atomic JSON Persistence | `server.js` – `data/resolveai.json` with write-temp-rename, auto-seeds 500 tickets |
| Hybrid AI Pipeline | `server.js` – OpenAI + Gemini with rule-based fallback, 6-stage pipeline |
| Risk-Based Approval Routing | `server.js` – `riskScore > 0.4` OR `confidence < 0.85` → `Awaiting Approval` |
| SLA Timers | `server.js` – priority-based deadlines with breach badges |
| XSS Protection | `js/utils.js` – `escapeHtml()` applied to all user content in `js/components.js` |
| Audit Trail & Export | `server.js` – `GET /api/audit`, `GET /api/export/audit?format=csv\|json` |
| Ticket Search & Filter | `server.js` – `GET /api/tickets?q=&status=&priority=&page=` |
| UiPath Maestro BPMN Canvas | `index.html` `#workflow-page`, `app.js` `runBPMNWorkflow` |
| Human-in-the-Loop Approval Hub | `js/components.js` `renderHumanApproval` |
| 500-Ticket Realistic Dataset | `js/dataset.js` `generateTicketsDataset` |
| Client-Side Pagination | `app.js` `nextPage / prevPage` |
| Role-Based UI Visibility | `app.js` `applyRoleVisibilityRules` (synced with server RBAC) |
| Robot Failure + Retry Overlay | `app.js` `simulateRobotFailure`, `#retry-animation-overlay` |
| CSV & JSON Report Export | `app.js` `exportReport` + `exportAudit` |
| Dark / Light Theme Toggle | `js/utils.js` `toggleTheme` |
| Executive ROI Dashboard | `index.html` `#executive-metrics-section` |
| Incident Details Modal Drawer | `js/components.js` `renderIncidentDetails` |
| Toast Notification System | `js/components.js` `showToast` |
| Real-Time Notification Dropdown | `js/components.js` `renderNotificationCenter` |
| Chart.js Analytics Charts | `js/charts.js` |
| Node.js REST Backend | `server.js` (10 endpoints) |
| Offline Fallback Engine | `js/api.js` (auto-detects server unavailability) |
| UiPath Orchestrator Integration | `integration/uipath.js` (isolated, env-configurable) |
| Hackathon Demo Mode (35s) | `app.js` `startHackathonDemo` |
| Settings: Theme, API Keys, Integrations | `index.html` `#settings-page` |
| Automated Tests | `tests/resolveai.test.js` (`node --test`) |

---

## 🏛️ System Architecture

```mermaid
graph TD
    A[👤 Employee / Submit Form] -->|POST /api/tickets| B[Node.js REST Server]
    B -->|HMAC-SHA256 Auth + RBAC| C{Auth Middleware}
    C -->|Valid Token| D[AI Decision Engine]
    C -->|Invalid/Expired| E[401 Unauthorized]
    C -->|Insufficient Role| F[403 Forbidden]

    D -->|Step 1| G[🔍 Classification Agent\nLLM or Rule-based]
    D -->|Step 2| H[⚡ Priority Agent\nImpact scoring]
    D -->|Step 3| I[📚 Knowledge Base Agent\nSemantics search]
    D -->|Step 4| J[🤖 Automation Recommendation\nRPA feasibility check]
    D -->|Step 5| K[🛡️ Risk Assessment\nriskScore + confidence]
    D -->|Step 6| L[✋ Human Approval Gate\nhigh-risk verification]

    L -->|Risk > 0.4 or Conf < 0.85| M[👔 Manager Approval Hub]
    L -->|Auto-approved| N[🤖 UiPath Integration Layer]
    M -->|POST /api/approve| N
    N -->|StartJobs OData API| O[🤖 UiPath Robot Pool]

    O -->|Execution callback| B
    B -->|State refresh + Audit log| P[📊 Command Center Dashboard]
    B -->|Atomic write-temp-rename| Q[(data/resolveai.json)]

    style G fill:#2563EB,color:#fff
    style H fill:#7C3AED,color:#fff
    style I fill:#10B981,color:#fff
    style J fill:#F59E0B,color:#fff
    style K fill:#EF4444,color:#fff
    style O fill:#1D4ED8,color:#fff
    style Q fill:#10B981,color:#fff
```

---

## 🔄 Workflow

```
👤 Employee submits ticket via form (authenticated)
          │
          ▼
📥 Ticket ingested (POST /api/tickets) → auditLog: ticket.created
          │
          ▼
🔍 Classification Agent  →  category detected (LLM or rules)
          │
          ▼
⚡ Priority Agent  →  HIGH / MEDIUM / LOW assigned
          │
          ▼
📚 Knowledge Base Agent  →  KB article matched
          │
          ▼
🤖 Automation Recommendation  →  UiPath process selected
          │
          ▼
🛡️ Risk Assessment  →  riskScore + confidence calculated
          │
          ├── Risk > 0.4 OR Confidence < 0.85 ──▶ ✋ Human Approval Gate → Awaiting Approval
          │                                              │
          │                                              ▼
          │                                     👔 Manager reviews & approves
          │                                              │
          │                                              ▼
          ▼                                              ▼
🤖 UiPath Robot Execution  ←─────────────────────────▶ (POST /api/approve)
          │
          ▼
✅ Incident Resolved  →  auditLog: ticket.approved + ticket.resolved
          │
          ▼
📊 Dashboard metrics refreshed + SLA compliance tracked
```

---

## 🖼️ Screenshots

> Place screenshots captured from the running application in the [`screenshots/`](screenshots/) folder.

| Page | File |
|---|---|
| Landing Page | `screenshots/landing_page.png` |
| Login Page | `screenshots/login_page.png` |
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
| **Backend** | Node.js native `http` module + `crypto` (zero external deps except `dotenv`) | `server.js` |
| **Auth** | HMAC-SHA256 stateless tokens (base64url payload + signature) | `server.js` |
| **State** | Global `window.state` object | `js/state.js` |
| **AI Pipeline** | Hybrid: OpenAI GPT-3.5 / Google Gemini + deterministic fallback | `server.js` |
| **Persistence** | Atomic JSON file (`data/resolveai.json`) with write-temp-rename | `server.js` |
| **Automation** | UiPath Orchestrator REST (OData) | `integration/uipath.js` |
| **Charts** | Chart.js 4.x (CDN) | `js/charts.js` |
| **Icons** | Lucide Icons (CDN) | `index.html` |
| **Fonts** | Google Fonts – Inter | `style.css` |
| **Dataset** | In-memory generator (500 tickets) | `js/dataset.js` |
| **Testing** | Node.js built-in test runner (`node --test`) | `tests/resolveai.test.js` |
| **Config** | `dotenv` for `.env` parsing | `package.json` |

---

## 📂 Project Structure

```
Resolve-AI/
├── index.html              # Single-page application – all 10 views
├── style.css               # Design system: variables, glassmorphism, BPMN, RBAC
├── app.js                  # Router, controller, demo player, exports
├── server.js               # Node.js REST API (10 endpoints) + static file server + auth + persistence + AI
├── package.json            # Project metadata, start & test scripts, dotenv dependency
├── LICENSE                 # MIT License
├── .gitignore              # Node.js + OS artefacts + data/ + .env ignored
├── .env.example            # Environment variable template (with AUTH_SECRET, LLM keys)
├── README.md               # This file
│
├── integration/
│   └── uipath.js           # UiPath Automation Cloud REST layer (isolated, env-driven)
│
├── js/
│   ├── state.js            # Shared reactive application state (authToken, userRole, etc.)
│   ├── dataset.js          # 500-ticket realistic incident generator
│   ├── api.js              # REST wrappers + offline in-memory fallback (authFetch)
│   ├── components.js       # Modal drawer, approval panel, toast, notifications (XSS-safe)
│   ├── charts.js           # Chart.js dashboard & analytics initialisation
│   └── utils.js            # Dark/light theme toggle, time formatter, escapeHtml()
│
├── tests/
│   └── resolveai.test.js   # Comprehensive test suite (auth, RBAC, XSS, persistence, workflow)
│
├── data/                   # Gitignored – created at runtime
│   └── resolveai.json      # Atomic persistence file (tickets, logs, users, auditLog, pipelines)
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

### Option B – Full stack with REST backend (recommended for production features)

```bash
git clone https://github.com/Bunny276-luffy/Resolve-AI.git
cd Resolve-AI
npm install
cp .env.example .env
# Edit .env with your UiPath tenant credentials and optional OpenAI/Gemini keys
# Generate AUTH_SECRET: openssl rand -base64 32
node server.js
# Navigate to http://localhost:3000
```

> **Note**: `server.js` uses only Node.js built-in modules (`http`, `fs`, `path`, `url`, `crypto`) plus `dotenv`. No heavy dependencies.

### Environment variables (`.env`)

```bash
# Server
PORT=3000

# Authentication (REQUIRED for production)
# Generate with: openssl rand -base64 32
AUTH_SECRET=your-secure-random-secret-here-min-32-chars
SESSION_TTL_HOURS=8

# UiPath Automation Cloud (optional – for live robot execution)
UIPATH_CLIENT_ID=your-client-id-here
UIPATH_USER_KEY=your-refresh-token-here
UIPATH_ACCOUNT_NAME=your-tenant-name
UIPATH_SERVICE_NAME=MaestroOrchestratorFolder

# OpenAI (optional – for live LLM classification)
OPENAI_API_KEY=sk-your-openai-key-here

# Google Gemini (optional – for live LLM classification)
GEMINI_API_KEY=your-gemini-api-key-here
```

Environment variables are read from `.env` by `server.js` (via `dotenv`). They are **not required** for the hackathon demo – the app works fully offline with rule-based AI.

---

## 📡 API Documentation

Base URL (local): `http://localhost:3000`

All API routes are defined in `server.js`. All responses are `application/json`.

### Authentication

#### `POST /api/auth/login`
Authenticate user and receive HMAC-SHA256 token.

**Request:**
```json
{
  "username": "admin@enterprise.com",
  "password": "password123"
}
```

**Response `200`:**
```json
{
  "success": true,
  "token": "eyJ1c2VySWQiOiJVLTEwMDEiLCJyb2xlIjoiQWRtaW5pc3RyYXRvciIsImlhdCI6MTcxN...signature",
  "user": { "id": "U-1001", "username": "admin@enterprise.com", "role": "Administrator", "name": "John Doe" },
  "expiresIn": 28800000
}
```

#### `GET /api/auth/me`
Get current user info (requires valid token).

**Headers:** `Authorization: Bearer <token>`

**Response `200`:**
```json
{
  "user": { "id": "U-1001", "username": "admin@enterprise.com", "role": "Administrator", "name": "John Doe" },
  "authenticated": true
}
```

#### `POST /api/auth/logout`
Log out (client-side token invalidation).

**Response `200`:** `{ "success": true, "message": "Logged out" }`

---

### Tickets

#### `GET /api/tickets`
Returns paginated, filterable ticket queue.

**Query params:** `q` (search), `status`, `priority`, `department`, `page`, `pageSize`

**Headers:** `Authorization: Bearer <token>` (all authenticated roles)

**Response `200`:**
```json
{
  "tickets": [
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
      "approvals": [{ "user": "Admin System", "action": "Approved", "timestamp": "...", "comment": "..." }],
      "slaDeadline": "2026-06-30T06:30:00.000Z",
      "slaBreached": false,
      "slaRemainingMs": 3600000
    }
  ],
  "total": 504,
  "page": 1,
  "pageSize": 50,
  "maxPage": 11
}
```

#### `POST /api/tickets`
Creates a new ticket and starts the AI pipeline.

**Headers:** `Authorization: Bearer <token>` (all authenticated roles)

**Request body:**
```json
{
  "employee": "Jane Smith",
  "department": "IT Operations",
  "title": "VPN client disconnecting after upgrade",
  "desc": "Users cannot reconnect to corporate gateway."
}
```

**Response `201`:** Returns created ticket with `status: "Processing"`. AI pipeline runs asynchronously.

---

### AI Analysis

#### `GET /api/ai/analyze?id=TKT-3847`
Returns live pipeline state for a ticket.

**Headers:** `Authorization: Bearer <token>` (all authenticated roles)

**Response `200`:**
```json
{
  "ticketId": "TKT-3847",
  "currentStep": 6,
  "steps": [
    { "name": "Ticket Received", "status": "completed", "time": "...", "val": "OK", "explanation": "Incident ingested successfully." },
    { "name": "Classification Agent", "status": "completed", "time": "...", "val": "Database Error", "explanation": "Classified via LLM classifier." },
    { "name": "Priority Agent", "status": "completed", "time": "...", "val": "HIGH", "explanation": "Priority inferred High." },
    { "name": "Knowledge Base Agent", "status": "completed", "time": "...", "val": "KB-8821 Match", "explanation": "Matched historical resolutions." },
    { "name": "Automation Recommendation", "status": "completed", "time": "...", "val": "UiPath-VM-Orch", "explanation": "Feasible for VM Automation." },
    { "name": "Risk & Approval Decision", "status": "completed", "time": "...", "val": "Awaiting Approval", "explanation": "Risk score 0.45 exceeds threshold (0.4). Manager approval required." }
  ]
}
```

---

### Approval (Manager + Administrator only)

#### `POST /api/approve`
Approves or rejects a pending ticket.

**Headers:** `Authorization: Bearer <token>` (Manager, Administrator only)

**Request body:**
```json
{
  "id": "TKT-7823",
  "approved": true,
  "comment": "VM setup authorised for developer sandbox."
}
```

**Response `200`:**
```json
{ "success": true, "ticket": { "id": "TKT-7823", "status": "Processing", ... } }
```

**Response `403`:** `{ "error": "Forbidden: insufficient permissions" }` (Employee, IT Engineer)

**Response `404`:** `{ "error": "Ticket not found" }`

---

### Analytics & Logs

#### `GET /api/analytics` (Manager + Administrator)
Returns high-level KPI metrics.

#### `GET /api/logs` (IT Engineer, Manager, Administrator)
Returns robot execution audit log.

---

### Audit Trail (Manager + Administrator)

#### `GET /api/audit`
Returns full audit log.

#### `GET /api/export/audit?format=json|csv`
Exports audit log as JSON or CSV download.

---

## 🤖 UiPath Integration

The entire UiPath API surface is **isolated** in [`integration/uipath.js`](integration/uipath.js). No other file calls UiPath directly. To switch from demo mode to a live UiPath Automation Cloud tenant, only this one file needs updating (via `.env` variables).

### Configuration (via `.env`)

```js
const uipathConfig = {
  clientId: process.env.UIPATH_CLIENT_ID,
  userKey: process.env.UIPATH_USER_KEY,
  accountName: process.env.UIPATH_ACCOUNT_NAME,
  serviceName: process.env.UIPATH_SERVICE_NAME,
  authUrl: process.env.UIPATH_AUTH_URL || 'https://account.uipath.com/oauth/token',
  apiUrl: process.env.UIPATH_API_URL || `https://cloud.uipath.com/${accountName}/${serviceName}/odata`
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

The pipeline is implemented in `server.js` (`runAIPipeline`) and uses a **hybrid approach**:

| Step | Agent | What it produces |
|---|---|---|
| 1 | **Ticket Received** | Confirms ingestion – always `completed` instantly |
| 2 | **Classification Agent** | Detects incident category via LLM (OpenAI/Gemini) or rule-based fallback |
| 3 | **Priority Agent** | Assigns `HIGH / MEDIUM / LOW` based on classification |
| 4 | **Knowledge Base Agent** | Matches a KB article (e.g. `KB-8821 Match`) |
| 5 | **Automation Recommendation** | Selects the UiPath process (e.g. `UiPath-VM-Orch`) |
| 6 | **Risk & Approval Decision** | Calculates `riskScore` + `confidence`; if `riskScore > 0.4` OR `confidence < 0.85` → `Awaiting Approval` |

**LLM Integration** (when API keys present):
- Tries OpenAI GPT-3.5-turbo first (10s timeout)
- Falls back to Google Gemini 1.5 Flash
- Falls back to deterministic rule-based classification
- Structured JSON output enforced via prompt engineering

**Rule-based Fallback** (always works offline):
- Keyword matching on title + description
- Department-specific solution templates
- Confidence scoring based on keyword match strength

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

**Quick Demo Accounts** (on Login page):
- **Administrator** – `admin@enterprise.com` / `password123`
- **Manager** – `manager@enterprise.com` / `password123`
- **IT Engineer** – `engineer@enterprise.com` / `password123`
- **Employee** – `employee@enterprise.com` / `password123`

---

## 🔐 Authentication & RBAC

### HMAC-SHA256 Token Format
```
base64url(payload).base64url(signature)
```
- **Payload**: `{ userId, username, role, iat, exp }` (JSON, base64url encoded)
- **Signature**: HMAC-SHA256(payload, AUTH_SECRET) (base64url encoded)
- **Verification**: Constant-time comparison, expiry check

### Role Permissions Matrix

| Endpoint | Administrator | Manager | IT Engineer | Employee |
|---|---|---|---|---|
| `POST /api/auth/login` | ✅ | ✅ | ✅ | ✅ |
| `GET /api/auth/me` | ✅ | ✅ | ✅ | ✅ |
| `GET /api/tickets` | ✅ | ✅ | ✅ | ✅ |
| `POST /api/tickets` | ✅ | ✅ | ✅ | ✅ |
| `GET /api/ai/analyze` | ✅ | ✅ | ✅ | ✅ |
| `POST /api/approve` | ✅ | ✅ | ❌ 403 | ❌ 403 |
| `GET /api/analytics` | ✅ | ✅ | ❌ 403 | ❌ 403 |
| `GET /api/logs` | ✅ | ✅ | ✅ | ❌ 403 |
| `GET /api/audit` | ✅ | ✅ | ❌ 403 | ❌ 403 |
| `GET /api/export/audit` | ✅ | ✅ | ❌ 403 | ❌ 403 |

### UI Visibility (synced with server RBAC)
- **Employee**: Create Ticket, personal queue only
- **IT Engineer**: All queues, AI pipeline, Maestro, Audit logs
- **Manager**: All above + Approval Hub, Analytics, Audit export
- **Administrator**: Full access – all pages, all metrics, Settings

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

## 🧪 Testing

Run the full automated test suite:

```bash
npm test
# or directly:
node --test tests/**/*.test.js
```

### Test Coverage

| Category | Tests |
|---|---|
| **Authentication** | Login success/failure, token generation/verification, expiry, logout, `/api/auth/me` |
| **RBAC** | Employee 403 on `/api/approve`, Manager/Admin 200, role-based access to analytics/logs/audit |
| **Persistence** | Ticket survives server restart (JSON file), approvals in audit log |
| **AI Pipeline** | Pipeline runs on creation, HIGH priority for DB errors, Awaiting Approval for high-risk, SLA deadlines |
| **XSS Protection** | HTML escaping in ticket fields |
| **Search & Filter** | Status, priority, query, pagination |
| **Audit Export** | JSON/CSV export, Employee 403 |

All tests use **Node.js built-in test runner** (`node:test`) – zero external test dependencies.

---

## 🚀 Future Improvements

- **Live NLP model**: Fine-tuned GPT-4o / Gemini call in `server.js` with few-shot examples
- **Azure AD integration**: Bind the login page SSO button to a real MSAL.js flow
- **Real UiPath credentials**: Populate `.env` with tenant credentials; `integration/uipath.js` handles the rest
- **ServiceNow sync**: Push resolved tickets back to a ServiceNow CMDB via REST
- **Database persistence**: Replace JSON file with SQLite/PostgreSQL for concurrent writes
- **WebSocket live updates**: Replace polling (`setInterval`) with `ws://` push for real-time pipeline progress
- **PDF export**: Add `jsPDF` export for the Executive Dashboard metrics
- **Email escalation**: Hook manager alerts to SendGrid/Nodemailer on robot failure
- **Multi-tenancy**: Organization-scoped data isolation
- **Rate limiting**: API rate limiting per user/IP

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
| [Node.js](https://nodejs.org/) | Zero-dependency REST backend + crypto |
| [dotenv](https://github.com/motdotla/dotenv) | Environment variable parsing |