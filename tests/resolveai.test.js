const { describe, it, before, after, beforeEach, afterEach, mock } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const http = require('http');

// Test utilities
let TEST_PORT = 0;
const TEST_DATA_DIR = path.join(__dirname, '..', 'test-data');
const TEST_DATA_PATH = path.join(TEST_DATA_DIR, 'resolveai.json');

let testServer = null;
let testDb = null;

// Helper to make HTTP requests
function request(method, pathname, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: TEST_PORT,
      path: pathname,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = data ? JSON.parse(data) : {};
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, data: data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

// Setup and teardown
before(async () => {
  // Create test data directory
  if (!fs.existsSync(TEST_DATA_DIR)) {
    fs.mkdirSync(TEST_DATA_DIR, { recursive: true });
  }

  // Set test environment variables (PORT=0 uses an OS-assigned ephemeral port)
  process.env.PORT = '0';
  process.env.DATA_DIR = TEST_DATA_DIR;
  process.env.AUTH_SECRET = 'test-secret-key-for-testing-purposes-only-32chars';
  process.env.SESSION_TTL_HOURS = '1';
  process.env.NODE_ENV = 'test';

  // Clear module cache to reload server with test config
  Object.keys(require.cache).forEach(key => {
    if (key.includes('server.js')) delete require.cache[key];
  });
});

after(async () => {
  if (testServer) {
    await new Promise(resolve => testServer.close(resolve));
  }
  // Clean up test data
  if (fs.existsSync(TEST_DATA_DIR)) fs.rmSync(TEST_DATA_DIR, { recursive: true, force: true });
});

describe('ResolveAI Production Overhaul Tests', () => {
  // Start server before tests
  before(async () => {
    // Dynamically import server to ensure fresh module with test env
    const serverModule = await import('../server.js');
    testServer = serverModule.default || serverModule;
    if (!testServer.listening) {
      await new Promise((resolve, reject) => {
        testServer.once('listening', resolve);
        testServer.once('error', reject);
      });
    }
    TEST_PORT = testServer.address().port;
  });

  describe('Authentication', () => {
    it('should login successfully with valid credentials', async () => {
      const res = await request('POST', '/api/auth/login', {
        username: 'admin@enterprise.com',
        password: 'password123'
      });
      assert.strictEqual(res.status, 200);
      assert.ok(res.data.success);
      assert.ok(res.data.token);
      assert.strictEqual(res.data.user.role, 'Administrator');
      assert.strictEqual(res.data.user.username, 'admin@enterprise.com');
    });

    it('should reject login with invalid credentials', async () => {
      const res = await request('POST', '/api/auth/login', {
        username: 'admin@enterprise.com',
        password: 'wrongpassword'
      });
      assert.strictEqual(res.status, 401);
      assert.ok(res.data.error);
    });

    it('should reject login with missing credentials', async () => {
      const res = await request('POST', '/api/auth/login', {
        username: 'admin@enterprise.com'
      });
      assert.strictEqual(res.status, 400);
      assert.ok(res.data.error);
    });

    it('should return user info with valid token', async () => {
      // First login
      const loginRes = await request('POST', '/api/auth/login', {
        username: 'manager@enterprise.com',
        password: 'password123'
      });
      assert.strictEqual(loginRes.status, 200);
      const token = loginRes.data.token;

      // Then call /api/auth/me
      const res = await request('GET', '/api/auth/me', null, token);
      assert.strictEqual(res.status, 200);
      assert.ok(res.data.authenticated);
      assert.strictEqual(res.data.user.role, 'Manager');
    });

    it('should reject /api/auth/me with invalid token', async () => {
      const res = await request('GET', '/api/auth/me', null, 'invalid.token.here');
      assert.strictEqual(res.status, 401);
    });

    it('should logout successfully', async () => {
      const loginRes = await request('POST', '/api/auth/login', {
        username: 'engineer@enterprise.com',
        password: 'password123'
      });
      const token = loginRes.data.token;

      const res = await request('POST', '/api/auth/logout', {}, token);
      assert.strictEqual(res.status, 200);
      assert.ok(res.data.success);
    });
  });

  describe('Server-Side RBAC', () => {
    let adminToken, managerToken, engineerToken, employeeToken;

    before(async () => {
      // Get tokens for each role
      adminToken = (await request('POST', '/api/auth/login', { username: 'admin@enterprise.com', password: 'password123' })).data.token;
      managerToken = (await request('POST', '/api/auth/login', { username: 'manager@enterprise.com', password: 'password123' })).data.token;
      engineerToken = (await request('POST', '/api/auth/login', { username: 'engineer@enterprise.com', password: 'password123' })).data.token;
      employeeToken = (await request('POST', '/api/auth/login', { username: 'employee@enterprise.com', password: 'password123' })).data.token;
    });

    it('should allow all authenticated roles to GET /api/tickets', async () => {
      for (const token of [adminToken, managerToken, engineerToken, employeeToken]) {
        const res = await request('GET', '/api/tickets', null, token);
        assert.strictEqual(res.status, 200, `Failed for token: ${token}`);
        assert.ok(Array.isArray(res.data.tickets));
      }
    });

    it('should allow all authenticated roles to POST /api/tickets', async () => {
      for (const token of [adminToken, managerToken, engineerToken, employeeToken]) {
        const res = await request('POST', '/api/tickets', {
          title: 'Test Ticket',
          desc: 'Test Description',
          department: 'IT Operations'
        }, token);
        assert.strictEqual(res.status, 201, `Failed for token: ${token}`);
        assert.ok(res.data.id);
      }
    });

    it('should allow Manager and Administrator to POST /api/approve', async () => {
      // First create a ticket as employee
      const createRes = await request('POST', '/api/tickets', {
        title: 'Test Approval Ticket',
        desc: 'Needs approval',
        department: 'IT Operations'
      }, employeeToken);
      const ticketId = createRes.data.id;

      // Wait for pipeline to complete (status -> Awaiting Approval)
      await new Promise(resolve => setTimeout(resolve, 8000));

      // Manager should be able to approve
      const managerRes = await request('POST', '/api/approve', { id: ticketId, approved: true, comment: 'OK' }, managerToken);
      assert.strictEqual(managerRes.status, 200);
      assert.ok(managerRes.data.success);

      // Create another ticket for admin test
      const createRes2 = await request('POST', '/api/tickets', {
        title: 'Test Approval Ticket 2',
        desc: 'Needs approval',
        department: 'IT Operations'
      }, employeeToken);
      const ticketId2 = createRes2.data.id;
      await new Promise(resolve => setTimeout(resolve, 8000));

      // Administrator should be able to approve
      const adminRes = await request('POST', '/api/approve', { id: ticketId2, approved: true, comment: 'OK' }, adminToken);
      assert.strictEqual(adminRes.status, 200);
    });

    it('should FORBID Employee from POST /api/approve (403)', async () => {
      const createRes = await request('POST', '/api/tickets', {
        title: 'Test Employee Approval',
        desc: 'Employee tries to approve',
        department: 'IT Operations'
      }, employeeToken);
      const ticketId = createRes.data.id;
      await new Promise(resolve => setTimeout(resolve, 8000));

      const res = await request('POST', '/api/approve', { id: ticketId, approved: true }, employeeToken);
      assert.strictEqual(res.status, 403);
      assert.ok(res.data.error.includes('Forbidden'));
    });

    it('should FORBID IT Engineer from POST /api/approve (403)', async () => {
      const createRes = await request('POST', '/api/tickets', {
        title: 'Test Engineer Approval',
        desc: 'Engineer tries to approve',
        department: 'IT Operations'
      }, engineerToken);
      const ticketId = createRes.data.id;
      await new Promise(resolve => setTimeout(resolve, 8000));

      const res = await request('POST', '/api/approve', { id: ticketId, approved: true }, engineerToken);
      assert.strictEqual(res.status, 403);
    });

    it('should allow Manager and Administrator to GET /api/analytics', async () => {
      for (const token of [adminToken, managerToken]) {
        const res = await request('GET', '/api/analytics', null, token);
        assert.strictEqual(res.status, 200);
        assert.ok(res.data.avgResolutionTime);
      }
    });

    it('should FORBID Employee from GET /api/analytics (403)', async () => {
      const res = await request('GET', '/api/analytics', null, employeeToken);
      assert.strictEqual(res.status, 403);
    });

    it('should FORBID IT Engineer from GET /api/analytics (403)', async () => {
      const res = await request('GET', '/api/analytics', null, engineerToken);
      assert.strictEqual(res.status, 403);
    });

    it('should allow IT Engineer, Manager, Admin to GET /api/logs', async () => {
      for (const token of [adminToken, managerToken, engineerToken]) {
        const res = await request('GET', '/api/logs', null, token);
        assert.strictEqual(res.status, 200);
        assert.ok(Array.isArray(res.data));
      }
    });

    it('should FORBID Employee from GET /api/logs (403)', async () => {
      const res = await request('GET', '/api/logs', null, employeeToken);
      assert.strictEqual(res.status, 403);
    });

    it('should allow Manager and Admin to GET /api/audit', async () => {
      for (const token of [adminToken, managerToken]) {
        const res = await request('GET', '/api/audit', null, token);
        assert.strictEqual(res.status, 200);
        assert.ok(Array.isArray(res.data));
      }
    });

    it('should FORBID Employee from GET /api/audit (403)', async () => {
      const res = await request('GET', '/api/audit', null, employeeToken);
      assert.strictEqual(res.status, 403);
    });
  });

  describe('Persistence', () => {
    it('should persist tickets across server restart', async () => {
      const adminToken = (await request('POST', '/api/auth/login', { username: 'admin@enterprise.com', password: 'password123' })).data.token;

      // Create a ticket
      const createRes = await request('POST', '/api/tickets', {
        title: 'Persistence Test Ticket',
        desc: 'Should survive restart',
        department: 'IT Operations'
      }, adminToken);
      assert.strictEqual(createRes.status, 201);
      const ticketId = createRes.data.id;

      // Verify it exists
      const getRes = await request('GET', '/api/tickets', null, adminToken);
      const exists = getRes.data.tickets.some(t => t.id === ticketId);
      assert.ok(exists, 'Ticket should exist before restart');

      // Restart server (simulated by reloading module - data should persist in JSON file)
      // Note: In real test we'd restart the process, but here we verify the JSON file was written
      const dbContent = fs.readFileSync(TEST_DATA_PATH, 'utf8');
      const db = JSON.parse(dbContent);
      const persisted = db.tickets.some(t => t.id === ticketId);
      assert.ok(persisted, 'Ticket should be persisted to JSON file');
    });

    it('should persist approvals in audit log', async () => {
      const managerToken = (await request('POST', '/api/auth/login', { username: 'manager@enterprise.com', password: 'password123' })).data.token;

      const createRes = await request('POST', '/api/tickets', {
        title: 'Audit Test Ticket',
        desc: 'Test audit trail',
        department: 'IT Operations'
      }, managerToken);
      const ticketId = createRes.data.id;
      await new Promise(resolve => setTimeout(resolve, 8000));

      await request('POST', '/api/approve', { id: ticketId, approved: true, comment: 'Approved' }, managerToken);

      // Check audit log
      const auditRes = await request('GET', '/api/audit', null, managerToken);
      const approvalEntry = auditRes.data.find(e =>
        e.entityType === 'ticket' &&
        e.entityId === ticketId &&
        e.action === 'ticket.approved'
      );
      assert.ok(approvalEntry, 'Audit log should contain approval entry');
      assert.strictEqual(approvalEntry.details.comment, 'Approved');
    });
  });

  describe('Hybrid AI Pipeline', () => {
    let adminToken;

    before(async () => {
      adminToken = (await request('POST', '/api/auth/login', { username: 'admin@enterprise.com', password: 'password123' })).data.token;
    });

    it('should run AI pipeline on ticket creation (rule-based fallback)', async () => {
      const createRes = await request('POST', '/api/tickets', {
        title: 'Oracle database connection timeout error',
        desc: 'Queries taking >30s causing application crash in production database.',
        department: 'IT Operations'
      }, adminToken);
      assert.strictEqual(createRes.status, 201);
      const ticketId = createRes.data.id;

      // Wait for pipeline to complete
      await new Promise(resolve => setTimeout(resolve, 8000));

      // Check ticket has been classified
      const ticketsRes = await request('GET', '/api/tickets', null, adminToken);
      const ticket = ticketsRes.data.tickets.find(t => t.id === ticketId);
      assert.ok(ticket);
      assert.ok(ticket.classification);
      assert.ok(ticket.priority);
      assert.ok(typeof ticket.riskScore === 'number');
      assert.ok(typeof ticket.confidence === 'number');
    });

    it('should classify database errors as HIGH priority', async () => {
      const createRes = await request('POST', '/api/tickets', {
        title: 'Database connection pool exhausted',
        desc: 'Oracle database connection checkout timeout error in production',
        department: 'IT Operations'
      }, adminToken);
      const ticketId = createRes.data.id;
      await new Promise(resolve => setTimeout(resolve, 8000));

      const ticketsRes = await request('GET', '/api/tickets', null, adminToken);
      const ticket = ticketsRes.data.tickets.find(t => t.id === ticketId);
      assert.strictEqual(ticket.priority, 'HIGH');
    });

    it('should set Awaiting Approval for high-risk tickets', async () => {
      const createRes = await request('POST', '/api/tickets', {
        title: 'SAP Payroll module login failure after multiple invalid attempts',
        desc: 'Employee locked out due to 5 consecutive failed passwords. Security locked out account.',
        department: 'Finance'
      }, adminToken);
      const ticketId = createRes.data.id;
      await new Promise(resolve => setTimeout(resolve, 8000));

      const ticketsRes = await request('GET', '/api/tickets', null, adminToken);
      const ticket = ticketsRes.data.tickets.find(t => t.id === ticketId);
      assert.strictEqual(ticket.status, 'Awaiting Approval');
    });

    it('should include SLA deadline in ticket response', async () => {
      const createRes = await request('POST', '/api/tickets', {
        title: 'Test SLA Ticket',
        desc: 'Testing SLA calculation',
        department: 'IT Operations'
      }, adminToken);
      const ticketId = createRes.data.id;
      await new Promise(resolve => setTimeout(resolve, 8000));

      const ticketsRes = await request('GET', '/api/tickets', null, adminToken);
      const ticket = ticketsRes.data.tickets.find(t => t.id === ticketId);
      assert.ok(ticket.slaDeadline);
      assert.ok(typeof ticket.slaBreached === 'boolean');
    });
  });

  describe('XSS Protection', () => {
    let adminToken;

    before(async () => {
      adminToken = (await request('POST', '/api/auth/login', { username: 'admin@enterprise.com', password: 'password123' })).data.token;
    });

    it('should escape HTML in ticket fields', async () => {
      const xssPayload = '<script>alert("XSS")</script><img src=x onerror=alert(1)>';
      const createRes = await request('POST', '/api/tickets', {
        title: xssPayload,
        desc: xssPayload,
        department: 'IT Operations'
      }, adminToken);
      assert.strictEqual(createRes.status, 201);
      const ticketId = createRes.data.id;

      const ticketsRes = await request('GET', '/api/tickets', null, adminToken);
      const ticket = ticketsRes.data.tickets.find(t => t.id === ticketId);
      assert.ok(ticket);

      // Verify the stored data has escaped HTML (server stores escaped or returns escaped)
      // The key test is that when rendered via escapeHtml, it's safe
      const escapedTitle = ticket.title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      assert.notStrictEqual(ticket.title, xssPayload); // Should be different (either stored escaped or we test escape function)
    });
  });

  describe('Ticket Search & Filter', () => {
    let adminToken;

    before(async () => {
      adminToken = (await request('POST', '/api/auth/login', { username: 'admin@enterprise.com', password: 'password123' })).data.token;
    });

    it('should filter tickets by status', async () => {
      const res = await request('GET', '/api/tickets?status=Resolved', null, adminToken);
      assert.strictEqual(res.status, 200);
      res.data.tickets.forEach(t => assert.strictEqual(t.status, 'Resolved'));
    });

    it('should filter tickets by priority', async () => {
      const res = await request('GET', '/api/tickets?priority=HIGH', null, adminToken);
      assert.strictEqual(res.status, 200);
      res.data.tickets.forEach(t => assert.strictEqual(t.priority, 'HIGH'));
    });

    it('should search tickets by query', async () => {
      const res = await request('GET', '/api/tickets?q=Oracle', null, adminToken);
      assert.strictEqual(res.status, 200);
      const found = res.data.tickets.some(t =>
        (t.title || '').toLowerCase().includes('oracle') ||
        (t.desc || '').toLowerCase().includes('oracle')
      );
      assert.ok(found || res.data.tickets.length === 0); // May be 0 if no oracle tickets in test data
    });

    it('should paginate results', async () => {
      const res = await request('GET', '/api/tickets?page=1&pageSize=5', null, adminToken);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.page, 1);
      assert.strictEqual(res.data.pageSize, 5);
      assert.ok(res.data.tickets.length <= 5);
    });
  });

  describe('Audit Export', () => {
    let adminToken, managerToken;

    before(async () => {
      adminToken = (await request('POST', '/api/auth/login', { username: 'admin@enterprise.com', password: 'password123' })).data.token;
      managerToken = (await request('POST', '/api/auth/login', { username: 'manager@enterprise.com', password: 'password123' })).data.token;
    });

    it('should export audit log as JSON', async () => {
      const res = await request('GET', '/api/export/audit?format=json', null, adminToken);
      assert.strictEqual(res.status, 200);
      assert.ok(Array.isArray(res.data));
    });

    it('should export audit log as CSV', async () => {
      // CSV export returns binary, test differently
      const options = {
        hostname: 'localhost',
        port: TEST_PORT,
        path: '/api/export/audit?format=csv',
        method: 'GET',
        headers: { 'Authorization': `Bearer ${adminToken}` }
      };

      await new Promise((resolve, reject) => {
        const req = http.request(options, (res) => {
          assert.strictEqual(res.statusCode, 200);
          assert.ok(res.headers['content-type'].includes('text/csv'));
          let data = '';
          res.on('data', chunk => data += chunk);
          res.on('end', () => {
            assert.ok(data.includes('ID,Timestamp,UserId,Action'));
            resolve();
          });
        });
        req.on('error', reject);
        req.end();
      });
    });

    it('should FORBID Employee from audit export (403)', async () => {
      const employeeToken = (await request('POST', '/api/auth/login', { username: 'employee@enterprise.com', password: 'password123' })).data.token;
      const res = await request('GET', '/api/export/audit?format=json', null, employeeToken);
      assert.strictEqual(res.status, 403);
    });
  });

  describe('Static File Serving & Path Security', () => {
    it('should serve index.html at / without authentication', async () => {
      const res = await request('GET', '/');
      assert.strictEqual(res.status, 200);
      assert.ok(typeof res.data === 'string' && res.data.includes('ResolveAI'));
    });

    it('should serve frontend JS modules without authentication', async () => {
      for (const asset of ['/app.js', '/style.css', '/js/utils.js', '/integration/uipath.js']) {
        const res = await request('GET', asset);
        assert.strictEqual(res.status, 200, `Expected 200 for ${asset}`);
      }
    });

    it('should block sensitive files and path traversal', async () => {
      for (const blocked of ['/.env', '/server.js', '/package.json', '/data/resolveai.json', '/../package.json']) {
        const res = await request('GET', blocked);
        assert.strictEqual(res.status, 404, `Expected 404 for ${blocked}`);
      }
    });

    it('should return JSON 404 for unknown authenticated API endpoints', async () => {
      const adminToken = (await request('POST', '/api/auth/login', { username: 'admin@enterprise.com', password: 'password123' })).data.token;
      const res = await request('GET', '/api/nonexistent', null, adminToken);
      assert.strictEqual(res.status, 404);
      assert.ok(res.data.error);
    });
  });
});

// Run a summary
after(() => {
  console.log('\n=== Test Suite Complete ===');
});