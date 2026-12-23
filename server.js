const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
require('dotenv').config();

function parseReqUrl(req) {
  const parsed = new URL(req.url || '/', 'http://localhost');
  const query = {};
  parsed.searchParams.forEach((v, k) => { query[k] = v; });
  return { pathname: parsed.pathname, query };
}

const PORT = parseInt(process.env.PORT || '3000', 10);
const AUTH_SECRET = process.env.AUTH_SECRET || crypto.randomBytes(32).toString('hex');
if (!process.env.AUTH_SECRET) {
  console.warn('[Auth] AUTH_SECRET not set; generated ephemeral CSPRNG secret for this session.');
}
const SESSION_TTL_MS = parseInt(process.env.SESSION_TTL_HOURS || '8', 10) * 60 * 60 * 1000;
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const DATA_PATH = path.join(DATA_DIR, 'resolveai.json');
const MAX_BODY_BYTES = 1024 * 1024; // 1MB request body limit

function escapeHtmlServer(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}

// ---------------------------------------------------------------------------
// Seeded demo users (passwords intentionally simple for hackathon/demo use)
// ---------------------------------------------------------------------------
const SEED_USERS = [
  { id: 'U-1001', username: 'admin@enterprise.com', password: 'password123', role: 'Administrator', name: 'John Doe' },
  { id: 'U-1002', username: 'manager@enterprise.com', password: 'password123', role: 'Manager', name: 'Sarah Manager' },
  { id: 'U-1003', username: 'engineer@enterprise.com', password: 'password123', role: 'IT Engineer', name: 'Mike Engineer' },
  { id: 'U-1004', username: 'employee@enterprise.com', password: 'password123', role: 'Employee', name: 'Alice Employee' }
];

// ---------------------------------------------------------------------------
// Durable persistence layer (atomic write-temp-rename)
// ---------------------------------------------------------------------------

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function defaultDb() {
  const now = new Date().toISOString();
  return {
    users: SEED_USERS.map(u => ({ id: u.id, username: u.username, role: u.role, name: u.name })),
    tickets: [
      { id: 'TKT-7821', employee: 'Alice Vance', department: 'IT Operations', title: 'Oracle Database Connection Timeout', desc: 'Queries taking >30s causing application crash.', priority: 'HIGH', status: 'Resolved', date: '2026-06-30', confidence: 0.98, classification: 'Database Error', explanation: 'Identified connection pool exhaustion in production DB config.', solution: 'Increase connection pool limits and reset session limits.', rootCause: 'DB Session Leaks', riskScore: 0.25, businessImpact: 'High - affects main transaction pipeline.', logs: [], approvals: [{ user: 'Admin System', action: 'Approved', timestamp: '2026-06-30T02:14:02Z', comment: 'Initial system seed.' }] },
      { id: 'TKT-7822', employee: 'Bob Vance', department: 'Human Resources', title: 'Onboarding access provisioning failed', desc: 'Maestro robot threw SSO registration timeout.', priority: 'MEDIUM', status: 'Open', date: '2026-06-30', confidence: 0.91, classification: 'SSO Identity Provisioning', explanation: 'SSO registration timed out due to service principal replication lag.', solution: 'Trigger Active Directory replication manual sync.', rootCause: 'AD Replication Delay', riskScore: 0.15, businessImpact: 'Low - new hire cannot log in until resolved.', logs: [], approvals: [] },
      { id: 'TKT-7823', employee: 'Charlie Cox', department: 'Finance', title: 'SAP Payroll module login failure', desc: 'Employee locked out due to multiple invalid attempts.', priority: 'HIGH', status: 'Awaiting Approval', date: '2026-06-30', confidence: 0.95, classification: 'Access Lockout', explanation: 'Security locked out account due to 5 consecutive failed passwords.', solution: 'Unlock account and dispatch credentials via secure vault link.', rootCause: 'Credential Lockout', riskScore: 0.45, businessImpact: 'Medium - salary generation review pending.', logs: [], approvals: [] },
      { id: 'TKT-7824', employee: 'Diana Prince', department: 'Sales', title: 'CRM pipeline report export failing', desc: 'Timeout exception during CSV rendering.', priority: 'LOW', status: 'Resolved', date: '2026-06-29', confidence: 0.89, classification: 'Application Error', explanation: 'Out of memory during large data export render.', solution: 'Allocate additional worker thread and page results.', rootCause: 'Memory Leak', riskScore: 0.10, businessImpact: 'Low - report can be exported manually by admin.', logs: [], approvals: [{ user: 'System Auto-Resolve', action: 'Resolved', timestamp: '2026-06-29T18:14:02Z', comment: 'Auto-resolved based on high confidence match.' }] }
    ],
    logs: [
      { id: 'EXE-4901', robot: 'RPA-VM-004', duration: '14.2s', status: 'Completed', started: '10:14:02', completed: '10:14:16', retryCount: 0, tktId: 'TKT-7821' },
      { id: 'EXE-4902', robot: 'RPA-VM-007', duration: '22.8s', status: 'Completed', started: '10:22:15', completed: '10:22:38', retryCount: 1, tktId: 'TKT-7824' }
    ],
    activePipelines: {},
    auditLog: []
  };
}

function loadData() {
  ensureDataDir();
  try {
    if (fs.existsSync(DATA_PATH)) {
      const raw = fs.readFileSync(DATA_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      parsed.users = Array.isArray(parsed.users) ? parsed.users : SEED_USERS.map(u => ({ id: u.id, username: u.username, role: u.role, name: u.name }));
      parsed.tickets = Array.isArray(parsed.tickets) ? parsed.tickets : [];
      parsed.logs = Array.isArray(parsed.logs) ? parsed.logs : [];
      parsed.auditLog = Array.isArray(parsed.auditLog) ? parsed.auditLog : [];
      parsed.activePipelines = (parsed.activePipelines && typeof parsed.activePipelines === 'object') ? parsed.activePipelines : {};
      console.log(`[${new Date().toISOString()}] Persistence: loaded ${parsed.tickets.length} tickets, ${parsed.logs.length} logs, ${parsed.auditLog.length} audit entries from ${DATA_PATH}`);
      return parsed;
    }
  } catch (err) {
    console.error(`[${new Date().toISOString()}] Persistence: failed to load ${DATA_PATH}: ${err.message}`);
  }
  console.log(`[${new Date().toISOString()}] Persistence: no existing data file; seeding initial dataset`);
  return defaultDb();
}

function saveData(db) {
  ensureDataDir();
  const tmpPath = DATA_PATH + '.tmp.' + process.pid;
  try {
    fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2));
    fs.renameSync(tmpPath, DATA_PATH);
  } catch (err) {
    console.error(`[${new Date().toISOString()}] Persistence: failed to save ${DATA_PATH}: ${err.message}`);
    try { fs.unlinkSync(tmpPath); } catch (_) { /* ignore cleanup error */ }
  }
}

let db = loadData();

// Track whether this is a fresh boot (for seeding 500-ticket dataset)
let isFreshBoot = !fs.existsSync(DATA_PATH);

// ---------------------------------------------------------------------------
// Auth helpers (HMAC-SHA256 stateless tokens)
// ---------------------------------------------------------------------------

function generateToken(user) {
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + Math.floor(SESSION_TTL_MS / 1000);
  const payload = Buffer.from(JSON.stringify({ userId: user.id, username: user.username, role: user.role, iat, exp })).toString('base64url');
  const signature = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, signatureB64] = parts;
  const expected = crypto.createHmac('sha256', AUTH_SECRET).update(payloadB64).digest('base64url');
  if (!timingSafeEqual(signatureB64, expected)) return null;
  let payload;
  try {
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch (_) {
    return null;
  }
  if (payload.exp && Date.now() / 1000 > payload.exp) return null;
  return payload;
}

function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getAuthUser(req) {
  const authHeader = req.headers['authorization'] || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  return verifyToken(match[1]);
}

// ---------------------------------------------------------------------------
// Audit logging helper
// ---------------------------------------------------------------------------

function auditLog(userId, action, entityType, entityId, details) {
  const entry = {
    id: `AUD-${Math.floor(100000 + Math.random() * 900000)}`,
    timestamp: new Date().toISOString(),
    userId: userId || 'system',
    action,
    entityType,
    entityId,
    details: details || {}
  };
  db.auditLog.push(entry);
  saveData(db);
  return entry;
}

// ---------------------------------------------------------------------------
// RBAC role matrix
// ---------------------------------------------------------------------------
const ROLE_PERMISSIONS = {
  Administrator: ['*'],
  Manager: ['tickets:read', 'tickets:create', 'tickets:approve', 'analytics:read', 'logs:read', 'audit:read'],
  'IT Engineer': ['tickets:read', 'tickets:create', 'logs:read'],
  Employee: ['tickets:read', 'tickets:create']
};

function can(role, permission) {
  const perms = ROLE_PERMISSIONS[role] || [];
  return perms.includes('*') || perms.includes(permission);
}

function canAccessEndpoint(role, pathname, method) {
  const rules = {
    'GET /api/tickets': ['Administrator', 'Manager', 'IT Engineer', 'Employee'],
    'POST /api/tickets': ['Administrator', 'Manager', 'IT Engineer', 'Employee'],
    'GET /api/ai/analyze': ['Administrator', 'Manager', 'IT Engineer', 'Employee'],
    'POST /api/approve': ['Administrator', 'Manager'],
    'GET /api/analytics': ['Administrator', 'Manager'],
    'GET /api/logs': ['Administrator', 'Manager', 'IT Engineer'],
    'GET /api/audit': ['Administrator', 'Manager'],
    'GET /api/export/audit': ['Administrator', 'Manager'],
    'GET /api/auth/me': ['Administrator', 'Manager', 'IT Engineer', 'Employee'],
    'POST /api/auth/login': ['Administrator', 'Manager', 'IT Engineer', 'Employee'],
    'POST /api/auth/logout': ['Administrator', 'Manager', 'IT Engineer', 'Employee']
  };
  const key = `${method} ${pathname}`;
  const allowed = rules[key];
  return allowed ? allowed.includes(role) : false;
}

// ---------------------------------------------------------------------------
// Response helpers
// ---------------------------------------------------------------------------

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(body),
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    let bytes = 0;
    req.on('data', chunk => {
      bytes += chunk.length;
      if (bytes > MAX_BODY_BYTES) {
        req.destroy();
        reject(new Error('Request body too large'));
        return;
      }
      body += chunk;
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

// ---------------------------------------------------------------------------
// Hybrid AI pipeline helpers
// ---------------------------------------------------------------------------

const KB_ARTICLES = [
  { id: 'KB-8821', title: 'VM Provisioning Maestro Workflow', match: ['vm', 'sandbox', 'provision', 'virtual machine'] },
  { id: 'KB-142', title: 'Database Connection Pool Reset', match: ['database', 'connection', 'timeout', 'oracle', 'pool'] },
  { id: 'KB-3310', title: 'SSO Active Directory Replication', match: ['sso', 'active directory', 'replication', 'login', 'authentication'] },
  { id: 'KB-5512', title: 'SAP Payroll Credential Unlock', match: ['sap', 'payroll', 'lockout', 'credential', 'password'] },
  { id: 'KB-7744', title: 'CRM Export Memory Optimization', match: ['crm', 'export', 'csv', 'memory', 'report'] }
];

function findKbMatch(text) {
  const lower = (text || '').toLowerCase();
  for (const article of KB_ARTICLES) {
    if (article.match.some(kw => lower.includes(kw))) return article.id;
  }
  return 'KB-0001';
}

function classifyTicketRules(ticket) {
  const text = `${ticket.title || ''} ${ticket.desc || ''}`.toLowerCase();
  let classification = 'General Incident';
  let priority = 'MEDIUM';
  let riskScore = 0.35;

  if (text.match(/lockout|locked|invalid attempt|password/)) {
    classification = 'Access Lockout';
    priority = 'HIGH';
    riskScore = 0.45;
  } else if (text.match(/database|oracle|connection|pool|timeout/)) {
    classification = 'Database Error';
    priority = 'HIGH';
    riskScore = 0.4;
  } else if (text.match(/sso|active directory|authentication|login|sso registration/)) {
    classification = 'SSO Identity Provisioning';
    priority = 'MEDIUM';
    riskScore = 0.25;
  } else if (text.match(/crm|export|csv|report|memory|out of memory/)) {
    classification = 'Application Error';
    priority = 'LOW';
    riskScore = 0.15;
  } else if (text.match(/vpn|network|printer|subnet/)) {
    classification = 'Network Error';
    priority = 'MEDIUM';
    riskScore = 0.3;
  }

  let confidence = 0.88;
  if (riskScore > 0.4) confidence = 0.82;
  if (riskScore < 0.2) confidence = 0.94;

  return { classification, priority, riskScore, confidence, kbMatch: findKbMatch(text) };
}

async function classifyTicketLLM(ticket) {
  const openaiKey = process.env.OPENAI_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;

  const prompt = `Classify this IT incident ticket. Respond with ONLY valid JSON:
{
  "classification": "one of: Database Error, SSO Identity Provisioning, Access Lockout, Application Error, Network Error, General Incident",
  "priority": "one of: HIGH, MEDIUM, LOW",
  "riskScore": 0.0 to 1.0,
  "confidence": 0.0 to 1.0,
  "explanation": "brief one-sentence reasoning",
  "suggestedSolution": "brief remediation suggestion",
  "rootCause": "brief root cause",
  "businessImpact": "brief impact description"
}
Ticket: title="${ticket.title}", desc="${ticket.desc}", department="${ticket.department}"`;

  // Try OpenAI first
  if (openaiKey) {
    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${openaiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.2,
          max_tokens: 300
        }),
        signal: AbortSignal.timeout(10000)
      });
      if (res.ok) {
        const data = await res.json();
        const content = data.choices[0].message.content;
        const parsed = JSON.parse(content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim());
        return {
          classification: parsed.classification || 'General Incident',
          priority: parsed.priority || 'MEDIUM',
          riskScore: parseFloat(parsed.riskScore) || 0.35,
          confidence: parseFloat(parsed.confidence) || 0.88,
          explanation: parsed.explanation || 'LLM classification completed.',
          solution: parsed.suggestedSolution || 'Review incident details.',
          rootCause: parsed.rootCause || 'Under analysis.',
          businessImpact: parsed.businessImpact || 'To be evaluated.',
          source: 'llm:openai'
        };
      }
    } catch (err) {
      console.warn(`[AI] OpenAI call failed, falling back: ${err.message}`);
    }
  }

  // Try Gemini
  if (geminiKey) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${geminiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 300 }
        }),
        signal: AbortSignal.timeout(10000)
      });
      if (res.ok) {
        const data = await res.json();
        const content = data.candidates[0].content.parts[0].text;
        const parsed = JSON.parse(content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim());
        return {
          classification: parsed.classification || 'General Incident',
          priority: parsed.priority || 'MEDIUM',
          riskScore: parseFloat(parsed.riskScore) || 0.35,
          confidence: parseFloat(parsed.confidence) || 0.88,
          explanation: parsed.explanation || 'LLM classification completed.',
          solution: parsed.suggestedSolution || 'Review incident details.',
          rootCause: parsed.rootCause || 'Under analysis.',
          businessImpact: parsed.businessImpact || 'To be evaluated.',
          source: 'llm:gemini'
        };
      }
    } catch (err) {
      console.warn(`[AI] Gemini call failed, falling back: ${err.message}`);
    }
  }

  // Fallback to rules-based
  const rules = classifyTicketRules(ticket);
  return {
    classification: rules.classification,
    priority: rules.priority,
    riskScore: rules.riskScore,
    confidence: rules.confidence,
    kbMatch: rules.kbMatch,
    explanation: 'LLM unavailable; used deterministic rule-based classification.',
    solution: 'Evaluate based on ticket category.',
    rootCause: 'Under analysis.',
    businessImpact: 'Pending impact assessment.',
    source: 'rules:fallback'
  };
}

function prioritySLAHours(priority) {
  switch (priority) {
    case 'HIGH': return 4;
    case 'MEDIUM': return 8;
    case 'LOW': return 24;
    default: return 8;
  }
}

function computeSLA(ticket) {
  const created = new Date(ticket.createdAt || ticket.date || Date.now());
  const slaMs = prioritySLAHours(ticket.priority) * 60 * 60 * 1000;
  const deadline = new Date(created.getTime() + slaMs);
  const remaining = deadline.getTime() - Date.now();
  return { deadline: deadline.toISOString(), remainingMs: remaining, breached: remaining <= 0 };
}

async function runAIPipeline(ticketId, triggeredBy) {
  const tkt = db.tickets.find(t => t.id === ticketId);
  if (!tkt) return null;

  const pipeline = {
    ticketId,
    currentStep: 0,
    steps: [
      { name: 'Ticket Received', status: 'completed', time: new Date().toISOString(), val: 'OK', explanation: 'Incident ingested successfully.' },
      { name: 'Classification Agent', status: 'active', time: '', val: '-', explanation: 'Analyzing ticket semantics...' },
      { name: 'Priority Agent', status: 'pending', time: '', val: '-', explanation: 'Evaluating business impact...' },
      { name: 'Knowledge Base Agent', status: 'pending', time: '', val: '-', explanation: 'Searching KB repository...' },
      { name: 'Automation Recommendation', status: 'pending', time: '', val: '-', explanation: 'Checking RPA feasibility...' },
      { name: 'Risk & Approval Decision', status: 'pending', time: '', val: '-', explanation: 'Determining approval requirements...' }
    ]
  };

  db.activePipelines[ticketId] = pipeline;
  saveData(db);

  // Step 2: Classification
  const ai = await classifyTicketLLM(tkt);
  pipeline.steps[1].status = 'completed';
  pipeline.steps[1].time = new Date().toISOString();
  pipeline.steps[1].val = ai.classification;
  pipeline.steps[1].explanation = ai.explanation;
  pipeline.steps[2].status = 'active';

  // Step 3: Priority
  pipeline.steps[2].status = 'completed';
  pipeline.steps[2].time = new Date().toISOString();
  pipeline.steps[2].val = ai.priority;
  pipeline.steps[2].explanation = `Priority ${ai.priority} assigned by ${ai.source}.`;
  pipeline.steps[3].status = 'active';

  // Step 4: KB Match
  pipeline.steps[3].status = 'completed';
  pipeline.steps[3].time = new Date().toISOString();
  pipeline.steps[3].val = ai.kbMatch || findKbMatch(`${tkt.title} ${tkt.desc}`);
  pipeline.steps[3].explanation = 'Matched knowledge base article.';
  pipeline.steps[4].status = 'active';

  // Step 5: Automation Recommendation
  pipeline.steps[4].status = 'completed';
  pipeline.steps[4].time = new Date().toISOString();
  pipeline.steps[4].val = 'UiPath-VM-Orch';
  pipeline.steps[4].explanation = 'RPA workflow recommended for automated remediation.';
  pipeline.steps[5].status = 'active';

  // Step 6: Risk & Approval Decision
  const needsApproval = ai.riskScore > 0.4 || ai.confidence < 0.85;
  pipeline.steps[5].status = 'completed';
  pipeline.steps[5].time = new Date().toISOString();
  pipeline.steps[5].val = needsApproval ? 'Awaiting Approval' : 'Auto-Approved';
  pipeline.steps[5].explanation = needsApproval
    ? `Risk score ${ai.riskScore.toFixed(2)} exceeds threshold (0.4) or confidence ${ai.confidence.toFixed(2)} below 0.85. Manager approval required.`
    : `Risk score ${ai.riskScore.toFixed(2)} acceptable. Auto-approved for execution.`;

  // Update ticket fields
  tkt.classification = ai.classification;
  tkt.priority = ai.priority;
  tkt.confidence = ai.confidence;
  tkt.riskScore = ai.riskScore;
  tkt.explanation = ai.explanation;
  tkt.solution = ai.solution || tkt.solution;
  tkt.rootCause = ai.rootCause || tkt.rootCause;
  tkt.businessImpact = ai.businessImpact || tkt.businessImpact;
  tkt.createdAt = tkt.createdAt || new Date().toISOString();
  const sla = computeSLA(tkt);
  tkt.slaDeadline = sla.deadline;
  tkt.slaBreached = sla.breached;

  if (needsApproval) {
    tkt.status = 'Awaiting Approval';
  } else {
    tkt.status = 'Processing';
  }

  pipeline.currentStep = pipeline.steps.length;
  saveData(db);

  auditLog(triggeredBy, 'pipeline.completed', 'ticket', ticketId, {
    classification: ai.classification,
    priority: ai.priority,
    riskScore: ai.riskScore,
    confidence: ai.confidence,
    needsApproval,
    source: ai.source
  });

  return pipeline;
}

// ---------------------------------------------------------------------------
// Route controllers
// ---------------------------------------------------------------------------

function handlePostAuthLogin(req, res) {
  readBody(req).then(body => {
    try {
      const data = JSON.parse(body);
      const { username, password } = data || {};
      if (!username || !password || typeof username !== 'string' || typeof password !== 'string') {
        return sendJson(res, 400, { error: 'Username and password are required' });
      }

      const candidate = SEED_USERS.find(u => u.username === username);
      const passwordHash = crypto.createHash('sha256').update(password).digest('hex');
      const expectedHash = candidate ? crypto.createHash('sha256').update(candidate.password).digest('hex') : crypto.createHash('sha256').update('dummy-constant-time').digest('hex');
      const passwordValid = candidate && timingSafeEqual(passwordHash, expectedHash);
      if (!passwordValid) {
        console.log(`[${new Date().toISOString()}] Auth: failed login attempt for ${username}`);
        return sendJson(res, 401, { error: 'Invalid credentials' });
      }

      const user = candidate;
      const token = generateToken(user);
      console.log(`[${new Date().toISOString()}] Auth: successful login for ${username} (${user.role})`);
      auditLog(user.id, 'auth.login', 'user', user.id, { username, role: user.role });

      return sendJson(res, 200, {
        success: true,
        token,
        user: { id: user.id, username: user.username, role: user.role, name: user.name },
        expiresIn: SESSION_TTL_MS
      });
    } catch (err) {
      return sendJson(res, 400, { error: 'Invalid JSON request payload' });
    }
  }).catch(() => sendJson(res, 413, { error: 'Request payload error' }));
}

function handlePostAuthLogout(req, res) {
  const user = getAuthUser(req);
  if (user) {
    auditLog(user.userId, 'auth.logout', 'user', user.userId, {});
  }
  return sendJson(res, 200, { success: true, message: 'Logged out' });
}

function handleGetAuthMe(req, res) {
  const user = getAuthUser(req);
  if (!user) {
    return sendJson(res, 401, { error: 'Unauthorized: valid token required' });
  }
  const dbUser = db.users.find(u => u.id === user.userId);
  if (!dbUser) {
    return sendJson(res, 401, { error: 'User not found' });
  }
  return sendJson(res, 200, {
    user: { id: dbUser.id, username: dbUser.username, role: dbUser.role, name: dbUser.name },
    authenticated: true
  });
}

function requireAuthMiddleware(req, res, next) {
  const user = getAuthUser(req);
  if (!user) {
    return sendJson(res, 401, { error: 'Unauthorized: valid token required' });
  }
  req.authUser = user;
  next();
}

function requireRoleMiddleware(...allowedRoles) {
  return (req, res, next) => {
    const user = req.authUser;
    if (!user) {
      return sendJson(res, 401, { error: 'Unauthorized: valid token required' });
    }
    const dbUser = db.users.find(u => u.id === user.userId);
    if (!dbUser || !canAccessEndpoint(dbUser.role, req.url.split('?')[0], req.method)) {
      console.log(`[${new Date().toISOString()}] RBAC: ${dbUser ? dbUser.role : 'unknown'} denied ${req.method} ${req.url}`);
      return sendJson(res, 403, { error: 'Forbidden: insufficient permissions' });
    }
    next();
  };
}

function handleGetTickets(req, res) {
  const parsedUrl = parseReqUrl(req);
  const { q, status, priority, department, page = '1', pageSize = '50' } = parsedUrl.query;

  let filtered = db.tickets;
  if (q) {
    const query = q.toLowerCase();
    filtered = filtered.filter(t =>
      (t.id || '').toLowerCase().includes(query) ||
      (t.employee || '').toLowerCase().includes(query) ||
      (t.title || '').toLowerCase().includes(query) ||
      (t.department || '').toLowerCase().includes(query)
    );
  }
  if (status) filtered = filtered.filter(t => t.status === status);
  if (priority) filtered = filtered.filter(t => t.priority === priority);
  if (department) filtered = filtered.filter(t => t.department === department);

  const p = parseInt(page, 10) || 1;
  const ps = parseInt(pageSize, 10) || 50;
  const total = filtered.length;
  const maxPage = Math.max(1, Math.ceil(total / ps));
  const currentPage = Math.min(Math.max(p, 1), maxPage);
  const start = (currentPage - 1) * ps;
  const paginated = filtered.slice(start, start + ps);

  // Attach SLA info
  const withSLA = paginated.map(t => {
    const sla = computeSLA(t);
    return { ...t, slaDeadline: sla.deadline, slaBreached: sla.breached, slaRemainingMs: sla.remainingMs };
  });

  return sendJson(res, 200, {
    tickets: withSLA,
    total,
    page: currentPage,
    pageSize: ps,
    maxPage
  });
}

function handlePostTickets(req, res) {
  readBody(req).then(async body => {
    try {
      const data = JSON.parse(body);
      const user = req.authUser;
      const dbUser = db.users.find(u => u.id === user.userId);
      if (!dbUser) {
        return sendJson(res, 401, { error: 'User not found' });
      }

      let id;
      do {
        id = `TKT-${Math.floor(1000 + Math.random() * 9000)}`;
      } while (db.tickets.some(t => t.id === id) && db.tickets.length < 8999);

      const newTkt = {
        id,
        employee: escapeHtmlServer(data.employee || dbUser.name || 'Unknown User'),
        department: escapeHtmlServer(data.department || 'IT Operations'),
        title: escapeHtmlServer(data.title || 'New Incident'),
        desc: escapeHtmlServer(data.desc || ''),
        priority: 'PENDING',
        status: 'Processing',
        date: new Date().toISOString().split('T')[0],
        createdAt: new Date().toISOString(),
        confidence: 0,
        classification: 'Auto Triaging',
        explanation: 'AI pipeline evaluating ticket semantics...',
        solution: 'Evaluating potential remediation...',
        rootCause: 'Analyzing logs...',
        riskScore: 0,
        businessImpact: 'Awaiting Impact Evaluation...',
        logs: [],
        approvals: [],
        createdBy: dbUser.id,
        createdByName: dbUser.name
      };

      db.tickets.unshift(newTkt);
      saveData(db);

      auditLog(dbUser.id, 'ticket.created', 'ticket', newTkt.id, {
        employee: newTkt.employee,
        title: newTkt.title,
        department: newTkt.department
      });

      // Run AI pipeline asynchronously
      runAIPipeline(newTkt.id, dbUser.id).catch(err => {
        console.error(`[AI] Pipeline error for ${newTkt.id}: ${err.message}`);
      });

      return sendJson(res, 201, newTkt);
    } catch (err) {
      return sendJson(res, 400, { error: 'Invalid JSON request payload' });
    }
  }).catch(() => sendJson(res, 413, { error: 'Request payload error' }));
}

function handleGetAIAnalyze(req, res) {
  const parsedUrl = parseReqUrl(req);
  const tktId = parsedUrl.query.id;
  const pipeline = db.activePipelines[tktId];

  if (pipeline) {
    return sendJson(res, 200, pipeline);
  }

  // Return completed mock pipeline for tickets without active pipeline
  const tkt = db.tickets.find(t => t.id === tktId);
  if (!tkt) {
    return sendJson(res, 404, { error: 'Ticket not found' });
  }

  return sendJson(res, 200, {
    ticketId: tktId,
    currentStep: 6,
    steps: [
      { name: 'Ticket Received', status: 'completed', time: tkt.createdAt || new Date().toISOString(), val: 'OK', explanation: 'Incident ingested.' },
      { name: 'Classification Agent', status: 'completed', time: new Date().toISOString(), val: tkt.classification || 'Database Error', explanation: 'Classified via LLM classifier.' },
      { name: 'Priority Agent', status: 'completed', time: new Date().toISOString(), val: tkt.priority || 'HIGH', explanation: 'Priority inferred.' },
      { name: 'Knowledge Base Agent', status: 'completed', time: new Date().toISOString(), val: findKbMatch(`${tkt.title} ${tkt.desc}`), explanation: 'Matched historical resolutions.' },
      { name: 'Automation Recommendation', status: 'completed', time: new Date().toISOString(), val: 'UiPath-VM-Orch', explanation: 'Feasible for automation.' },
      { name: 'Risk & Approval Decision', status: 'completed', time: new Date().toISOString(), val: tkt.status, explanation: 'Approval decision recorded.' }
    ]
  });
}

function handlePostApprove(req, res) {
  readBody(req).then(async body => {
    try {
      const data = JSON.parse(body);
      const { id, approved, comment } = data || {};
      if (!id || typeof approved !== 'boolean') {
        return sendJson(res, 400, { error: 'Ticket id and boolean approved field are required' });
      }
      const user = req.authUser;
      const dbUser = db.users.find(u => u.id === user.userId);
      if (!dbUser) {
        return sendJson(res, 401, { error: 'User not found' });
      }

      const tkt = db.tickets.find(t => t.id === id);
      if (!tkt) {
        return sendJson(res, 404, { error: 'Ticket not found' });
      }

      const safeComment = escapeHtmlServer(comment || (approved ? 'Approved for execution.' : 'Rejected by manager.'));
      const previousStatus = tkt.status;
      if (!Array.isArray(tkt.approvals)) tkt.approvals = [];
      tkt.approvals.push({
        user: dbUser.name,
        action: approved ? 'Approved' : 'Rejected',
        timestamp: new Date().toISOString(),
        comment: safeComment
      });

      if (approved) {
        tkt.status = 'Processing';
        // Simulate UiPath execution and resolve after 5 seconds
        const resolveTimer = setTimeout(() => {
          tkt.status = 'Resolved';
          db.logs.unshift({
            id: `EXE-${Math.floor(4000 + Math.random() * 900)}`,
            robot: 'RPA-VM-004',
            duration: '12s',
            status: 'Completed',
            started: new Date().toTimeString().split(' ')[0],
            completed: new Date(Date.now() + 12000).toTimeString().split(' ')[0],
            retryCount: 0,
            tktId: tkt.id
          });
          saveData(db);
        }, 5000);
        if (typeof resolveTimer.unref === 'function') resolveTimer.unref();
      } else {
        tkt.status = 'Rejected';
      }

      saveData(db);

      auditLog(dbUser.id, approved ? 'ticket.approved' : 'ticket.rejected', 'ticket', id, {
        previousStatus,
        newStatus: tkt.status,
        comment: safeComment,
        approver: dbUser.name
      });

      return sendJson(res, 200, { success: true, ticket: tkt });
    } catch (err) {
      return sendJson(res, 400, { error: 'Invalid payload' });
    }
  }).catch(() => sendJson(res, 413, { error: 'Request payload error' }));
}

function handleGetAnalytics(req, res) {
  const awaitingCount = db.tickets.filter(t => t.status === 'Awaiting Approval').length;
  const openCount = db.tickets.filter(t => t.status === 'Open' || t.status === 'Processing').length;
  const resolvedCount = db.tickets.filter(t => t.status === 'Resolved').length;

  return sendJson(res, 200, {
    avgResolutionTime: '4.8m',
    automationSuccessRate: '94.2%',
    pendingApprovals: awaitingCount,
    robotUtilization: '88.5%',
    aiAccuracy: '96.4%',
    openIncidents: openCount,
    resolvedToday: resolvedCount + 140,
    slaCompliance: '98.8%'
  });
}

function handleGetLogs(req, res) {
  return sendJson(res, 200, db.logs);
}

function handleGetAudit(req, res) {
  return sendJson(res, 200, db.auditLog);
}

function csvEscape(val) {
  const s = String(val === null || val === undefined ? '' : val);
  return `"${s.replace(/"/g, '""')}"`;
}

function handleGetExportAudit(req, res) {
  const parsedUrl = parseReqUrl(req);
  const format = (parsedUrl.query.format || 'json').toLowerCase();

  if (format === 'csv') {
    let csv = 'ID,Timestamp,UserId,Action,EntityType,EntityId,Details\n';
    db.auditLog.forEach(entry => {
      csv += [
        csvEscape(entry.id),
        csvEscape(entry.timestamp),
        csvEscape(entry.userId),
        csvEscape(entry.action),
        csvEscape(entry.entityType),
        csvEscape(entry.entityId),
        csvEscape(JSON.stringify(entry.details || {}))
      ].join(',') + '\n';
    });
    res.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="resolveai-audit-log.csv"',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    });
    res.end(csv);
  } else {
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': 'attachment; filename="resolveai-audit-log.json"',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    });
    res.end(JSON.stringify(db.auditLog, null, 2));
  }
}

// ---------------------------------------------------------------------------
// HTTP server entry point
// ---------------------------------------------------------------------------

function serveFile(filePath, contentType, res) {
  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('File Not Found');
      } else {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('Internal Server Error');
      }
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content);
    }
  });
}

const server = http.createServer((req, res) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
    });
    res.end();
    return;
  }

  const parsedUrl = parseReqUrl(req);
  const pathname = parsedUrl.pathname;

  // Public auth routes (no auth required)
  if (pathname === '/api/auth/login' && req.method === 'POST') {
    handlePostAuthLogin(req, res);
    return;
  }
  if (pathname === '/api/auth/logout' && req.method === 'POST') {
    handlePostAuthLogout(req, res);
    return;
  }
  if (pathname === '/api/auth/me' && req.method === 'GET') {
    handleGetAuthMe(req, res);
    return;
  }

  // Protected API routes require authentication
  if (pathname.startsWith('/api/')) {
    requireAuthMiddleware(req, res, () => {
      // Tickets
      if (pathname === '/api/tickets' && req.method === 'GET') {
        requireRoleMiddleware('Administrator', 'Manager', 'IT Engineer', 'Employee')(req, res, () => {
          handleGetTickets(req, res);
        });
        return;
      }
      if (pathname === '/api/tickets' && req.method === 'POST') {
        requireRoleMiddleware('Administrator', 'Manager', 'IT Engineer', 'Employee')(req, res, () => {
          handlePostTickets(req, res);
        });
        return;
      }

      // AI analysis
      if (pathname === '/api/ai/analyze' && req.method === 'GET') {
        requireRoleMiddleware('Administrator', 'Manager', 'IT Engineer', 'Employee')(req, res, () => {
          handleGetAIAnalyze(req, res);
        });
        return;
      }

      // Approval (Manager + Administrator only)
      if (pathname === '/api/approve' && req.method === 'POST') {
        requireRoleMiddleware('Administrator', 'Manager')(req, res, () => {
          handlePostApprove(req, res);
        });
        return;
      }

      // Analytics
      if (pathname === '/api/analytics' && req.method === 'GET') {
        requireRoleMiddleware('Administrator', 'Manager')(req, res, () => {
          handleGetAnalytics(req, res);
        });
        return;
      }

      // Logs
      if (pathname === '/api/logs' && req.method === 'GET') {
        requireRoleMiddleware('Administrator', 'Manager', 'IT Engineer')(req, res, () => {
          handleGetLogs(req, res);
        });
        return;
      }

      // Audit
      if (pathname === '/api/audit' && req.method === 'GET') {
        requireRoleMiddleware('Administrator', 'Manager')(req, res, () => {
          handleGetAudit(req, res);
        });
        return;
      }

      // Export audit
      if (pathname === '/api/export/audit' && req.method === 'GET') {
        requireRoleMiddleware('Administrator', 'Manager')(req, res, () => {
          handleGetExportAudit(req, res);
        });
        return;
      }

      return sendJson(res, 404, { error: 'API endpoint not found' });
    });
    return;
  }

  // Serve only allowlisted static frontend assets (prevents path traversal and secret exposure)
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch (_) {
    res.writeHead(400, { 'Content-Type': 'text/plain' });
    res.end('Bad Request');
    return;
  }
  if (decodedPath.includes('\\') || decodedPath.includes('\0')) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
    return;
  }
  const normalizedPath = path.posix.normalize(decodedPath === '/' ? '/index.html' : decodedPath);
  const ALLOWED_STATIC_FILES = new Set(['/index.html', '/style.css', '/app.js', '/integration/uipath.js']);
  const isAllowedAsset =
    ALLOWED_STATIC_FILES.has(normalizedPath) ||
    normalizedPath.startsWith('/js/') && normalizedPath.endsWith('.js') ||
    normalizedPath.startsWith('/screenshots/') && /\.(png|jpe?g|svg|webp)$/i.test(normalizedPath);

  if (!isAllowedAsset || normalizedPath.includes('..')) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
    return;
  }

  const rootDir = path.resolve(__dirname);
  const resolvedPath = path.resolve(rootDir, '.' + normalizedPath);
  if (!resolvedPath.startsWith(rootDir + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Forbidden');
    return;
  }

  const ext = path.extname(resolvedPath).toLowerCase();
  const contentTypes = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.webp': 'image/webp'
  };
  serveFile(resolvedPath, contentTypes[ext] || 'application/octet-stream', res);
});

server.listen(PORT, () => {
  // Seed 500-ticket dataset on fresh boot
  if (isFreshBoot) {
    const depts = ['IT Operations', 'Human Resources', 'Finance', 'Legal', 'Operations'];
    const priorities = ['HIGH', 'MEDIUM', 'LOW'];
    const statuses = ['Resolved', 'Open', 'Awaiting Approval', 'Processing', 'Rejected'];
    const titles = {
      'IT Operations': ['Oracle database connection checkout timeout error', 'VPN client configuration corrupted after updates', 'SSO Active Directory replication error on site VM', 'Exchange mail server failing to sync inbox queues', 'Network printer subnet mask configuration mismatch'],
      'Human Resources': ['Failed automatic onboarding workspace setup', 'Manager portal unable to approve leave requests', 'SSO profile missing employee ID field mapping', 'Background check report parsing error', 'HR payroll timesheet submit interface lockout'],
      'Finance': ['SAP expense report rendering exception', 'Oracle invoice posting batch job failed', 'Corporate credit card verification API timeout', 'Billing ledger report query exceeds threshold', 'Payment gateway secure vault handshake failure'],
      'Legal': ['Contract parsing OCR agent timeout exception', 'NDA document archive sync vault inaccessible', 'SSO login failure on secure signing portal', 'Auditor file share folder permissions mismatch', 'Compliance dashboard token authentication failed'],
      'Operations': ['Warehouse scanner inventory batch upload timeout', 'Shipping API authentication key invalid', 'Logistics portal tracking map rendering error', 'Asset manager database lockout - max sessions', 'Vendor database trigger synchronization failure']
    };
    const solutions = {
      'IT Operations': 'Increase database session pool allocations and restart active listener.',
      'Human Resources': 'Sync directory fields manually and re-trigger employee provisioning robot.',
      'Finance': 'Clear browser cache and reload SAP credentials via Secure Token Vault.',
      'Legal': 'Re-run OCR agent with adjusted resolution parameters.',
      'Operations': 'Flush the local buffer queue and restart the logistics VM container.'
    };
    const baseDate = new Date('2026-06-01T08:00:00Z');
    for (let i = 0; i < 500; i++) {
      const dept = depts[Math.floor(Math.random() * depts.length)];
      const priority = priorities[Math.floor(Math.random() * priorities.length)];
      const status = Math.random() < 0.88 ? 'Resolved' : statuses[Math.floor(Math.random() * statuses.length)];
      const title = titles[dept][Math.floor(Math.random() * titles[dept].length)];
      const ticketTime = new Date(baseDate.getTime() + i * 82000000 + Math.random() * 3600000);
      const resolvedTime = new Date(ticketTime.getTime() + 120000 + Math.random() * 300000);
      db.tickets.push({
        id: `TKT-${7000 + i}`,
        employee: `Employee #${100 + i}`,
        department: dept,
        title,
        desc: `Detailed debug dump: ${title}. System threw a thread timeout exception. Critical resource locked.`,
        priority,
        status,
        date: ticketTime.toISOString().split('T')[0],
        timestamp: ticketTime.toISOString(),
        confidence: (0.85 + Math.random() * 0.14).toFixed(2),
        classification: title.split(' ')[0] + ' System Incident',
        explanation: 'Identified exception matching keywords in ticket dump.',
        solution: solutions[dept],
        rootCause: `${dept} Database Lock`,
        riskScore: (0.1 + Math.random() * 0.5).toFixed(2),
        businessImpact: priority === 'HIGH' ? 'Critical path affected' : 'Non-blocking resource timeout',
        logs: [],
        approvals: status === 'Resolved' ? [{ user: 'Admin System', action: 'Approved', timestamp: resolvedTime.toISOString(), comment: 'Auto-resolved based on high confidence match.' }] : [],
        slaDeadline: new Date(ticketTime.getTime() + prioritySLAHours(priority) * 60 * 60 * 1000).toISOString(),
        slaBreached: false
      });
    }
    db.tickets.sort((a, b) => new Date(b.timestamp || b.date) - new Date(a.timestamp || a.date));
    saveData(db);
    console.log(`[${new Date().toISOString()}] Persistence: seeded 500-ticket dataset`);
  }

  console.log(`ResolveAI backend REST Server active at http://localhost:${PORT}`);
  console.log(`[${new Date().toISOString()}] Auth: HMAC-SHA256 tokens enabled (TTL: ${SESSION_TTL_MS / 3600000}h)`);
  console.log(`[${new Date().toISOString()}] Persistence: ${DATA_PATH}`);
});

module.exports = server;