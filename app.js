// Expose handlers globally
window.navigate = navigate;
window.login = login;
window.logout = logout;
window.startDemoWorkflow = startDemoWorkflow;
window.viewTicketFlow = viewTicketFlow;
window.switchSettingsSection = switchSettingsSection;

// Export and Page controls
window.exportReport = exportReport;
window.nextPage = nextPage;
window.prevPage = prevPage;
window.simulateRobotFailure = simulateRobotFailure;
window.startHackathonDemo = startHackathonDemo;

// State management additions
window.state.currentPage = 1;
window.state.pageSize = 10;
window.state.activeRole = 'Administrator';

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
function login() {
  window.state.isLoggedIn = true;
  window.showToast('Welcome to ResolveAI console.', 'success');
  navigate('dashboard');
}

function logout() {
  window.state.isLoggedIn = false;
  window.showToast('Logged out of enterprise session.', 'info');
  navigate('landing');
}

function handleRoleChange(selectedRole) {
  window.state.activeRole = selectedRole;
  const layout = document.getElementById('app-layout');
  layout.className = ''; // Reset
  
  // Replace spaces to form valid class name, e.g., role-IT-Engineer
  const classRole = selectedRole.replace(' ', '-');
  layout.classList.add(`role-${classRole}`);

  // Update navbar labels
  document.getElementById('navbar-role').innerText = selectedRole;
  const initials = selectedRole.split(' ').map(n => n[0]).join('');
  document.getElementById('navbar-avatar').innerText = initials;
  document.getElementById('navbar-username').innerText = `${selectedRole} Agent`;

  // Re-navigate to refresh view parameters
  navigate(window.state.currentView);
  window.showToast(`Switched active view session to ${selectedRole}`, 'info');
}

function applyRoleVisibilityRules() {
  const role = window.state.activeRole;
  const metricsHeaderTitle = document.getElementById('dashboard-header-title');
  const metricsHeaderDesc = document.getElementById('dashboard-header-desc');

  if (role === 'Employee') {
    if (metricsHeaderTitle) metricsHeaderTitle.innerText = 'Employee Service Desk';
    if (metricsHeaderDesc) metricsHeaderDesc.innerText = 'File requests, check status of provisioning tasks.';
  } else {
    if (metricsHeaderTitle) metricsHeaderTitle.innerText = 'Command Center';
    if (metricsHeaderDesc) metricsHeaderDesc.innerText = 'Real-time monitoring of ResolveAI agents and UiPath Orchestrator processes.';
  }
}

// ================= DATA STATE REFRESHERS & PAGINATION =================
async function refreshDashboard() {
  try {
    const [analytics, ticketsList] = await Promise.all([window.fetchAnalytics(), window.fetchTickets()]);
    
    // Fallback if dataset not generated yet
    if (ticketsList.length <= 4) {
      window.state.tickets = window.generateTicketsDataset();
    } else {
      window.state.tickets = ticketsList;
    }

    // Refresh KPI counts based on full list
    const awaitingCount = window.state.tickets.filter(t => t.status === 'Awaiting Approval').length;
    const kpiPending = document.getElementById('kpi-pending-approvals');
    const kpiOpen = document.getElementById('kpi-open');
    if (kpiPending) kpiPending.innerText = awaitingCount;
    if (kpiOpen) kpiOpen.innerText = window.state.tickets.filter(t => t.status === 'Open' || t.status === 'Processing').length;

    renderTicketsTable();
    window.initDashboardCharts();
  } catch (err) {
    window.showToast(err.message, 'error');
  }
}

async function refreshLogs() {
  try {
    const logsList = await window.fetchLogs();
    
    // Sync logs list with generated tickets if empty
    if (logsList.length <= 2) {
      const generatedLogs = [];
      window.state.tickets.forEach(t => {
        if (t.status === 'Resolved') {
          generatedLogs.push({
            id: t.executionId,
            robot: `RPA-VM-0${t.robotId.split('-')[1]}`,
            duration: '12s',
            status: 'Completed',
            started: new Date(t.startTime).toLocaleTimeString(),
            completed: new Date(t.endTime).toLocaleTimeString(),
            retryCount: t.retryCount
          });
        }
      });
      window.state.logs = generatedLogs;
    } else {
      window.state.logs = logsList;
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

function renderTicketsTable() {
  const tbody = document.getElementById('incidents-table-body');
  if (!tbody) return;
  tbody.innerHTML = '';

  // Filter based on active role
  let filteredTickets = window.state.tickets;
  if (window.state.activeRole === 'Employee') {
    // Employees only view their own simulated tickets
    filteredTickets = window.state.tickets.filter(t => t.employee.includes('Employee') || t.employee === 'John Doe');
  }

  // Calculate pagination window
  const total = filteredTickets.length;
  const maxPage = Math.max(1, Math.ceil(total / window.state.pageSize));
  if (window.state.currentPage > maxPage) window.state.currentPage = maxPage;
  
  const start = (window.state.currentPage - 1) * window.state.pageSize;
  const end = Math.min(start + window.state.pageSize, total);
  
  const paginatedList = filteredTickets.slice(start, end);

  document.getElementById('page-indicator').innerText = `Page ${window.state.currentPage} of ${maxPage}`;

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

    let priorityBadge = t.priority === 'HIGH' ? 'badge-danger' : (t.priority === 'MEDIUM' ? 'badge-warning' : 'badge-primary');

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${t.id}</strong></td>
      <td>${t.employee}</td>
      <td>${t.title}</td>
      <td>${t.department}</td>
      <td><span class="badge ${priorityBadge}">${t.priority}</span></td>
      <td><span class="badge ${badgeClass}">${t.status}</span></td>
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
  tbody.innerHTML = '';

  const query = document.getElementById('log-search').value.toLowerCase();
  const filterVal = document.getElementById('filter-status').value;

  const filteredLogs = window.state.logs.filter(l => {
    const matchesQuery = l.id.toLowerCase().includes(query) || l.robot.toLowerCase().includes(query);
    const matchesStatus = filterVal === 'all' || l.status === filterVal;
    return matchesQuery && matchesStatus;
  });

  if (filteredLogs.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--text-muted);">No execution audits matching criteria.</td></tr>`;
    return;
  }

  filteredLogs.forEach(l => {
    let statusClass = l.status === 'Completed' ? 'badge-success' : 'badge-danger';
    tbody.innerHTML += `
      <tr>
        <td><strong>${l.id}</strong></td>
        <td>${l.robot}</td>
        <td>${l.duration}</td>
        <td><span class="badge ${statusClass}">${l.status}</span></td>
        <td>${l.started}</td>
        <td>${l.completed || '-'}</td>
        <td>${l.retryCount}</td>
      </tr>
    `;
  });
}

function nextPage() {
  const maxPage = Math.ceil(window.state.tickets.length / window.state.pageSize);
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
function exportReport(format) {
  if (format === 'CSV') {
    let csvContent = "data:text/csv;charset=utf-8,Ticket ID,Employee,Department,Subject,Priority,Status,Date\n";
    window.state.tickets.forEach(t => {
      csvContent += `${t.id},"${t.employee}","${t.department}","${t.title}",${t.priority},${t.status},${t.date}\n`;
    });
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "ResolveAI_Incident_Report.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.showToast("CSV report exported successfully", "success");
  } else if (format === 'JSON') {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(window.state.tickets, null, 2));
    const link = document.createElement("a");
    link.setAttribute("href", dataStr);
    link.setAttribute("download", "ResolveAI_Incident_Report.json");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.showToast("JSON report exported successfully", "success");
  }
}

// ================= AI DECISION ENGINE PIPELINE =================
async function triggerTicketPipeline(tkt) {
  window.showToast('Launching AI triaging pipeline...', 'info');
  navigate('ai-analysis');

  const timeline = document.getElementById('ai-timeline');
  timeline.innerHTML = '';

  let stepIdx = 0;
  const pollInterval = setInterval(async () => {
    try {
      const pipeline = await window.fetchAIAnalysis(tkt.id);
      timeline.innerHTML = '';
      
      let allDone = true;
      pipeline.steps.forEach((s, idx) => {
        const item = document.createElement('div');
        item.className = `timeline-item ${s.status}`;
        item.innerHTML = `
          <div class="timeline-dot"></div>
          <div class="timeline-content glass">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <h4>${s.name}</h4>
              ${s.time ? `<span style="font-size:0.75rem; color:var(--text-muted);">${s.time.split('T')[1].split('.')[0]}</span>` : ''}
            </div>
            <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 4px;">${s.explanation}</p>
            ${s.val !== '-' ? `<span class="badge badge-primary" style="margin-top:6px;">Result: ${s.val}</span>` : ''}
          </div>
        `;
        timeline.appendChild(item);

        if (s.status !== 'completed') {
          allDone = false;
        }

        if (idx === 1 && s.status === 'completed') document.getElementById('ai-class').innerText = s.val;
        if (idx === 2 && s.status === 'completed') document.getElementById('ai-priority').innerText = s.val;
        if (idx === 4 && s.status === 'completed') document.getElementById('ai-dept').innerText = 'IT Operations';
      });

      document.getElementById('ai-confidence').innerText = '94.2%';

      if (allDone) {
        clearInterval(pollInterval);
        document.getElementById('analysis-status-text').innerText = 'Awaiting Human Approval';
        window.showToast('AI triaging complete. Action required.', 'warning');
        
        window.state.notifications.unshift({
          id: Date.now(),
          message: `Approval required for ticket ${tkt.id} (Priority: HIGH)`,
          time: new Date().toTimeString().split(' ')[0],
          type: 'warning'
        });
        window.renderNotificationCenter();

        setTimeout(async () => {
          const updatedList = await window.fetchTickets();
          const targetTkt = updatedList.find(t => t.id === tkt.id);
          window.state.activeTicket = targetTkt;
          navigate('approval');
        }, 1500);
      }
    } catch (err) {
      clearInterval(pollInterval);
      window.showToast(err.message, 'error');
    }
  }, 1200);
}

// ================= APPROVAL HUB HANDLER =================
function setupApprovalsPanel() {
  const pendingTkt = window.state.tickets.find(t => t.status === 'Awaiting Approval');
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
    document.getElementById('approval-details-card').innerHTML = `
      <p style="color: var(--text-muted); padding: 24px; text-align: center;">No tickets currently awaiting approval.</p>
    `;
  }
}

// ================= UIPATH MAESTRO BPMN WORKFLOW SIMULATION =================
function runBPMNWorkflow(tkt, comment) {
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
    document.getElementById('maestro-retries').innerText = '1';
    document.getElementById('maestro-robot-status').innerText = 'Escalated to IT Engineer';
    document.getElementById('maestro-robot-status').className = 'badge badge-danger';
    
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
  window.state.isLoggedIn = true;
  window.showToast('Launching Hackathon Demo (Playtime ~35s)...', 'success');

  // Step 1: Redirect to Create Ticket and Pre-fill form
  navigate('create-ticket');
  document.getElementById('ticket-name').value = 'Judge Administrator';
  document.getElementById('ticket-dept').value = 'IT Operations';
  document.getElementById('ticket-title').value = 'Maestro Temporary Container Provisioning Request';
  document.getElementById('ticket-description').value = 'Need developer environment sandbox access for evaluation validation testing.';

  // Step 2: Auto Submit after 3 seconds
  setTimeout(() => {
    const name = document.getElementById('ticket-name').value;
    const dept = document.getElementById('ticket-dept').value;
    const title = document.getElementById('ticket-title').value;
    const desc = document.getElementById('ticket-description').value;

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
// Note: callers pass the click event explicitly to avoid reliance on
// the implicit global `event` object, which is unsupported in Firefox/Safari.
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
window.addEventListener('DOMContentLoaded', () => {
  // Generate 500 tickets initially
  window.state.tickets = window.generateTicketsDataset();

  navigate('landing');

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

  // Role Selector Switcher Event
  const roleSelect = document.getElementById('role-selector');
  if (roleSelect) {
    roleSelect.onchange = (e) => {
      handleRoleChange(e.target.value);
    };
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

  lucide.createIcons();
});
