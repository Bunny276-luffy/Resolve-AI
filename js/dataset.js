// ================= REALISTIC TICKET DATABASE GENERATOR =================
window.generateTicketsDataset = function() {
  const depts = ['IT Operations', 'Human Resources', 'Finance', 'Legal', 'Operations'];
  const priorities = ['HIGH', 'MEDIUM', 'LOW'];
  const statuses = ['Resolved', 'Open', 'Awaiting Approval', 'Processing', 'Rejected'];

  const titles = {
    'IT Operations': [
      'Oracle database connection checkout timeout error',
      'VPN client configuration corrupted after updates',
      'SSO Active Directory replication error on site VM',
      'Exchange mail server failing to sync inbox queues',
      'Network printer subnet mask configuration mismatch'
    ],
    'Human Resources': [
      'Failed automatic onboarding workspace setup',
      'Manager portal unable to approve leave requests',
      'SSO profile missing employee ID field mapping',
      'Background check report parsing error',
      'HR payroll timesheet submit interface lockout'
    ],
    'Finance': [
      'SAP expense report rendering exception',
      'Oracle invoice posting batch job failed',
      'Corporate credit card verification API timeout',
      'Billing ledger report query exceeds threshold',
      'Payment gateway secure vault handshake failure'
    ],
    'Legal': [
      'Contract parsing OCR agent timeout exception',
      'NDA document archive sync vault inaccessible',
      'SSO login failure on secure signing portal',
      'Auditor file share folder permissions mismatch',
      'Compliance dashboard token authentication failed'
    ],
    'Operations': [
      'Warehouse scanner inventory batch upload timeout',
      'Shipping API authentication key invalid',
      'Logistics portal tracking map rendering error',
      'Asset manager database lockout - max sessions',
      'Vendor database trigger synchronization failure'
    ]
  };

  const solutions = {
    'IT Operations': 'Increase database session pool allocations and restart active listener.',
    'Human Resources': 'Sync directory fields manually and re-trigger employee provisioning robot.',
    'Finance': 'Clear browser cache and reload SAP credentials via Secure Token Vault.',
    'Legal': 'Re-run OCR agent with adjusted resolution parameters.',
    'Operations': 'Flush the local buffer queue and restart the logistics VM container.'
  };

  const db = [];
  const baseDate = new Date('2026-06-01T08:00:00Z');

  for (let i = 0; i < 500; i++) {
    const dept = depts[Math.floor(Math.random() * depts.length)];
    const priority = priorities[Math.floor(Math.random() * priorities.length)];
    // Mostly resolved (90%) for realistic ROI stats
    const status = Math.random() < 0.88 ? 'Resolved' : statuses[Math.floor(Math.random() * statuses.length)];
    const titleList = titles[dept];
    const title = titleList[Math.floor(Math.random() * titleList.length)];
    
    // Add random offsets to generate realistic times
    const ticketTime = new Date(baseDate.getTime() + i * 82000000 + Math.random() * 3600000);
    const resolvedTime = new Date(ticketTime.getTime() + 120000 + Math.random() * 300000);

    const wkfId = `WKF-${Math.floor(100000 + Math.random() * 900000)}`;
    const caseId = `CASE-${Math.floor(200000 + Math.random() * 800000)}`;
    const execId = `EXE-${Math.floor(300000 + Math.random() * 700000)}`;
    const robotId = `ROB-${Math.floor(10 + Math.random() * 89)}`;

    db.push({
      id: `TKT-${7000 + i}`,
      employee: `Employee #${100 + i}`,
      department: dept,
      title: title,
      desc: `Detailed debug dump: ${title}. System threw a thread timeout exception. Critical resource locked.`,
      priority: priority,
      status: status,
      date: ticketTime.toISOString().split('T')[0],
      timestamp: ticketTime.toISOString(),
      confidence: (0.85 + Math.random() * 0.14).toFixed(2),
      classification: title.split(' ')[0] + ' System Incident',
      explanation: `Identified exception matching keywords in ticket dump.`,
      solution: solutions[dept],
      rootCause: `${dept} Database Lock`,
      riskScore: (0.1 + Math.random() * 0.5).toFixed(2),
      businessImpact: priority === 'HIGH' ? 'Critical path affected' : 'Non-blocking resource timeout',
      
      // Maestro Upgraded fields
      workflowId: wkfId,
      caseId: caseId,
      executionId: execId,
      robotId: robotId,
      startTime: ticketTime.toISOString(),
      endTime: status === 'Resolved' ? resolvedTime.toISOString() : null,
      retryCount: Math.random() < 0.05 ? 1 : 0,
      robotStatus: status === 'Resolved' ? 'Completed' : (status === 'Processing' ? 'Running' : 'Suspended'),
      currentStage: status === 'Resolved' ? 'Completed' : (status === 'Awaiting Approval' ? 'Human Approval' : 'Intake'),
      
      approvals: status === 'Resolved' ? [{ user: 'Admin System', action: 'Approved', timestamp: resolvedTime.toISOString(), comment: 'Auto-resolved based on high confidence match.' }] : []
    });
  }

  // Sort descending by date
  db.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  return db;
};
