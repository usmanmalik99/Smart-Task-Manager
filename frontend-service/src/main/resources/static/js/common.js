
const App = (() => {
  const u$manAccessKey = 'stm.accessToken';
  const malikRefreshKey = 'stm.refreshToken';
  const malikUserKey = 'stm.user';
  const u$manPendingEmailKey = 'stm.pendingEmail';
  const malikLastCodeKey = 'stm.lastCode';
  const API_BASE = window.location.port === '3000' ? 'http://localhost:8080' : '';

  const taskStatusMeta = {
    TODO: {label: 'To do', className: 'pill pill-warning'},
    IN_PROGRESS: {label: 'In progress', className: 'pill pill-info'},
    COMPLETED: {label: 'Completed', className: 'pill pill-success'}
  };
  const priorityMeta = {
    LOW: {label: 'Low', className: 'notice-chip'},
    MEDIUM: {label: 'Medium', className: 'notice-chip'},
    HIGH: {label: 'High', className: 'notice-chip'}
  };

  const getAccessToken = () => localStorage.getItem(u$manAccessKey);
  const getRefreshToken = () => localStorage.getItem(malikRefreshKey);
  const getStoredUser = () => {
    try { return JSON.parse(localStorage.getItem(malikUserKey) || 'null'); } catch { return null; }
  };
  const setPendingEmail = (email) => localStorage.setItem(u$manPendingEmailKey, email || '');
  const getPendingEmail = () => localStorage.getItem(u$manPendingEmailKey) || '';
  const setLastCode = (code) => localStorage.setItem(malikLastCodeKey, code || '');
  const getLastCode = () => localStorage.getItem(malikLastCodeKey) || '';

  const clearAuth = () => {
    localStorage.removeItem(u$manAccessKey);
    localStorage.removeItem(malikRefreshKey);
    localStorage.removeItem(malikUserKey);
  };

  const storeAuth = (payload) => {
    if (payload.accessToken) localStorage.setItem(u$manAccessKey, payload.accessToken);
    if (payload.refreshToken) localStorage.setItem(malikRefreshKey, payload.refreshToken);
    if (payload.user) localStorage.setItem(malikUserKey, JSON.stringify(payload.user));
  };

  const decodeJwt = (token) => {
    try {
      return JSON.parse(atob(token.split('.')[1]));
    } catch {
      return null;
    }
  };

  const isAdmin = (user = getStoredUser()) => user?.role === 'ADMIN';

  const formatDate = (value) => value ? new Intl.DateTimeFormat(undefined, {dateStyle: 'medium'}).format(new Date(value)) : '—';
  const formatDateTime = (value) => value ? new Intl.DateTimeFormat(undefined, {dateStyle: 'medium', timeStyle: 'short'}).format(new Date(value)) : '—';
  const toLocalDateKey = (value = new Date()) => {
    const date = value instanceof Date ? value : new Date(value);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  const parseLocalDate = (value) => {
    if (!value) return null;
    const [year, month, day] = String(value).split('-').map(Number);
    if (!year || !month || !day) return null;
    return new Date(year, month - 1, day);
  };

  const escapeHtml = (value) => String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

  const serializeForm = (form) => Object.fromEntries(new FormData(form).entries());

  const message = (type, text) => `<div class="message ${type}">${escapeHtml(text)}</div>`;
  const setMessage = (selectorOrElement, type, text) => {
    const el = typeof selectorOrElement === 'string' ? document.querySelector(selectorOrElement) : selectorOrElement;
    if (el) el.innerHTML = text ? message(type, text) : '';
  };
  const ensurePageMessage = () => {
    let el = document.querySelector('#page-message');
    if (el) return el;
    const main = document.querySelector('.replica-main') || document.querySelector('main') || document.body;
    if (!main) return null;
    el = document.createElement('div');
    el.id = 'page-message';
    main.insertBefore(el, main.firstChild);
    return el;
  };
  const showPageError = (text) => {
    const el = ensurePageMessage();
    setMessage(el, 'error', text);
  };
  const emptyState = (text) => `<div class="empty-state">${escapeHtml(text)}</div>`;

  const withJsonHeaders = (headers = {}, includeAuth = true) => {
    const base = {'Content-Type': 'application/json', ...headers};
    if (includeAuth && getAccessToken()) base.Authorization = `Bearer ${getAccessToken()}`;
    return base;
  };

  const parseResponse = async (response) => {
    const contentType = response.headers.get('content-type') || '';
    if (response.status === 204) return null;
    if (contentType.includes('application/json')) return response.json();
    return response.text();
  };

  const extractError = (payload, fallback) => {
    if (!payload) return fallback;
    if (typeof payload === 'string') return payload;
    return payload.message || payload.error || payload.detail || fallback;
  };

  const refreshAccessToken = async () => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) throw new Error('Your session has expired. Please log in again.');
    const response = await fetch(`${API_BASE}/api/auth/refresh`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({refreshToken})
    });
    const payload = await parseResponse(response);
    if (!response.ok) {
      clearAuth();
      throw new Error(extractError(payload, 'Session refresh failed. Please log in again.'));
    }
    storeAuth(payload);
    return payload;
  };

  const api = async (url, options = {}, retry = true) => {
  const opts = {...options};
  const isJsonBody = opts.body && typeof opts.body !== 'string';
  if (isJsonBody) opts.body = JSON.stringify(opts.body);
  opts.headers = withJsonHeaders(opts.headers || {}, options.includeAuth !== false);
  const targetUrl = url.startsWith('http') ? url : `${API_BASE}${url}`;

  let response;
  try {
    response = await fetch(targetUrl, opts);
  } catch (networkError) {
    const hint = API_BASE
      ? `Unable to reach ${API_BASE}. Make sure api-gateway is running on port 8080 and open the app at http://localhost:8080.`
      : 'Network request failed.';
    throw new Error(hint);
  }

  const payload = await parseResponse(response);
  if (response.ok) return payload;
  if (response.status === 401 && retry && getRefreshToken() && options.includeAuth !== false) {
    await refreshAccessToken();
    return api(url, options, false);
  }
  throw new Error(extractError(payload, 'Request failed'));
};

  const loadCurrentUser = async () => {
    const user = await api('/api/users/me');
    localStorage.setItem(malikUserKey, JSON.stringify(user));
    decorateNavigation(user);
    return user;
  };

  const requireAuth = async (adminOnly = false) => {
    if (!getAccessToken()) {
      window.location.href = '/login';
      throw new Error('Authentication required');
    }
    const user = getStoredUser() || await loadCurrentUser();
    if (adminOnly && user.role !== 'ADMIN') {
      window.location.href = '/dashboard';
      throw new Error('Admin access required');
    }
    decorateNavigation(user);
    return user;
  };

  const logout = async ({redirect = true} = {}) => {
    const refreshToken = getRefreshToken();
    if (refreshToken) {
      try {
        await fetch(`${API_BASE}/api/auth/logout`, {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({refreshToken})
        });
      } catch (_) {}
    }
    clearAuth();
    if (redirect) window.location.href = '/login';
  };

  const decorateNavigation = (user = getStoredUser()) => {
    document.querySelectorAll('[data-admin-link]').forEach(link => {
      link.classList.toggle('hidden', user?.role !== 'ADMIN');
    });
    document.querySelectorAll('.app-nav a').forEach(link => {
      if (link.getAttribute('href') === window.location.pathname) link.classList.add('active');
    });
  };

  document.addEventListener('DOMContentLoaded', () => {
    const logoutButton = document.querySelector('#logout-button');
    if (logoutButton) logoutButton.addEventListener('click', () => logout());
    const sidebarLogoutButton = document.querySelector('#sidebar-logout-button');
    if (sidebarLogoutButton) sidebarLogoutButton.addEventListener('click', () => logout());
    const user = getStoredUser();
    if (user) decorateNavigation(user);
  });

  const renderTaskBadge = (status) => {
    const meta = taskStatusMeta[status] || {label: status, className: 'notice-chip'};
    return `<span class="${meta.className}">${escapeHtml(meta.label)}</span>`;
  };
  const updateNotificationBadges = async () => {
    const badgeTargets = document.querySelectorAll('[data-notification-badge]');
    if (!badgeTargets.length || !getAccessToken()) return;
    try {
      const notifications = await api('/api/notifications');
      const unread = Array.isArray(notifications) ? notifications.filter(item => !item.read).length : 0;
      badgeTargets.forEach(target => {
        target.textContent = unread > 99 ? '99+' : String(unread);
        target.setAttribute('aria-label', unread > 0 ? `${unread} unread notifications` : 'No unread notifications');
        target.classList.toggle('hidden', unread === 0);
      });
    } catch (_) {}
  };

  const renderPriorityBadge = (priority) => {
    const meta = priorityMeta[priority] || {label: priority, className: 'notice-chip'};
    return `<span class="${meta.className}">${escapeHtml(meta.label)}</span>`;
  };

  const cardTaskMarkup = (task, withActions = false) => `
    <div class="list-item" data-task-id="${task.id}">
      <div class="list-item-header">
        <div>
          <div class="list-item-title">${escapeHtml(task.title)}</div>
          <div class="list-item-subtitle">${escapeHtml(task.description || 'No description provided')}</div>
        </div>
        ${renderTaskBadge(task.status)}
      </div>
      <div class="list-meta">
        <span>${renderPriorityBadge(task.priority || 'MEDIUM')}</span>
        <span>Due: ${escapeHtml(formatDate(task.dueDate))}</span>
        <span>User: ${escapeHtml(task.assignedUserName || 'Unassigned')}</span>
      </div>
      ${withActions ? `<div class="list-actions">
        <button class="button button-small button-secondary" data-action="status" data-status="IN_PROGRESS">In progress</button>
        <button class="button button-small button-primary" data-action="status" data-status="COMPLETED">Complete</button>
      </div>` : ''}
    </div>`;

  return {
    api, requireAuth, loadCurrentUser, logout, getAccessToken, getRefreshToken, getStoredUser, storeAuth, clearAuth,
    setMessage, emptyState, serializeForm, setPendingEmail, getPendingEmail, setLastCode, getLastCode,
    formatDate, formatDateTime, toLocalDateKey, parseLocalDate, escapeHtml, decodeJwt, isAdmin, renderTaskBadge, renderPriorityBadge,
    cardTaskMarkup, updateNotificationBadges, ensurePageMessage, showPageError
  };
})();
