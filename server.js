const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = 3000;

// ================= IN-MEMORY DATA STORE =================
let tickets = [
  { id: 'TKT-7821', employee: 'Alice Vance', department: 'IT Operations', title: 'Oracle Database Connection Timeout', desc: 'Queries taking >30s causing application crash.', priority: 'HIGH', status: 'Resolved', date: '2026-06-30', confidence: 0.98, classification: 'Database Error', explanation: 'Identified connection pool exhaustion in production DB config.', solution: 'Increase connection pool limits and reset session limits.', rootCause: 'DB Session Leaks', riskScore: 0.25, businessImpact: 'High - affects main transaction pipeline.', logs: [], approvals: [{ user: 'Admin System', action: 'Approved', timestamp: '2026-06-30T02:14:02Z' }] },
  { id: 'TKT-7822', employee: 'Bob Vance', department: 'Human Resources', title: 'Onboarding access provisioning failed', desc: 'Maestro robot threw SSO registration timeout.', priority: 'MEDIUM', status: 'Open', date: '2026-06-30', confidence: 0.91, classification: 'SSO Identity Provisioning', explanation: 'SSO registration timed out due to service principal replication lag.', solution: 'Trigger Active Directory replication manual sync.', rootCause: 'AD Replication Delay', riskScore: 0.15, businessImpact: 'Low - new hire cannot log in until resolved.', logs: [], approvals: [] },
  { id: 'TKT-7823', employee: 'Charlie Cox', department: 'Finance', title: 'SAP Payroll module login failure', desc: 'Employee locked out due to multiple invalid attempts.', priority: 'HIGH', status: 'Awaiting Approval', date: '2026-06-30', confidence: 0.95, classification: 'Access Lockout', explanation: 'Security locked out account due to 5 consecutive failed passwords.', solution: 'Unlock account and dispatch credentials via secure vault link.', rootCause: 'Credential Lockout', riskScore: 0.45, businessImpact: 'Medium - salary generation review pending.', logs: [], approvals: [] },
  { id: 'TKT-7824', employee: 'Diana Prince', department: 'Sales', title: 'CRM pipeline report export failing', desc: 'Timeout exception during CSV rendering.', priority: 'LOW', status: 'Resolved', date: '2026-06-29', confidence: 0.89, classification: 'Application Error', explanation: 'Out of memory during large data export render.', solution: 'Allocate additional worker thread and page results.', rootCause: 'Memory Leak', riskScore: 0.10, businessImpact: 'Low - report can be exported manually by admin.', logs: [], approvals: [{ user: 'System Auto-Resolve', action: 'Resolved', timestamp: '2026-06-29T18:14:02Z' }] }
];

let logs = [
  { id: 'EXE-4901', robot: 'RPA-VM-004', duration: '14.2s', status: 'Completed', started: '10:14:02', completed: '10:14:16', retryCount: 0, tktId: 'TKT-7821' },
  { id: 'EXE-4902', robot: 'RPA-VM-007', duration: '22.8s', status: 'Completed', started: '10:22:15', completed: '10:22:38', retryCount: 1, tktId: 'TKT-7824' }
];

// Tracks real-time active pipelines
let activePipelines = {};

// ================= ROUTE CONTROLLERS =================
function handleGetTickets(req, res) {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(tickets));
}

function handlePostTickets(req, res) {
  let body = '';
  req.on('data', chunk => { body += chunk; });
  req.on('end', () => {
    try {
      const data = JSON.parse(body);
      const newTkt = {
        id: `TKT-${Math.floor(1000 + Math.random() * 9000)}`,
        employee: data.employee || 'Jane Smith',
        department: data.department || 'IT Operations',
        title: data.title || 'New Incident',
        desc: data.desc || '',
        priority: 'PENDING',
        status: 'Processing',
        date: new Date().toISOString().split('T')[0],
        confidence: 0.94,
        classification: 'Auto Triaging',
        explanation: 'AI pipeline evaluating ticket semantics...',
        solution: 'Evaluating potential remediation...',
        rootCause: 'Analyzing logs...',
        riskScore: 0.35,
        businessImpact: 'Awaiting Impact Evaluation...',
        logs: [],
        approvals: []
      };

      tickets.unshift(newTkt);

      // Initialize real-time pipeline state
      activePipelines[newTkt.id] = {
        currentStep: 0,
        steps: [
          { name: 'Ticket Received', status: 'completed', time: new Date().toISOString(), val: 'OK', explanation: 'Incident ingested successfully.' },
          { name: 'Classification Agent', status: 'active', time: '', val: '-', explanation: 'Evaluating ticket text using NLP model...' },
          { name: 'Priority Agent', status: 'pending', time: '', val: '-', explanation: 'Awaiting impact evaluation...' },
          { name: 'Knowledge Base Agent', status: 'pending', time: '', val: '-', explanation: 'Awaiting KB indexing...' },
          { name: 'Automation Recommendation', status: 'pending', time: '', val: '-', explanation: 'Checking RPA feasibility...' },
          { name: 'Human Approval Decision', status: 'pending', time: '', val: '-', explanation: 'Determining verification rules...' }
        ]
      };

      // Simulate backend pipeline progression
      simulatePipeline(newTkt.id);

      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(newTkt));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid JSON request payload' }));
    }
  });
}

function simulatePipeline(tktId) {
  const pipeline = activePipelines[tktId];
  if (!pipeline) return;

  const stepsTimer = [
    { idx: 1, val: 'RPA Setup Required', explanation: 'Categorized incident under virtual machine provisioning.', wait: 1200 },
    { idx: 2, val: 'HIGH', explanation: 'Classified high priority due to critical systems blockage.', wait: 1200 },
    { idx: 3, val: 'KB-8821 Match', explanation: 'Matched VM setup instructions in KB repository.', wait: 1200 },
    { idx: 4, val: 'UiPath-VM-Orch', explanation: 'Recommended launching VM provisioning maestro workflow.', wait: 1200 },
    { idx: 5, val: 'Awaiting Approval', explanation: 'Assigned manager review task to authorize robot dispatch.', wait: 1200 }
  ];

  stepsTimer.forEach(s => {
    setTimeout(() => {
      const p = activePipelines[tktId];
      if (!p) return;

      p.steps[s.idx].status = 'completed';
      p.steps[s.idx].time = new Date().toISOString();
      p.steps[s.idx].val = s.val;
      p.steps[s.idx].explanation = s.explanation;

      if (s.idx < p.steps.length - 1) {
        p.steps[s.idx + 1].status = 'active';
      }

      // Update ticket entry
      const tkt = tickets.find(t => t.id === tktId);
      if (tkt) {
        if (s.idx === 1) tkt.classification = s.val;
        if (s.idx === 2) tkt.priority = s.val;
        if (s.idx === 4) {
          tkt.solution = 'Run UiPath VM Provisioning Robot.';
          tkt.rootCause = 'Lack of Sandbox Allocation';
          tkt.businessImpact = 'High - blocks developer sandbox operations.';
        }
        if (s.idx === 5) {
          tkt.status = 'Awaiting Approval';
        }
      }
    }, s.wait * s.idx);
  });
}

function handleGetAIAnalyze(req, res) {
  const reqUrl = url.parse(req.url, true);
  const tktId = reqUrl.query.id;
  const pipeline = activePipelines[tktId];

  if (pipeline) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(pipeline));
  } else {
    // Return mock fallback pipeline
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      steps: [
        { name: 'Ticket Received', status: 'completed', time: new Date().toISOString(), val: 'OK', explanation: 'Incident ingested.' },
        { name: 'Classification Agent', status: 'completed', time: new Date().toISOString(), val: 'Database Error', explanation: 'Classified via LLM classifier.' },
        { name: 'Priority Agent', status: 'completed', time: new Date().toISOString(), val: 'HIGH', explanation: 'Priority inferred High.' },
        { name: 'Knowledge Base Agent', status: 'completed', time: new Date().toISOString(), val: 'KB-142', explanation: 'Matched historical resolutions.' },
        { name: 'Automation Recommendation', status: 'completed', time: new Date().toISOString(), val: 'RPA Recommended', explanation: 'Feasible for VM Automation.' },
        { name: 'Human Approval Decision', status: 'completed', time: new Date().toISOString(), val: 'Approved', explanation: 'Manager approval verified.' }
      ]
    }));
  }
}

function handlePostApprove(req, res) {
  let body = '';
  req.on('data', chunk => { body += chunk; });
  req.on('end', () => {
    try {
      const data = JSON.parse(body);
      const { id, approved, comment } = data;
      const tkt = tickets.find(t => t.id === id);

      if (!tkt) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Ticket not found' }));
        return;
      }

      tkt.approvals.push({
        user: 'John Doe (IT Manager)',
        action: approved ? 'Approved' : 'Rejected',
        timestamp: new Date().toISOString(),
        comment: comment || 'Approved for RPA VM launch.'
      });

      if (approved) {
        tkt.status = 'Processing';
        // Simulate UiPath execution and resolve after 5 seconds
        setTimeout(() => {
          tkt.status = 'Resolved';
          logs.unshift({
            id: `EXE-${Math.floor(4000 + Math.random() * 900)}`,
            robot: 'RPA-VM-004',
            duration: '12s',
            status: 'Completed',
            started: new Date().toTimeString().split(' ')[0],
            completed: new Date(Date.now() + 12000).toTimeString().split(' ')[0],
            retryCount: 0,
            tktId: tkt.id
          });
        }, 5000);
      } else {
        tkt.status = 'Rejected';
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: true, ticket: tkt }));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid payload' }));
    }
  });
}

function handleGetAnalytics(req, res) {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({
    avgResolutionTime: '4.8m',
    automationSuccessRate: '94.2%',
    pendingApprovals: tickets.filter(t => t.status === 'Awaiting Approval').length,
    robotUtilization: '88.5%',
    aiAccuracy: '96.4%',
    openIncidents: tickets.filter(t => t.status === 'Open' || t.status === 'Awaiting Approval' || t.status === 'Processing').length,
    resolvedToday: tickets.filter(t => t.status === 'Resolved').length + 140,
    slaCompliance: '98.8%'
  }));
}

function handleGetLogs(req, res) {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(logs));
}

// ================= FILE SERVER =================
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

// ================= HTTP SERVER ENTRY POINT =================
const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;

  // REST API Routes
  if (pathname === '/api/tickets' && req.method === 'GET') {
    handleGetTickets(req, res);
  } else if (pathname === '/api/tickets' && req.method === 'POST') {
    handlePostTickets(req, res);
  } else if (pathname === '/api/ai/analyze' && req.method === 'GET') {
    handleGetAIAnalyze(req, res);
  } else if (pathname === '/api/approve' && req.method === 'POST') {
    handlePostApprove(req, res);
  } else if (pathname === '/api/analytics' && req.method === 'GET') {
    handleGetAnalytics(req, res);
  } else if (pathname === '/api/logs' && req.method === 'GET') {
    handleGetLogs(req, res);
  } else {
    // Serve Static Files
    let localPath = pathname;
    if (pathname === '/' || pathname === '/index.html') {
      localPath = '/index.html';
    }

    const ext = path.extname(localPath);
    let contentType = 'text/html';
    if (ext === '.css') contentType = 'text/css';
    if (ext === '.js') contentType = 'application/javascript';
    if (ext === '.png') contentType = 'image/png';
    if (ext === '.jpg') contentType = 'image/jpeg';
    if (ext === '.svg') contentType = 'image/svg+xml';

    serveFile(path.join(__dirname, localPath), contentType, res);
  }
});

server.listen(PORT, () => {
  console.log(`ResolveAI backend REST Server active at http://localhost:${PORT}`);
});
