// In-memory simulation stores for offline fallback operations
window.offlinePipelines = {};

window.fetchTickets = async function() {
  try {
    const res = await fetch('/api/tickets');
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("REST Server offline, using local memory database.");
  }
  return window.state.tickets;
};

window.createTicket = async function(ticketData) {
  try {
    const res = await fetch('/api/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ticketData)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("REST Server offline, simulating ticket creation locally.");
  }

  // Local Offline Simulation
  const newTkt = {
    id: `TKT-${Math.floor(1000 + Math.random() * 9000)}`,
    employee: ticketData.employee || 'Jane Smith',
    department: ticketData.department || 'IT Operations',
    title: ticketData.title || 'New Incident',
    desc: ticketData.desc || '',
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

  window.state.tickets.unshift(newTkt);

  window.offlinePipelines[newTkt.id] = {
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

  // Simulate local pipeline
  let stepIdx = 1;
  const stepConfigs = [
    { val: 'RPA Setup Required', explanation: 'Categorized incident under virtual machine provisioning.' },
    { val: 'HIGH', explanation: 'Classified high priority due to critical systems blockage.' },
    { val: 'KB-8821 Match', explanation: 'Matched VM setup instructions in KB repository.' },
    { val: 'UiPath-VM-Orch', explanation: 'Recommended launching VM provisioning maestro workflow.' },
    { val: 'Awaiting Approval', explanation: 'Assigned manager review task to authorize robot dispatch.' }
  ];

  const interval = setInterval(() => {
    const pipe = window.offlinePipelines[newTkt.id];
    if (!pipe || stepIdx > 5) {
      clearInterval(interval);
      return;
    }

    pipe.steps[stepIdx].status = 'completed';
    pipe.steps[stepIdx].time = new Date().toISOString();
    pipe.steps[stepIdx].val = stepConfigs[stepIdx - 1].val;
    pipe.steps[stepIdx].explanation = stepConfigs[stepIdx - 1].explanation;

    if (stepIdx < pipe.steps.length - 1) {
      pipe.steps[stepIdx + 1].status = 'active';
    }

    if (stepIdx === 1) newTkt.classification = stepConfigs[0].val;
    if (stepIdx === 2) newTkt.priority = stepConfigs[1].val;
    if (stepIdx === 4) {
      newTkt.solution = 'Run UiPath VM Provisioning Robot.';
      newTkt.rootCause = 'Lack of Sandbox Allocation';
      newTkt.businessImpact = 'High - blocks developer sandbox operations.';
    }
    if (stepIdx === 5) {
      newTkt.status = 'Awaiting Approval';
    }

    stepIdx++;
  }, 1000);

  return newTkt;
};

window.fetchAIAnalysis = async function(ticketId) {
  try {
    const res = await fetch(`/api/ai/analyze?id=${ticketId}`);
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("REST Server offline, querying local pipeline store.");
  }

  const localPipe = window.offlinePipelines[ticketId];
  if (localPipe) return localPipe;

  // Fallback default mock pipeline
  return {
    steps: [
      { name: 'Ticket Received', status: 'completed', time: new Date().toISOString(), val: 'OK', explanation: 'Incident ingested.' },
      { name: 'Classification Agent', status: 'completed', time: new Date().toISOString(), val: 'Database Error', explanation: 'Classified via LLM classifier.' },
      { name: 'Priority Agent', status: 'completed', time: new Date().toISOString(), val: 'HIGH', explanation: 'Priority inferred High.' },
      { name: 'Knowledge Base Agent', status: 'completed', time: new Date().toISOString(), val: 'KB-142', explanation: 'Matched historical resolutions.' },
      { name: 'Automation Recommendation', status: 'completed', time: new Date().toISOString(), val: 'RPA Recommended', explanation: 'Feasible for VM Automation.' },
      { name: 'Human Approval Decision', status: 'completed', time: new Date().toISOString(), val: 'Approved', explanation: 'Manager approval verified.' }
    ]
  };
};

window.approveTicket = async function(id, approved, comment) {
  try {
    const res = await fetch('/api/approve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, approved, comment })
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("REST Server offline, performing approval local action.");
  }

  // Local Offline Simulation
  const tkt = window.state.tickets.find(t => t.id === id);
  if (tkt) {
    tkt.approvals.push({
      user: 'John Doe (IT Manager)',
      action: approved ? 'Approved' : 'Rejected',
      timestamp: new Date().toISOString(),
      comment: comment || 'Approved for RPA VM launch.'
    });

    if (approved) {
      tkt.status = 'Processing';
      setTimeout(() => {
        tkt.status = 'Resolved';
        window.state.logs.unshift({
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
  }
  return { success: true };
};

window.fetchAnalytics = async function() {
  try {
    const res = await fetch('/api/analytics');
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("REST Server offline, calculating metrics locally.");
  }

  return {
    avgResolutionTime: '4.8m',
    automationSuccessRate: '94.2%',
    pendingApprovals: window.state.tickets.filter(t => t.status === 'Awaiting Approval').length,
    robotUtilization: '88.5%',
    aiAccuracy: '96.4%',
    openIncidents: window.state.tickets.filter(t => t.status === 'Open' || t.status === 'Awaiting Approval' || t.status === 'Processing').length,
    resolvedToday: window.state.tickets.filter(t => t.status === 'Resolved').length + 140,
    slaCompliance: '98.8%'
  };
};

window.fetchLogs = async function() {
  try {
    const res = await fetch('/api/logs');
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("REST Server offline, retrieving logs locally.");
  }
  return window.state.logs;
};
