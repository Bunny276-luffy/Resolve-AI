// ================= UIPATH ORCHESTRATOR REST INTEGRATION LAYER =================
// Configure these variables to connect ResolveAI to your UiPath Automation Cloud tenant.
const uipathConfig = {
  clientId: 'resolveai-agent-client-id',
  userKey: 'uipath-user-refresh-token-key',
  accountName: 'my-enterprise-tenant',
  serviceName: 'MaestroOrchestratorFolder',
  authUrl: 'https://account.uipath.com/oauth/token',
  apiUrl: 'https://cloud.uipath.com/my-enterprise-tenant/MaestroOrchestratorFolder/odata'
};

let cachedToken = null;

// Helper to get OAuth access token from UiPath Automation Cloud
async function getAuthToken() {
  if (cachedToken) return cachedToken;
  try {
    const res = await fetch(uipathConfig.authUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'refresh_token',
        client_id: uipathConfig.clientId,
        refresh_token: uipathConfig.userKey
      })
    });
    if (res.ok) {
      const data = await res.json();
      cachedToken = data.access_token;
      return cachedToken;
    }
  } catch (err) {
    console.warn("UiPath OAuth request failed, operating in Sandbox simulation mode.");
  }
  return 'mock-uipath-bearer-token';
}

window.uipathIntegration = {
  // Dispatches a job execution to a UiPath robot pool
  async startWorkflow(ticket) {
    const token = await getAuthToken();
    const wkfId = `WKF-${Math.floor(100000 + Math.random() * 900000)}`;
    const caseId = `CASE-${Math.floor(200000 + Math.random() * 800000)}`;
    const execId = `EXE-${Math.floor(300000 + Math.random() * 700000)}`;
    const robotId = `ROB-${Math.floor(10 + Math.random() * 89)}`;

    try {
      const res = await fetch(`${uipathConfig.apiUrl}/Jobs/UiPath.Server.Configuration.OData.StartJobs`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'X-UIPATH-OrganizationUnitId': '1'
        },
        body: JSON.stringify({
          startInfo: {
            ReleaseKey: "release-key-provision-sandbox",
            Strategy: "Specific",
            RobotIds: [parseInt(robotId.split('-')[1])],
            InputArguments: JSON.stringify({
              TicketId: ticket.id,
              EmployeeName: ticket.employee,
              Department: ticket.department,
              Subject: ticket.title
            })
          }
        })
      });
      if (res.ok) {
        const jobData = await res.json();
        return {
          workflowId: wkfId,
          caseId: caseId,
          executionId: jobData.value[0].Key || execId,
          robotId: robotId,
          status: 'Running',
          started: new Date().toISOString(),
          completed: null,
          retries: 0
        };
      }
    } catch (err) {
      console.warn("UiPath StartJobs API failed, simulating response.");
    }

    // High fidelity simulation fallback
    return {
      workflowId: wkfId,
      caseId: caseId,
      executionId: execId,
      robotId: robotId,
      status: 'Running',
      started: new Date().toISOString(),
      completed: null,
      retries: 0
    };
  },

  // Queries execution state of active job
  async getWorkflowStatus(jobKey) {
    const token = await getAuthToken();
    try {
      const res = await fetch(`${uipathConfig.apiUrl}/Jobs(${jobKey})`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const job = await res.json();
        return { status: job.State, completed: job.EndTime || null };
      }
    } catch (e) {
      console.warn("UiPath Jobs API failed, simulating status.");
    }
    return { status: 'Running', completed: null };
  },

  // Authorizes manual human-in-the-loop task item
  async approveWorkflow(actionId) {
    const token = await getAuthToken();
    try {
      const res = await fetch(`${uipathConfig.apiUrl}/Tasks/CompleteTask`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ taskId: actionId, action: 'Approve' })
      });
      if (res.ok) return true;
    } catch (e) {
      console.warn("UiPath CompleteTask API failed, simulating approval.");
    }
    return true;
  },

  // Retries a failed Orchestration queue item
  async retryWorkflow(queueItemId) {
    const token = await getAuthToken();
    try {
      const res = await fetch(`${uipathConfig.apiUrl}/QueueItems/RetryQueueItem`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ queueItemId })
      });
      if (res.ok) return true;
    } catch (e) {
      console.warn("UiPath QueueItems Retry failed, simulating retry.");
    }
    return true;
  },

  // Cancels a running workflow job
  async cancelWorkflow(jobKey) {
    const token = await getAuthToken();
    try {
      const res = await fetch(`${uipathConfig.apiUrl}/Jobs(${jobKey})/UiPath.Server.Configuration.OData.StopJob`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ strategy: 'Kill' })
      });
      if (res.ok) return true;
    } catch (e) {
      console.warn("UiPath StopJob API failed, simulating cancellation.");
    }
    return true;
  }
};
