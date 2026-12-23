// Declared globally
window.state = {
  theme: 'light',
  isLoggedIn: false,
  authToken: null,
  currentUser: null,
  userRole: null,
  tickets: [
    { id: 'TKT-7821', employee: 'Alice Vance', department: 'IT Operations', title: 'Oracle Database Connection Timeout', desc: 'Queries taking >30s causing application crash.', priority: 'HIGH', status: 'Resolved', date: '2026-06-30', confidence: 0.98, classification: 'Database Error', explanation: 'Identified connection pool exhaustion in production DB config.', solution: 'Increase connection pool limits and reset session limits.', rootCause: 'DB Session Leaks', riskScore: 0.25, businessImpact: 'High - affects main transaction pipeline.', logs: [], approvals: [{ user: 'Admin System', action: 'Approved', timestamp: '2026-06-30T02:14:02Z' }] },
    { id: 'TKT-7822', employee: 'Bob Vance', department: 'Human Resources', title: 'Onboarding access provisioning failed', desc: 'Maestro robot threw SSO registration timeout.', priority: 'MEDIUM', status: 'Open', date: '2026-06-30', confidence: 0.91, classification: 'SSO Identity Provisioning', explanation: 'SSO registration timed out due to service principal replication lag.', solution: 'Trigger Active Directory replication manual sync.', rootCause: 'AD Replication Delay', riskScore: 0.15, businessImpact: 'Low - new hire cannot log in until resolved.', logs: [], approvals: [] },
    { id: 'TKT-7823', employee: 'Charlie Cox', department: 'Finance', title: 'SAP Payroll module login failure', desc: 'Employee locked out due to multiple invalid attempts.', priority: 'HIGH', status: 'Awaiting Approval', date: '2026-06-30', confidence: 0.95, classification: 'Access Lockout', explanation: 'Security locked out account due to 5 consecutive failed passwords.', solution: 'Unlock account and dispatch credentials via secure vault link.', rootCause: 'Credential Lockout', riskScore: 0.45, businessImpact: 'Medium - salary generation review pending.', logs: [], approvals: [] },
    { id: 'TKT-7824', employee: 'Diana Prince', department: 'Sales', title: 'CRM pipeline report export failing', desc: 'Timeout exception during CSV rendering.', priority: 'LOW', status: 'Resolved', date: '2026-06-29', confidence: 0.89, classification: 'Application Error', explanation: 'Out of memory during large data export render.', solution: 'Allocate additional worker thread and page results.', rootCause: 'Memory Leak', riskScore: 0.10, businessImpact: 'Low - report can be exported manually by admin.', logs: [], approvals: [{ user: 'System Auto-Resolve', action: 'Resolved', timestamp: '2026-06-29T18:14:02Z' }] }
  ],
  logs: [
    { id: 'EXE-4901', robot: 'RPA-VM-004', duration: '14.2s', status: 'Completed', started: '10:14:02', completed: '10:14:16', retryCount: 0, tktId: 'TKT-7821' },
    { id: 'EXE-4902', robot: 'RPA-VM-007', duration: '22.8s', status: 'Completed', started: '10:22:15', completed: '10:22:38', retryCount: 1, tktId: 'TKT-7824' }
  ],
  notifications: [
    { id: 1, message: 'AI triaged TKT-7823. Requesting manager approval.', time: '10:15 AM', type: 'warning' },
    { id: 2, message: 'UiPath robot vm-dev-cluster completed provisioning sandbox.', time: '10:14 AM', type: 'success' }
  ],
  activeTicket: null,
  currentView: 'landing',
  charts: {},
  settings: {
    openaiKey: '••••••••••••••••••••••••••••••••••••',
    uipathConfig: 'maestro-cloud-prod',
    emailNotification: true,
    darkMode: false
  }
};