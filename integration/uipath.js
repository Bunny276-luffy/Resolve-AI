// ================= UIPATH ORCHESTRATOR REST INTEGRATION LAYER =================
// Configure these variables to connect ResolveAI to your UiPath Automation Cloud tenant.
// Values are loaded from environment variables (parsed from .env by server.js and passed via process.env)
// For browser/offline mode, these will be undefined and the mock fallback will be used.

const runtimeEnv = (typeof process !== 'undefined' && process && process.env) ? process.env : {};

const uipathConfig = {
  clientId: runtimeEnv.UIPATH_CLIENT_ID || '',
  userKey: runtimeEnv.UIPATH_USER_KEY || '',
  accountName: runtimeEnv.UIPATH_ACCOUNT_NAME || '',
  serviceName: runtimeEnv.UIPATH_SERVICE_NAME || 'MaestroOrchestratorFolder',
  authUrl: runtimeEnv.UIPATH_AUTH_URL || 'https://account.uipath.com/oauth/token',
  apiUrl: runtimeEnv.UIPATH_API_URL || (runtimeEnv.UIPATH_ACCOUNT_NAME
    ? `https://cloud.uipath.com/${runtimeEnv.UIPATH_ACCOUNT_NAME}/${runtimeEnv.UIPATH_SERVICE_NAME || 'MaestroOrchestratorFolder'}/odata`
    : '')
};

function isUiPathConfigured() {
  return Boolean(uipathConfig.clientId && uipathConfig.userKey && uipathConfig.apiUrl);
}

let cachedToken = null;

// Helper to get OAuth access token from UiPath Automation Cloud
async function getAuthToken() {
  if (!isUiPathConfigured()) return null;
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
      console.log(`[${new Date().toISOString()}] UiPath: Auth token acquired successfully`);
      return cachedToken;
    }
    console.warn(`[${new Date().toISOString()}] UiPath: OAuth request failed (${res.status}), operating in Sandbox simulation mode.`);
  } catch (err) {
    console.warn(`[${new Date().toISOString()}] UiPath: OAuth request error: ${err.message}, operating in Sandbox simulation mode.`);
  }
  return null;
}

const uipathIntegration = {
  // Dispatches a job execution to a UiPath robot pool
  async startWorkflow(ticket) {
    const token = await getAuthToken();
    const wkfId = `WKF-${Math.floor(100000 + Math.random() * 900000)}`;
    const caseId = `CASE-${Math.floor(200000 + Math.random() * 800000)}`;
    const execId = `EXE-${Math.floor(300000 + Math.random() * 700000)}`;
    const robotId = `ROB-${Math.floor(10 + Math.random() * 89)}`;

    console.log(`[${new Date().toISOString()}] UiPath: Starting workflow ${wkfId} for ticket ${ticket ? ticket.id : 'unknown'}`);

    if (token && isUiPathConfigured()) {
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
              ReleaseKey: 'release-key-provision-sandbox',
              Strategy: 'Specific',
              RobotIds: [parseInt(robotId.split('-')[1], 10)],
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
          console.log(`[${new Date().toISOString()}] UiPath: Job started successfully`);
          return {
            workflowId: wkfId,
            caseId: caseId,
            executionId: (jobData.value && jobData.value[0] && jobData.value[0].Key) || execId,
            robotId: robotId,
            status: 'Running',
            started: new Date().toISOString(),
            completed: null,
            retries: 0
          };
        }
        console.warn(`[${new Date().toISOString()}] UiPath: StartJobs API failed (${res.status}), simulating response.`);
      } catch (err) {
        console.warn(`[${new Date().toISOString()}] UiPath: StartJobs API error: ${err.message}, simulating response.`);
      }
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
    if (token && isUiPathConfigured()) {
      try {
        const res = await fetch(`${uipathConfig.apiUrl}/Jobs(${encodeURIComponent(jobKey)})`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const job = await res.json();
          return { status: job.State, completed: job.EndTime || null };
        }
      } catch (e) {
        console.warn(`[${new Date().toISOString()}] UiPath: Jobs API failed, simulating status.`);
      }
    }
    return { status: 'Running', completed: null };
  },

  // Authorizes manual human-in-the-loop task item
  async approveWorkflow(actionId) {
    const token = await getAuthToken();
    if (token && isUiPathConfigured()) {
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
        console.warn(`[${new Date().toISOString()}] UiPath: CompleteTask API failed, simulating approval.`);
      }
    }
    return true;
  },

  // Retries a failed Orchestration queue item
  async retryWorkflow(queueItemId) {
    const token = await getAuthToken();
    if (token && isUiPathConfigured()) {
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
        console.warn(`[${new Date().toISOString()}] UiPath: QueueItems Retry failed, simulating retry.`);
      }
    }
    return true;
  },

  // Cancels a running workflow job
  async cancelWorkflow(jobKey) {
    const token = await getAuthToken();
    if (token && isUiPathConfigured()) {
      try {
        const res = await fetch(`${uipathConfig.apiUrl}/Jobs(${encodeURIComponent(jobKey)})/UiPath.Server.Configuration.OData.StopJob`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ strategy: 'Kill' })
        });
        if (res.ok) return true;
      } catch (e) {
        console.warn(`[${new Date().toISOString()}] UiPath: StopJob API failed, simulating cancellation.`);
      }
    }
    return true;
  }
};

if (typeof window !== 'undefined') {
  window.uipathIntegration = uipathIntegration;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = uipathIntegration;
}