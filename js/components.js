window.showToast = function(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;

  let iconName = 'info';
  if (type === 'success') iconName = 'check-circle';
  if (type === 'error') iconName = 'alert-triangle';

  toast.innerHTML = `<i data-lucide="${iconName}"></i> <span>${window.escapeHtml(message)}</span>`;
  container.appendChild(toast);
  if (typeof lucide !== 'undefined') lucide.createIcons();

  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
};

// Renders dynamic overlay details for an incident
window.renderIncidentDetails = function(tkt) {
  let modal = document.getElementById('incident-details-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'incident-details-modal';
    modal.className = 'modal-backdrop';
    document.body.appendChild(modal);
  }

  const priorityBadge = tkt.priority === 'HIGH' ? 'badge-danger' : (tkt.priority === 'MEDIUM' ? 'badge-warning' : 'badge-primary');

  // Render structure
  modal.innerHTML = `
    <div class="modal-content glass">
      <div class="modal-header">
        <div>
          <h2>Incident Details: ${window.escapeHtml(tkt.id)}</h2>
          <span style="color: var(--text-muted); font-size: 0.85rem;">Ingested: ${window.escapeHtml(tkt.date)}</span>
        </div>
        <button class="modal-close-btn" id="close-details-btn">&times;</button>
      </div>

      <div class="modal-body-layout">
        <div class="modal-main-col">
          <div class="info-section-group">
            <h3>Subject</h3>
            <p style="font-weight: 600; font-size: 1.1rem; margin-bottom: 16px;">${window.escapeHtml(tkt.title)}</p>

            <h3>Description</h3>
            <p style="font-size: 0.95rem; line-height: 1.6; margin-bottom: 20px; color: var(--text-muted);">${window.escapeHtml(tkt.desc)}</p>
          </div>

          <div class="grid-2-col" style="margin-bottom: 24px;">
            <div class="info-box glass">
              <span class="info-box-label">Suggested Solution</span>
              <p style="font-weight: 600; color: var(--primary);">${window.escapeHtml(tkt.solution || 'Run RPA system setup.')}</p>
            </div>
            <div class="info-box glass">
              <span class="info-box-label">Root Cause Analysis</span>
              <p style="font-weight: 600; color: var(--danger);">${window.escapeHtml(tkt.rootCause || 'Under review...')}</p>
            </div>
          </div>

          <div class="info-section-group">
            <h3>UiPath Maestro Execution History</h3>
            <div class="history-timeline">
              <div class="history-item">
                <span class="history-dot"></span>
                <div class="history-details">
                  <span class="history-title">Robot VM-004 Dispatched</span>
                  <span class="history-time">10:14 AM</span>
                </div>
              </div>
              <div class="history-item">
                <span class="history-dot" style="background: var(--success);"></span>
                <div class="history-details">
                  <span class="history-title">Execution Completed (Duration: 12s)</span>
                  <span class="history-time">10:14 AM</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="modal-side-col">
          <div class="side-card glass">
            <h3>AI Triaging Output</h3>
            <div style="display: flex; flex-direction: column; gap: 12px; margin-top: 16px;">
              <div>
                <span class="info-box-label">Classification</span>
                <span class="badge badge-primary">${window.escapeHtml(tkt.classification)}</span>
              </div>
              <div>
                <span class="info-box-label">Priority Impact</span>
                <span class="badge ${priorityBadge}">${window.escapeHtml(tkt.priority)}</span>
              </div>
              <div>
                <span class="info-box-label">Confidence</span>
                <span style="font-weight: 700; color: var(--success);">${Math.floor((tkt.confidence || 0) * 100)}%</span>
              </div>
            </div>
          </div>

          <div class="side-card glass" style="margin-top: 20px;">
            <h3>Manager Approvals</h3>
            <div style="margin-top: 12px; font-size: 0.85rem;">
              ${tkt.approvals && tkt.approvals.length > 0 ? tkt.approvals.map(a => `
                <div style="border-bottom: 1px solid var(--border-color); padding-bottom: 8px; margin-bottom: 8px;">
                  <p><strong>${window.escapeHtml(a.user)}</strong>: <span style="color: ${a.action === 'Rejected' ? 'var(--danger)' : 'var(--success)'};">${window.escapeHtml(a.action)}</span></p>
                  <p style="color: var(--text-muted); font-size: 0.75rem;">${window.escapeHtml(a.comment || '')}</p>
                </div>
              `).join('') : '<p style="color: var(--text-muted);">No approvals registered yet.</p>'}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  modal.style.display = 'flex';

  const closeBtn = document.getElementById('close-details-btn');
  if (closeBtn) {
    closeBtn.onclick = () => {
      modal.style.display = 'none';
    };
  }
  modal.onclick = (e) => {
    if (e.target === modal) modal.style.display = 'none';
  };
};

// Renders detailed Manager approval screen
window.renderHumanApproval = function(tkt, onActionComplete) {
  const container = document.getElementById('approval-details-card');
  if (!container) return;

  const priorityBadge = tkt.priority === 'HIGH' ? 'badge-danger' : (tkt.priority === 'MEDIUM' ? 'badge-warning' : 'badge-primary');

  container.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
      <h2>Ticket Review: ${window.escapeHtml(tkt.id)}</h2>
      <span class="badge badge-danger">Manager Review Required</span>
    </div>

    <div style="grid-template-columns: 1fr 1fr; display: grid; gap: 20px; margin-bottom: 24px;">
      <div>
        <p style="font-size: 0.8rem; color: var(--text-muted);">EMPLOYEE</p>
        <p style="font-weight: 600;">${window.escapeHtml(tkt.employee)}</p>
      </div>
      <div>
        <p style="font-size: 0.8rem; color: var(--text-muted);">DEPARTMENT</p>
        <p style="font-weight: 600;">${window.escapeHtml(tkt.department)}</p>
      </div>
    </div>

    <div style="margin-bottom: 24px;">
      <p style="font-size: 0.8rem; color: var(--text-muted);">SUBJECT</p>
      <p style="font-weight: 600; font-size: 1.05rem;">${window.escapeHtml(tkt.title)}</p>
    </div>

    <div style="margin-bottom: 24px;">
      <p style="font-size: 0.8rem; color: var(--text-muted);">DESCRIPTION</p>
      <p style="font-size: 0.9rem; line-height: 1.5; color: var(--text-main);">${window.escapeHtml(tkt.desc)}</p>
    </div>

    <div class="grid-3-col" style="margin-bottom: 24px;">
      <div class="info-box glass">
        <span class="info-box-label">Business Impact</span>
        <p style="font-weight: 600;">${window.escapeHtml(tkt.businessImpact || 'Medium Impact')}</p>
      </div>
      <div class="info-box glass">
        <span class="info-box-label">Risk Score</span>
        <p style="font-weight: 600; color: var(--warning);">${window.escapeHtml(tkt.riskScore || '0.35')}</p>
      </div>
      <div class="info-box glass">
        <span class="info-box-label">AI Priority Suggestion</span>
        <span class="badge ${priorityBadge}">${window.escapeHtml(tkt.priority)}</span>
      </div>
    </div>

    <div style="padding: 16px; background: var(--primary-light); border-left: 4px solid var(--primary); border-radius: 4px; margin-bottom: 24px;">
      <div style="display: flex; align-items: center; gap: 8px; font-weight: 700; color: var(--primary); margin-bottom: 6px;">
        <i data-lucide="sparkles" style="width: 16px;"></i> ResolveAI Intelligent Recommendation
      </div>
      <p style="font-size: 0.85rem; line-height: 1.5;">${window.escapeHtml(tkt.explanation || 'Run automated reset scripts.')}</p>
    </div>
  `;

  if (typeof lucide !== 'undefined') lucide.createIcons();

  // Attach button triggers to the action card
  const submitBtn = document.querySelector('#approval-page .action-buttons button.btn-primary');
  const rejectBtn = document.querySelector('#approval-page .action-buttons button.btn-secondary');

  if (submitBtn && rejectBtn) {
    submitBtn.onclick = async () => {
      const commentEl = document.getElementById('approval-comment');
      const comment = commentEl ? commentEl.value : '';
      submitBtn.disabled = true;
      try {
        await window.approveTicket(tkt.id, true, comment);
        window.showToast(`Ticket ${tkt.id} Approved. Dispatching UiPath Maestro robots.`, 'success');
        onActionComplete(tkt, true, comment);
      } catch (err) {
        window.showToast(err.message, 'error');
      } finally {
        submitBtn.disabled = false;
      }
    };

    rejectBtn.onclick = async () => {
      const commentEl = document.getElementById('approval-comment');
      const comment = commentEl ? commentEl.value : '';
      rejectBtn.disabled = true;
      try {
        await window.approveTicket(tkt.id, false, comment);
        window.showToast(`Ticket ${tkt.id} Rejected.`, 'info');
        onActionComplete(tkt, false, comment);
      } catch (err) {
        window.showToast(err.message, 'error');
      } finally {
        rejectBtn.disabled = false;
      }
    };
  }
};

// Renders loading skeletons inside tables or graphs
window.renderTableSkeletons = function(tbodyId, colsCount = 6, rowsCount = 3) {
  const tbody = document.getElementById(tbodyId);
  if (!tbody) return;
  tbody.innerHTML = '';

  for (let r = 0; r < rowsCount; r++) {
    const tr = document.createElement('tr');
    for (let c = 0; c < colsCount; c++) {
      tr.innerHTML += `<td><div class="skeleton" style="height: 16px; width: ${60 + Math.random() * 40}%;"></div></td>`;
    }
    tbody.appendChild(tr);
  }
};

// Renders the notifications panel dropdown
window.renderNotificationCenter = function() {
  const container = document.getElementById('notification-dropdown');
  if (!container) return;

  container.innerHTML = `
    <div class="dropdown-header">
      <h4>System Notifications</h4>
      <button class="clear-notif-btn" id="clear-notifications-btn">Clear All</button>
    </div>
    <div class="dropdown-body">
      ${(window.state.notifications || []).map(n => {
        const safeType = ['warning', 'success', 'info', 'error'].includes(n.type) ? n.type : 'info';
        return `
        <div class="dropdown-item ${safeType}">
          <p>${window.escapeHtml(n.message)}</p>
          <span class="dropdown-item-time">${window.escapeHtml(n.time)}</span>
        </div>
      `;
      }).join('')}
    </div>
  `;

  const clearBtn = document.getElementById('clear-notifications-btn');
  if (clearBtn) {
    clearBtn.onclick = (e) => {
      e.stopPropagation();
      window.state.notifications = [];
      window.renderNotificationCenter();
    };
  }
};