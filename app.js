// Expose handlers globally
window.navigate = navigate;
window.login = login;
window.logout = logout;
window.startDemoWorkflow = startDemoWorkflow;
window.viewTicketFlow = viewTicketFlow;
window.switchSettingsSection = switchSettingsSection;
window.exportReport = exportReport;
window.exportAudit = exportAudit;
window.nextPage = nextPage;
window.prevPage = prevPage;
window.simulateRobotFailure = simulateRobotFailure;
window.startHackathonDemo = startHackathonDemo;

// State management additions
window.state.currentPage = 1;
window.state.pageSize = 10;

// ================= ROUTING & VIEW CONTROLLER =================
async function navigate(viewName) {
  window.state.currentView = viewName;

  // Close details modal if open
  const modal = document.getElementById('incident-details-modal');
  if (modal) modal.style.display = 'none';

  // Hide all pages
  document.querySelectorAll('.page').forEach(page => {
    page.classList.remove('active');
  });

  // Show target page
  const targetPage = document.getElementById(`${viewName}-page`);
  if (targetPage) {
    targetPage.classList.add('active');
  }

  // Update layouts based on viewport constraints
  const body = document.body;
  if (viewName === 'landing' || viewName === 'login') {
    body.classList.add('full-page-mode');
  } else {
    body.classList.remove('full-page-mode');
    if (!window.state.isLoggedIn) {
      navigate('login');
      return;
    }
  }

  // Update Active Sidebar Item
  document.querySelectorAll('.sidebar-menu .menu-item').forEach(item => {
    item.classList.remove('active');
  });
  const activeMenuItem = document.getElementById(`menu-${viewName}`);
  if (activeMenuItem) {
    activeMenuItem.classList.add('active');
  }

  // Handle specific roles visibility overrides
  applyRoleVisibilityRules();

  // View Specific Data Handlers
  if (viewName === 'dashboard') {
    window.renderTableSkeletons('incidents-table-body', 7, 3);
    await refreshDashboard();
  } else if (viewName === 'analytics') {
    window.initAnalyticsCharts();
    renderAnalyticsHeatmap();
  } else if (viewName === 'logs') {
    window.renderTableSkeletons('logs-table-body', 7, 3);
    await refreshLogs();
  } else if (viewName === 'approval') {
    setupApprovalsPanel();
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ================= AUTHENTICATION & ROLES =================
const OFFLINE_DEMO_USERS = [
  { id: 'U-1001', username: 'admin@enterprise.com', password: 'password123', role: 'Administrator', name: 'John Doe' },
  { id: 'U-1002', username: 'manager@enterprise.com', password: 'password123', role: 'Manager', name: 'Sarah Manager' },
  { id: 'U-1003', username: 'engineer@enterprise.com', password: 'password123', role: 'IT Engineer', name: 'Mike Engineer' },
  { id: 'U-1004', username: 'employee@enterprise.com', password: 'password123', role: 'Employee', name: 'Alice Employee' }
];

async function login(credentials) {
  let creds = credentials;
  if (!creds || typeof creds !== 'object') {
    const emailEl = document.getElementById('login-email');
    const passEl = document.getElementById('login-password');
    creds = {
      username: emailEl ? emailEl.value.trim() : '',
      password: passEl ? passEl.value : ''
    };
  }

  if (!creds.username || !creds.password) {
    window.showToast('Please enter email and password.', 'error');
    return false;
  }

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(creds)
    });
    const data = await res.json();
    if (!res.ok) {
      window.showToast(data.error || 'Login failed', 'error');
      return false;
    }

    window.state.authToken = data.token;
    window.state.currentUser = data.user;
    window.state.userRole = data.user.role;
    window.state.isLoggedIn = true;

    // Store token in sessionStorage for persistence across page reloads
    sessionStorage.setItem('resolveai_token', data.token);
    sessionStorage.setItem('resolveai_user', JSON.stringify(data.user));

    window.showToast(`Welcome ${data.user.name} (${data.user.role})`, 'success');
    applyRoleVisibilityRules();
    navigate('dashboard');
    return true;
  } catch (err) {
    // Only fall back to offline demo accounts when backend server is unreachable
    const offlineUser = OFFLINE_DEMO_USERS.find(u => u.username === creds.username && u.password === creds.password);
    if (offlineUser) {
      window.state.authToken = null;
      window.state.currentUser = { id: offlineUser.id, username: offlineUser.username, role: offlineUser.role, name: offlineUser.name };
      window.state.userRole = offlineUser.role;
      window.state.isLoggedIn = true;
      if (!Array.isArray(window.state.tickets) || window.state.tickets.length <= 4) {
        window.state.tickets = window.generateTicketsDataset();
      }
      window.showToast(`Offline demo mode: signed in as ${offlineUser.name} (${offlineUser.role})`, 'warning');
      applyRoleVisibilityRules();
      navigate('dashboard');
      return true;
    }
    window.showToast('Login failed: server unreachable and credentials do not match demo accounts.', 'error');
    return false;
  }
}

async function logout() {
  try {
    if (window.state.authToken) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${window.state.authToken}`
        }
      });
    }
  } catch (_) {
    // Ignore logout errors
  }

  window.state.authToken = null;
  window.state.currentUser = null;
  window.state.userRole = null;
  window.state.isLoggedIn = false;
  sessionStorage.removeItem('resolveai_token');
  sessionStorage.removeItem('resolveai_user');

  window.showToast('Logged out of enterprise session.', 'info');
  navigate('landing');
}

// Initialize auth from sessionStorage on page load
async function initAuthFromStorage() {
  const token = sessionStorage.getItem('resolveai_token');
  const userStr = sessionStorage.getItem('resolveai_user');
  if (token && userStr) {
    try {
      const user = JSON.parse(userStr);
      // Verify token is still valid
      const res = await fetch('/api/auth/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        window.state.authToken = token;
        window.state.currentUser = data.user;
        window.state.userRole = data.user.role;
        window.state.isLoggedIn = true;
        applyRoleVisibilityRules();
        return true;
      }
    } catch (_) {
      // Token expired or invalid
    }
  }
  // Clear invalid storage
  sessionStorage.removeItem('resolveai_token');
  sessionStorage.removeItem('resolveai_user');
  return false;
}

function applyRoleVisibilityRules() {
  const role = window.state.userRole;
  const metricsHeaderTitle = document.getElementById('dashboard-header-title');
  const metricsHeaderDesc = document.getElementById('dashboard-header-desc');

  if (role === 'Employee') {
    if (metricsHeaderTitle) metricsHeaderTitle.innerText = 'Employee Service Desk';
    if (metricsHeaderDesc) metricsHeaderDesc.innerText = 'File requests, check status of provisioning tasks.';
  } else {
    if (metricsHeaderTitle) metricsHeaderTitle.innerText = 'Command Center';
    if (metricsHeaderDesc) metricsHeaderDesc.innerText = 'Real-time monitoring of ResolveAI agents and UiPath Orchestrator processes.';
  }

  // Update navbar role display
  if (role) {
    const roleEl = document.getElementById('navbar-role');
    const avatarEl = document.getElementById('navbar-avatar');
    const nameEl = document.getElementById('navbar-username');
    const displayName = window.state.currentUser?.name || `${role} Agent`;
    if (roleEl) roleEl.innerText = role;
    if (avatarEl) avatarEl.innerText = displayName.split(' ').filter(Boolean).map(n => n[0]).join('').slice(0, 2).toUpperCase();
    if (nameEl) nameEl.innerText = displayName;
  }

  // Update sidebar visibility based on role
  updateSidebarVisibility(role);
}

function updateSidebarVisibility(role) {
  const menuItems = {
    'menu-dashboard': ['Administrator', 'Manager', 'IT Engineer', 'Employee'],
    'menu-analytics': ['Administrator', 'Manager'],
    'menu-logs': ['Administrator', 'Manager', 'IT Engineer'],
    'menu-settings': ['Administrator'],
    'menu-approval': ['Administrator', 'Manager'],
    'menu-ai-analysis': ['Administrator', 'Manager', 'IT Engineer', 'Employee'],
    'menu-workflow': ['Administrator', 'Manager', 'IT Engineer', 'Employee'],
    'menu-create-ticket': ['Administrator', 'Manager', 'IT Engineer', 'Employee']
  };

  Object.entries(menuItems).forEach(([id, allowedRoles]) => {
    const el = document.getElementById(id);
    if (el) {
      el.style.display = (role && allowedRoles.includes(role)) ? '' : 'none';
    }
  });

  // Audit export buttons (synced with server RBAC: Manager + Administrator only)
  const canExportAudit = role === 'Administrator' || role === 'Manager';
  const auditJsonBtn = document.getElementById('export-audit-json-btn');
  const auditCsvBtn = document.getElementById('export-audit-csv-btn');
  if (auditJsonBtn) auditJsonBtn.style.display = canExportAudit ? '' : 'none';
  if (auditCsvBtn) auditCsvBtn.style.display = canExportAudit ? '' : 'none';

  // Executive metrics section
  const execSection = document.getElementById('executive-metrics-section');
  if (execSection) {
    execSection.style.display = canExportAudit ? '' : 'none';
  }

  // Operations metrics section
  const opsSection = document.getElementById('operations-metrics-section');
  if (opsSection) {
    opsSection.style.display = (role === 'Employee') ? 'none' : '';
  }

  // Dashboard charts
  const chartsSection = document.getElementById('dashboard-charts-layout');
  if (chartsSection) {
    chartsSection.style.display = (role === 'Employee') ? 'none' : '';
  }
}

// ================= DATA STATE REFRESHERS & PAGINATION =================
async function refreshDashboard() {
  try {
    const role = window.state.userRole;
    const canViewAnalytics = role === 'Administrator' || role === 'Manager';
    const [analytics, ticketsRes] = await Promise.all([
      canViewAnalytics ? window.fetchAnalytics() : Promise.resolve(null),
      window.fetchTickets({ pageSize: 1000 })
    ]);

    const ticketsList = Array.isArray(ticketsRes) ? ticketsRes : (ticketsRes?.tickets || []);

    // Fallback if dataset not generated yet
    if (ticketsList.length <= 4 && (!window.state.authToken || ticketsList.length === 0)) {
      window.state.tickets = window.generateTicketsDataset();
    } else {
      window.state.tickets = ticketsList;
    }

    // Refresh KPI counts based on full list
    const awaitingCount = window.state.tickets.filter(t => t.status === 'Awaiting Approval').length;
    const openCount = window.state.tickets.filter(t => t.status === 'Open' || t.status === 'Processing').length;
    const kpiPending = document.getElementById('kpi-pending-approvals');
    const kpiOpen = document.getElementById('kpi-open');
    if (kpiPending) kpiPending.innerText = awaitingCount;
    if (kpiOpen) kpiOpen.innerText = openCount;

    if (analytics) {
      const kpiResTime = document.getElementById('kpi-res-time');
      const kpiSuccess = document.getElementById('kpi-success-rate');
      const kpiUtil = document.getElementById('kpi-robot-util');
      const kpiAcc = document.getElementById('kpi-ai-accuracy');
      const kpiResolved = document.getElementById('kpi-resolved');
      const kpiSla = document.getElementById('kpi-sla');
      if (kpiResTime && analytics.avgResolutionTime) kpiResTime.innerText = analytics.avgResolutionTime;
      if (kpiSuccess && analytics.automationSuccessRate) kpiSuccess.innerText = analytics.automationSuccessRate;
      if (kpiUtil && analytics.robotUtilization) kpiUtil.innerText = analytics.robotUtilization;
      if (kpiAcc && analytics.aiAccuracy) kpiAcc.innerText = analytics.aiAccuracy;
      if (kpiResolved && analytics.resolvedToday !== undefined) kpiResolved.innerText = analytics.resolvedToday;
      if (kpiSla && analytics.slaCompliance) kpiSla.innerText = analytics.slaCompliance;
    }

    renderTicketsTable();

    // Wire ticket search inputs (table search + navbar search)
    const ticketSearch = document.getElementById('ticket-search');
    const navSearch = document.querySelector('.top-navbar .search-container input');
    if (ticketSearch && !ticketSearch._wired) {
      ticketSearch.addEventListener('input', () => {
        window.state.currentPage = 1;
        renderTicketsTable();
      });
      ticketSearch._wired = true;
    }
    if (navSearch && !navSearch._wired) {
      navSearch.addEventListener('input', () => {
        if (ticketSearch) ticketSearch.value = navSearch.value;
        window.state.currentPage = 1;
        if (window.state.currentView === 'dashboard') renderTicketsTable();
      });
      navSearch._wired = true;
    }

    window.initDashboardCharts();
  } catch (err) {
    window.showToast(err.message, 'error');
  }
}

async function refreshLogs() {
  try {
    const logsList = await window.fetchLogs();

    // Sync logs list with generated tickets if empty
    if (Array.isArray(logsList) && logsList.length <= 2) {
      const generatedLogs = [];
      (window.state.tickets || []).forEach(t => {
        if (t.status === 'Resolved' && t.executionId) {
          generatedLogs.push({
            id: t.executionId,
            robot: `RPA-VM-0${t.robotId?.split('-')[1] || '04'}`,
            duration: '12s',
            status: 'Completed',
            started: t.startTime ? window.formatTime(t.startTime) : '-',
            completed: t.endTime ? window.formatTime(t.endTime) : '-',
            retryCount: t.retryCount || 0
          });
        }
      });
      window.state.logs = generatedLogs.length > 0 ? generatedLogs : logsList;
    } else {
      window.state.logs = Array.isArray(logsList) ? logsList : [];
    }

    renderLogsTable();

    // Wire live search and status filter
    const searchEl = document.getElementById('log-search');
    const filterEl = document.getElementById('filter-status');
    if (searchEl && !searchEl._wired) {
      searchEl.addEventListener('input', renderLogsTable);
      searchEl._wired = true;
    }
    if (filterEl && !filterEl._wired) {
      filterEl.addEventListener('change', renderLogsTable);
      filterEl._wired = true;
    }
  } catch (err) {
    window.showToast(err.message, 'error');
  }
}

function getFilteredTickets() {
  let filteredTickets = Array.isArray(window.state.tickets) ? window.state.tickets : [];
  if (window.state.userRole === 'Employee') {
    const currentName = window.state.currentUser?.name || 'Alice Employee';
    filteredTickets = filteredTickets.filter(t =>
      (t.employee || '').includes('Employee') || t.employee === currentName || t.createdBy === window.state.currentUser?.id
    );
  }

  const searchInput = document.getElementById('ticket-search') || document.querySelector('.top-navbar .search-container input');
  if (searchInput && searchInput.value.trim()) {
    const query = searchInput.value.trim().toLowerCase();
    filteredTickets = filteredTickets.filter(t =>
      (t.id || '').toLowerCase().includes(query) ||
      (t.employee || '').toLowerCase().includes(query) ||
      (t.title || '').toLowerCase().includes(query) ||
      (t.department || '').toLowerCase().includes(query)
    );
  }
  return filteredTickets;
}

function renderTicketsTable() {
  const tbody = document.getElementById('incidents-table-body');
  if (!tbody) return;
  tbody.innerHTML = '';

  const filteredTickets = getFilteredTickets();

  // Calculate pagination window
  const total = filteredTickets.length;
  const maxPage = Math.max(1, Math.ceil(total / window.state.pageSize));
  if (window.state.currentPage > maxPage) window.state.currentPage = maxPage;

  const start = (window.state.currentPage - 1) * window.state.pageSize;
  const end = Math.min(start + window.state.pageSize, total);

  const paginatedList = filteredTickets.slice(start, end);

  const pageIndicator = document.getElementById('page-indicator');
  if (pageIndicator) pageIndicator.innerText = `Page ${window.state.currentPage} of ${maxPage}`;

  if (paginatedList.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--text-muted);">No incident tickets in queue.</td></tr>`;
    return;
  }

  paginatedList.forEach(t => {
    let badgeClass = 'badge-primary';
    if (t.status === 'Resolved') badgeClass = 'badge-success';
    if (t.status === 'Open') badgeClass = 'badge-warning';
    if (t.status === 'Awaiting Approval') badgeClass = 'badge-danger';
    if (t.status === 'Processing') badgeClass = 'badge-secondary';
    if (t.status === 'Rejected') badgeClass = 'badge-danger';

    const priorityBadge = t.priority === 'HIGH' ? 'badge-danger' : (t.priority === 'MEDIUM' ? 'badge-warning' : 'badge-primary');

    // SLA badge
    let slaBadge = '';
    if (t.slaRemainingMs !== undefined && Number.isFinite(Number(t.slaRemainingMs))) {
      if (t.slaBreached) {
        slaBadge = '<span class="badge badge-danger" style="margin-left:8px;">SLA BREACHED</span>';
      } else if (t.slaRemainingMs > 0) {
        const hours = Math.floor(t.slaRemainingMs / 3600000);
        const mins = Math.floor((t.slaRemainingMs % 3600000) / 60000);
        slaBadge = `<span class="badge badge-primary" style="margin-left:8px;">SLA: ${hours}h ${mins}m</span>`;
      }
    }

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${window.escapeHtml(t.id)}</strong></td>
      <td>${window.escapeHtml(t.employee)}</td>
      <td>${window.escapeHtml(t.title)}</td>
      <td>${window.escapeHtml(t.department)}</td>
      <td><span class="badge ${priorityBadge}">${window.escapeHtml(t.priority)}</span></td>
      <td><span class="badge ${badgeClass}">${window.escapeHtml(t.status)}</span>${slaBadge}</td>
      <td>
        <button class="btn btn-secondary action-view-btn" style="padding: 6px 12px; font-size: 0.8rem;">
          View details
        </button>
      </td>
    `;

    tr.querySelector('.action-view-btn').onclick = (e) => {
      e.stopPropagation();
      window.renderIncidentDetails(t);
    };
    tr.onclick = () => {
      window.renderIncidentDetails(t);
    };

    tbody.appendChild(tr);
  });
}

function renderLogsTable() {
  const tbody = document.getElementById('logs-table-body');
  if (!tbody) return;

  const query = (document.getElementById('log-search')?.value || '').toLowerCase();
  const filterVal = document.getElementById('filter-status')?.value || 'all';

  const filteredLogs = (window.state.logs || []).filter(l => {
    const matchesQuery = (l.id || '').toLowerCase().includes(query) || (l.robot || '').toLowerCase().includes(query);
    const matchesStatus = filterVal === 'all' || l.status === filterVal;
    return matchesQuery && matchesStatus;
  });

  if (filteredLogs.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--text-muted);">No execution audits matching criteria.</td></tr>`;
    return;
  }

  tbody.innerHTML = filteredLogs.map(l => {
    const statusClass = l.status === 'Completed' ? 'badge-success' : 'badge-danger';
    return `
      <tr>
        <td><strong>${window.escapeHtml(l.id)}</strong></td>
        <td>${window.escapeHtml(l.robot)}</td>
        <td>${window.escapeHtml(l.duration)}</td>
        <td><span class="badge ${statusClass}">${window.escapeHtml(l.status)}</span></td>
        <td>${window.escapeHtml(l.started)}</td>
        <td>${window.escapeHtml(l.completed || '-')}</td>
        <td>${window.escapeHtml(l.retryCount)}</td>
      </tr>
    `;
  }).join('');
}

function nextPage() {
  const maxPage = Math.max(1, Math.ceil(getFilteredTickets().length / window.state.pageSize));
  if (window.state.currentPage < maxPage) {
    window.state.currentPage++;
    renderTicketsTable();
  }
}

function prevPage() {
  if (window.state.currentPage > 1) {
    window.state.currentPage--;
    renderTicketsTable();
  }
}

// ================= EXPORTS ENGINE =================
function csvCell(val) {
  const str = String(val === null || val === undefined ? '' : val);
  return `"${str.replace(/"/g, '""')}"`;
}

function exportReport(format) {
  if (format === 'CSV') {
    let csvContent = 'Ticket ID,Employee,Department,Subject,Priority,Status,Date\n';
    (window.state.tickets || []).forEach(t => {
      csvContent += [
        csvCell(t.id),
        csvCell(t.employee),
        csvCell(t.department),
        csvCell(t.title),
        csvCell(t.priority),
        csvCell(t.status),
        csvCell(t.date)
      ].join(',') + '\n';
    });
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', blobUrl);
    link.setAttribute('download', 'ResolveAI_Incident_Report.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(blobUrl);
    window.showToast('CSV report exported successfully', 'success');
  } else if (format === 'JSON') {
    const blob = new Blob([JSON.stringify(window.state.tickets || [], null, 2)], { type: 'application/json;charset=utf-8;' });
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', blobUrl);
    link.setAttribute('download', 'ResolveAI_Incident_Report.json');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(blobUrl);
    window.showToast('JSON report exported successfully', 'success');
  }
}

async function exportAudit(format) {
  try {
    const res = await window.authFetch(`/api/export/audit?format=${format}`);
    if (!res.ok) throw new Error('Export failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ResolveAI_Audit_Log.${format.toLowerCase()}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    window.showToast(`${format.toUpperCase()} audit export downloaded`, 'success');
  } catch (err) {
    window.showToast('Export failed: ' + err.message, 'error');
  }
}

// ================= AI DECISION ENGINE PIPELINE =================
let activePipelineInterval = null;

async function triggerTicketPipeline(tkt) {
  if (activePipelineInterval) {
    clearInterval(activePipelineInterval);
    activePipelineInterval = null;
  }

  window.showToast('Launching AI triaging pipeline...', 'info');
  navigate('ai-analysis');

  const timeline = document.getElementById('ai-timeline');
  if (!timeline) return;
  timeline.innerHTML = '';

  const statusTextEl = document.getElementById('analysis-status-text');
  if (statusTextEl) statusTextEl.innerText = 'AI Agent Pipeline Resolving Incident...';

  activePipelineInterval = setInterval(async () => {
    try {
      const pipeline = await window.fetchAIAnalysis(tkt.id);
      const steps = Array.isArray(pipeline?.steps) ? pipeline.steps : [];
      timeline.innerHTML = '';

      let allDone = steps.length > 0;
      steps.forEach((s, idx) => {
        const safeStatus = ['completed', 'active', 'pending'].includes(s.status) ? s.status : 'pending';
        const formattedTime = s.time ? window.escapeHtml(window.formatTime(s.time)) : '';
        const item = document.createElement('div');
        item.className = `timeline-item ${safeStatus}`;
        item.innerHTML = `
          <div class="timeline-dot"></div>
          <div class="timeline-content glass">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <h4>${window.escapeHtml(s.name)}</h4>
              ${formattedTime ? `<span style="font-size:0.75rem; color:var(--text-muted);">${formattedTime}</span>` : ''}
            </div>
            <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 4px;">${window.escapeHtml(s.explanation)}</p>
            ${s.val && s.val !== '-' ? `<span class="badge badge-primary" style="margin-top:6px;">Result: ${window.escapeHtml(s.val)}</span>` : ''}
          </div>
        `;
        timeline.appendChild(item);

        if (safeStatus !== 'completed') {
          allDone = false;
        }

        const classEl = document.getElementById('ai-class');
        const prioEl = document.getElementById('ai-priority');
        const deptEl = document.getElementById('ai-dept');
        if (idx === 1 && safeStatus === 'completed' && classEl) classEl.innerText = s.val;
        if (idx === 2 && safeStatus === 'completed' && prioEl) prioEl.innerText = s.val;
        if (idx === 4 && safeStatus === 'completed' && deptEl) deptEl.innerText = tkt.department || 'IT Operations';
      });

      const confEl = document.getElementById('ai-confidence');
      if (confEl) {
        const confVal = Number(tkt.confidence);
        confEl.innerText = (confVal > 0 ? (confVal * 100).toFixed(1) : '94.2') + '%';
      }

      if (allDone) {
        clearInterval(activePipelineInterval);
        activePipelineInterval = null;

        const updatedRes = await window.fetchTickets({ pageSize: 1000 });
        const updatedList = Array.isArray(updatedRes) ? updatedRes : (updatedRes?.tickets || []);
        const targetTkt = updatedList.find(t => t.id === tkt.id) || window.state.tickets.find(t => t.id === tkt.id) || tkt;
        window.state.activeTicket = targetTkt;
        if (confEl && Number(targetTkt.confidence) > 0) {
          confEl.innerText = `${(Number(targetTkt.confidence) * 100).toFixed(1)}%`;
        }

        const needsApproval = targetTkt.status === 'Awaiting Approval' ||
          (steps[5] && steps[5].val === 'Awaiting Approval');
        const canApprove = window.state.userRole === 'Administrator' || window.state.userRole === 'Manager';

        if (needsApproval) {
          if (statusTextEl) statusTextEl.innerText = 'Awaiting Human Approval';
          window.showToast('AI triaging complete. Action required.', 'warning');

          window.state.notifications.unshift({
            id: Date.now(),
            message: `Approval required for ticket ${tkt.id} (Priority: ${targetTkt.priority || 'HIGH'})`,
            time: new Date().toTimeString().split(' ')[0],
            type: 'warning'
          });
          window.renderNotificationCenter();

          setTimeout(() => {
            if (canApprove) {
              navigate('approval');
            } else {
              window.showToast('Ticket routed to Manager Approval Hub.', 'info');
              navigate('dashboard');
            }
          }, 1500);
        } else {
          if (statusTextEl) statusTextEl.innerText = 'Auto-Approved — Launching Robot';
          window.showToast(`AI triaging complete. Ticket ${tkt.id} auto-approved.`, 'success');
          setTimeout(() => {
            navigate('workflow');
            runBPMNWorkflow(targetTkt, 'Auto-approved by ResolveAI risk gate');
          }, 1500);
        }
      }
    } catch (err) {
      clearInterval(activePipelineInterval);
      activePipelineInterval = null;
      window.showToast(err.message, 'error');
    }
  }, 1200);
}

// ================= APPROVAL HUB HANDLER =================
function setupApprovalsPanel() {
  const detailsCard = document.getElementById('approval-details-card');
  if (!detailsCard) return;
  const tickets = Array.isArray(window.state.tickets) ? window.state.tickets : [];
  const pendingTkt = (window.state.activeTicket && window.state.activeTicket.status === 'Awaiting Approval'
    ? window.state.activeTicket
    : tickets.find(t => t.status === 'Awaiting Approval'));
  if (pendingTkt) {
    window.state.activeTicket = pendingTkt;
    window.renderHumanApproval(pendingTkt, (tkt, approved, comment) => {
      if (approved) {
        navigate('workflow');
        runBPMNWorkflow(tkt, comment);
      } else {
        navigate('dashboard');
      }
    });
  } else {
    detailsCard.innerHTML = `
      <p style="color: var(--text-muted); padding: 24px; text-align: center;">No tickets currently awaiting approval.</p>
    `;
  }
}

// ================= UIPATH MAESTRO BPMN WORKFLOW SIMULATION =================
function runBPMNWorkflow(tkt, comment) {
  if (!tkt || !window.uipathIntegration) return;
  const nodes = ['node-employee', 'node-created', 'node-classifier', 'node-priority', 'node-kb', 'node-uipath', 'node-approval', 'node-resolved'];

  // Call integration layer
  window.uipathIntegration.startWorkflow(tkt).then(job => {
    const wkfEl = document.getElementById('maestro-workflow-id');
    const caseEl = document.getElementById('maestro-case-id');
    const robEl = document.getElementById('maestro-robot-id');
    const execEl = document.getElementById('maestro-execution-id');
    const startEl = document.getElementById('maestro-start-time');
    const statusEl = document.getElementById('maestro-robot-status');
    const endEl = document.getElementById('maestro-end-time');
    const retriesEl = document.getElementById('maestro-retries');

    if (wkfEl) wkfEl.innerText = job.workflowId;
    if (caseEl) caseEl.innerText = job.caseId;
    if (robEl) robEl.innerText = job.robotId;
    if (execEl) execEl.innerText = job.executionId;
    if (startEl) startEl.innerText = job.started;

    if (statusEl) {
      statusEl.innerText = 'Running';
      statusEl.className = 'badge badge-primary';
    }
    if (endEl) endEl.innerText = '-';
    if (retriesEl) retriesEl.innerText = '0';

    nodes.forEach(n => {
      const el = document.getElementById(n);
      if (el) el.classList.remove('active', 'completed');
    });

    let currentNodeIdx = 0;

    function runNextNode() {
      if (currentNodeIdx >= nodes.length) {
        const statusEl2 = document.getElementById('maestro-robot-status');
        const endEl2 = document.getElementById('maestro-end-time');
        if (statusEl2) {
          statusEl2.innerText = 'Completed';
          statusEl2.className = 'badge badge-success';
        }
        if (endEl2) endEl2.innerText = new Date().toLocaleTimeString();
        window.showToast(`UiPath Robot completed execution. Incident ${tkt.id} Resolved.`, 'success');

        window.state.notifications.unshift({
          id: Date.now(),
          message: `UiPath robot provisioned VM for ${tkt.employee} successfully.`,
          time: new Date().toTimeString().split(' ')[0],
          type: 'success'
        });
        window.renderNotificationCenter();

        setTimeout(() => {
          navigate('dashboard');
        }, 1500);
        return;
      }

      const nodeName = nodes[currentNodeIdx];
      const el = document.getElementById(nodeName);
      if (el) {
        el.classList.add('active');
      }

      setTimeout(() => {
        if (el) {
          el.classList.remove('active');
          el.classList.add('completed');
        }
        currentNodeIdx++;
        runNextNode();
      }, 1000);
    }

    runNextNode();
  });
}

// ================= FAILURE RECOVERY SIMULATOR =================
function simulateRobotFailure() {
  const overlay = document.getElementById('retry-animation-overlay');
  if (!overlay) return;

  overlay.style.display = 'flex';
  window.showToast('Maestro Robot execution failed. Attempting automated recovery...', 'error');

  setTimeout(() => {
    // Hide overlay
    overlay.style.display = 'none';

    // Update variables
    const retriesEl = document.getElementById('maestro-retries');
    const statusEl = document.getElementById('maestro-robot-status');
    if (retriesEl) retriesEl.innerText = '1';
    if (statusEl) {
      statusEl.innerText = 'Escalated to IT Engineer';
      statusEl.className = 'badge badge-danger';
    }

    window.showToast('Recovery Escalated. Notification pushed to IT Manager queue.', 'warning');

    window.state.notifications.unshift({
      id: Date.now(),
      message: 'Maestro job failure. Automated retry executed, escalated alert.',
      time: new Date().toTimeString().split(' ')[0],
      type: 'warning'
    });
    window.renderNotificationCenter();
  }, 3500);
}

// ================= HACKATHON DEMO MODE PLAYER =================
function startHackathonDemo() {
  if (!window.state.isLoggedIn) {
    window.state.isLoggedIn = true;
    window.state.userRole = window.state.userRole || 'Administrator';
    window.state.currentUser = window.state.currentUser || {
      id: 'U-DEMO',
      username: 'demo@enterprise.com',
      role: 'Administrator',
      name: 'Judge Administrator'
    };
  }
  window.showToast('Launching Hackathon Demo (Playtime ~35s)...', 'success');

  // Step 1: Redirect to Create Ticket and Pre-fill form
  navigate('create-ticket');
  const nameEl = document.getElementById('ticket-name');
  const deptEl = document.getElementById('ticket-dept');
  const titleEl = document.getElementById('ticket-title');
  const descEl = document.getElementById('ticket-description');
  if (nameEl) nameEl.value = 'Judge Administrator';
  if (deptEl) deptEl.value = 'IT Operations';
  if (titleEl) titleEl.value = 'Maestro Temporary Container Provisioning Request';
  if (descEl) descEl.value = 'Need developer environment sandbox access for evaluation validation testing.';

  // Step 2: Auto Submit after 3 seconds
  setTimeout(() => {
    const name = nameEl ? nameEl.value : 'Judge Administrator';
    const dept = deptEl ? deptEl.value : 'IT Operations';
    const title = titleEl ? titleEl.value : 'Maestro Temporary Container Provisioning Request';
    const desc = descEl ? descEl.value : 'Need developer environment sandbox access for evaluation validation testing.';

    handleCreateTicket({ employee: name, department: dept, title, desc });
  }, 3000);
}

function startDemoWorkflow() {
  startHackathonDemo();
}

function viewTicketFlow(tktId) {
  const tkt = window.state.tickets.find(t => t.id === tktId);
  if (!tkt) return;
  window.state.activeTicket = tkt;

  if (tkt.status === 'Awaiting Approval') {
    navigate('approval');
  } else {
    navigate('workflow');
    runBPMNWorkflow(tkt, 'Historical review run');
  }
}

// ================= FORM SUBMISSION =================
async function handleCreateTicket(tktData) {
  try {
    const newTkt = await window.createTicket(tktData);
    window.state.activeTicket = newTkt;
    await triggerTicketPipeline(newTkt);
  } catch (err) {
    window.showToast(err.message, 'error');
  }
}

// ================= ANALYTICS GRID HEATMAP =================
function renderAnalyticsHeatmap() {
  const container = document.getElementById('analytics-heatmap');
  if (!container) return;
  container.innerHTML = '';

  for (let i = 0; i < 42; i++) {
    const count = Math.floor(Math.random() * 25);
    let opacity = 0.1;
    if (count > 5) opacity = 0.3;
    if (count > 12) opacity = 0.6;
    if (count > 18) opacity = 0.9;

    const block = document.createElement('div');
    block.className = 'heatmap-cell';
    block.style.background = `rgba(37, 99, 235, ${opacity})`;
    block.setAttribute('data-count', count);
    container.appendChild(block);
  }
}

// ================= GENERAL SETTINGS VIEWS =================
function switchSettingsSection(sectionId, clickedEl) {
  document.querySelectorAll('.settings-section').forEach(section => {
    section.classList.remove('active');
  });
  document.querySelectorAll('.settings-nav-item').forEach(item => {
    item.classList.remove('active');
  });

  const target = document.getElementById(`settings-${sectionId}`);
  if (target) target.classList.add('active');
  if (clickedEl) clickedEl.classList.add('active');
}

// ================= INITIAL RUN & EVENT ATTACHMENTS =================
window.addEventListener('DOMContentLoaded', async () => {
  // Initialize auth from sessionStorage
  const restored = await initAuthFromStorage();
  if (!restored) {
    // Generate 500 tickets initially for offline mode
    window.state.tickets = window.generateTicketsDataset();
    navigate('landing');
  } else {
    // Already logged in, go to dashboard
    navigate('dashboard');
  }

  // Bell Icon Dropdown toggle
  const bellBtn = document.getElementById('notif-bell-btn');
  const dropdown = document.getElementById('notification-dropdown');
  if (bellBtn && dropdown) {
    bellBtn.onclick = (e) => {
      e.stopPropagation();
      dropdown.classList.toggle('active');
      window.renderNotificationCenter();
    };
    document.addEventListener('click', () => {
      dropdown.classList.remove('active');
    });
  }

  // Dark Mode Toggle
  const modeToggle = document.getElementById('settings-darkmode-toggle');
  if (modeToggle) {
    modeToggle.onchange = window.toggleTheme;
  }

  // Form submission
  const form = document.getElementById('create-ticket-form');
  if (form) {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const name = document.getElementById('ticket-name').value;
      const dept = document.getElementById('ticket-dept').value;
      const title = document.getElementById('ticket-title').value;
      const desc = document.getElementById('ticket-description').value;

      await handleCreateTicket({ employee: name, department: dept, title, desc });
    };
  }

  // Login form submission
  const loginForm = document.querySelector('#login-page form');
  if (loginForm) {
    loginForm.onsubmit = async (e) => {
      e.preventDefault();
      const email = document.getElementById('login-email').value;
      const password = document.getElementById('login-password').value;
      await login({ username: email, password });
    };
  }

  // Demo account quick-login buttons (if present)
  document.querySelectorAll('[data-demo-login]').forEach(btn => {
    btn.onclick = async () => {
      const role = btn.getAttribute('data-demo-login');
      const credentials = {
        'Administrator': { username: 'admin@enterprise.com', password: 'password123' },
        'Manager': { username: 'manager@enterprise.com', password: 'password123' },
        'IT Engineer': { username: 'engineer@enterprise.com', password: 'password123' },
        'Employee': { username: 'employee@enterprise.com', password: 'password123' }
      }[role];
      if (credentials) {
        await login(credentials);
      }
    };
  });

  if (typeof lucide !== 'undefined') lucide.createIcons();
});