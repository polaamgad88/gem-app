// Loaded once by the GEM shell. HR credentials live only in this document.
(() => {
  'use strict';
  // A file iframe has no shared HTTP origin or /zenhr/api route.
  if (location.protocol === 'file:') return;
  if (window.parent !== window && window.parent.GemHR) {
    window.GemHR = window.parent.GemHR;
    return;
  }
  // Route this prefix to the HR service, including its /api path.
  const base = '/zenhr/api';
  // Only the GEM shell supplies an Operations session. The standalone
  // HR test page keeps the separate local login flow.
  const sso = Boolean(document.getElementById('main-frame'));
  const session = () => localStorage.getItem('access_token');
  let token, generation = 0;
  if (sso) window.addEventListener('storage', event => {
    if (event.key !== null && event.key !== 'access_token') return;
    generation++;
    const frame = document.getElementById('main-frame');
    if (frame?.getAttribute('src')?.includes('hr/')) frame.src = frame.src;
  });
  async function request(path, data, bearer = token) {
    const version = generation;
    const headers = {Accept:'application/json'};
    const gem = sso && session();
    if (sso && !gem) throw new Error('Sign in to GEM to access HR.');
    if (gem) headers.Authorization = 'GemSession ' + gem;
    else if (bearer) headers.Authorization = 'Bearer ' + bearer;
    const upload = data instanceof FormData || Object.prototype.toString.call(data) === '[object FormData]';
    if (data && !upload) headers['Content-Type'] = 'application/json';
    const response = await fetch(base + path, {
      method:data ? 'POST' : 'GET', headers, credentials:'omit', redirect:'error',
      cache:'no-store', signal:AbortSignal.timeout(30000),
      body:upload ? data : JSON.stringify(data)
    });
    const result = await response.json().catch(() => null);
    if ((sso && gem !== session()) || version !== generation) throw new Error('HR session changed');
    if (response.status === 401 || (response.status === 422 && result?.message === 'Invalid token')) token = null;
    if (!result || typeof result !== 'object') throw Object.assign(new Error('HR API unavailable · ' + base), response.status===404 ? {status:404} : {});
    if (!response.ok) throw Object.assign(new Error(result.message || 'HTTP ' + response.status), {status:response.status});
    return result;
  }
  // Kept in memory for the HR pages and dropped with the session.
  let kept = {};
  async function memo(key, load) {
    const owner = generation + '|' + (sso ? session() : token);
    const old = kept[key];
    if (old && old.owner === owner && Date.now() - old.at < 300000) return JSON.parse(old.value);
    const value = await load();
    kept[key] = {owner, at:Date.now(), value:JSON.stringify(value)};
    return value;
  }
  async function logout() {
    const old = token;
    token = null;
    kept = {};
    generation++;
    if (old) await request('/auth/logout', {}, old);
  }
  // Menu items hidden for everyone. The pages still work. Delete a name to bring its item back.
  const parked = [
    // The same screen as another item
    'time-logs', 'time-leaves', 'time-shifts', 'report-employee-info', 'report-employee-attendance',
    'report-leave-movements', 'report-payroll', 'report-advances',
    // Not needed now
    'workflow-tasks', 'report-misc-requests', 'time-carryover', 'workflow-templates', 'workflow-feedback',
    'report-competencies', 'finance-flights', 'report-flight-movements', 'finance-parttime',
    'finance-project-timeline', 'finance-timeline-comparison', 'finance-project-summary',
    'report-bank-nonpayroll', 'report-competitive-ratio'
  ];
  window.GemHR = Object.freeze({
    sso, parked,
    signedIn: () => Boolean(sso ? session() : token),
    async login(values) {
      if (sso) throw new Error('Use the GEM login');
      const response = await request('/auth/login', values, null);
      if (!response.access_token) throw new Error('Invalid HR response');
      token = response.access_token;
      generation++;
    },
    request, logout, memo, forget: () => { kept = {}; }
  });
  document.getElementById('logout-btn')?.addEventListener('click', () => logout().catch(() => {}));
  window.addEventListener('pagehide', () => { token = null; generation++; });
})();