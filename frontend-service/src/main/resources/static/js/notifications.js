document.addEventListener('DOMContentLoaded', async () => {
  let notifications = [];
  try {
    const user = await App.requireAuth();
    hydrateUser(user);
    await loadNotifications();
  } catch (error) {
    App.showPageError(error.message || 'Notifications could not be loaded.');
  }

  function hydrateUser(user) {
    document.querySelector('#top-profile-name').textContent = user.fullName;
    document.querySelector('.profile-avatar').textContent = (user.fullName || 'U').charAt(0).toUpperCase();
  }

  async function loadNotifications() {
    notifications = await App.api('/api/notifications');
    notifications = Array.isArray(notifications) ? notifications : [];
    renderStats();
    renderNotifications();
    renderUnreadPanel();
    renderRecentPanel();
    await App.updateNotificationBadges();
  }

  function renderStats() {
    const unread = notifications.filter(item => !item.read).length;
    const read = notifications.length - unread;
    const todayKey = App.toLocalDateKey(new Date());
    const todayCount = notifications.filter(item => {
      const d = item.createdAt ? new Date(item.createdAt) : null;
      return d && App.toLocalDateKey(d) === todayKey;
    }).length;
    const latest = notifications[0];
    const latestLabel = latest?.createdAt ? App.formatDateTime(latest.createdAt) : '—';
    const stats = document.querySelector('#notification-stats');
    if (!stats) return;
    stats.innerHTML = `
      <article class="card metric-card"><div class="metric-label">Total</div><div class="metric-value">${notifications.length}</div><div class="metric-note">All notification events</div></article>
      <article class="card metric-card"><div class="metric-label">Unread</div><div class="metric-value">${unread}</div><div class="metric-note">Still need review</div></article>
      <article class="card metric-card"><div class="metric-label">Read</div><div class="metric-value">${read}</div><div class="metric-note">Already checked</div></article>
      <article class="card metric-card"><div class="metric-label">Latest</div><div class="metric-value small-metric">${App.escapeHtml(latestLabel)}</div><div class="metric-note">Most recent activity</div></article>
    `;
  }

  function getFilteredNotifications() {
    const search = document.querySelector('#notification-search').value.toLowerCase().trim();
    const filter = document.querySelector('#notification-filter').value;
    return notifications.filter(item => {
      const matchesSearch = !search || [item.type, item.message].some(v => (v || '').toLowerCase().includes(search));
      const matchesFilter = filter === 'ALL' || (filter === 'READ' ? item.read : !item.read);
      return matchesSearch && matchesFilter;
    });
  }

  function renderNotifications() {
    const filtered = getFilteredNotifications();
    const wrap = document.querySelector('#notifications-list');
    if (!wrap) return;
    if (!filtered.length) {
      wrap.innerHTML = App.emptyState('No notifications match your current filters.');
      return;
    }
    wrap.innerHTML = filtered.map(item => `
      <div class="list-item notification-modern-item" data-id="${item.id}">
        <div class="list-item-header">
          <div><div class="list-item-title">${App.escapeHtml(item.type)}</div><div class="list-item-subtitle">${App.escapeHtml(item.message)}</div></div>
          ${item.read ? '<span class="pill pill-success">Read</span>' : '<span class="pill pill-warning">Unread</span>'}
        </div>
        <div class="meta-line"><span>${App.escapeHtml(App.formatDateTime(item.createdAt))}</span></div>
        <div class="list-actions">${item.read ? '' : '<button class="replica-outline-btn" data-action="read" type="button">Mark as read</button>'}</div>
      </div>`).join('');
    wrap.querySelectorAll('[data-action="read"]').forEach(button => button.addEventListener('click', async () => {
      try {
        await App.api(`/api/notifications/${button.closest('[data-id]').dataset.id}/read`, { method: 'PATCH' });
        await loadNotifications();
      } catch (error) {
        App.setMessage('#notifications-list', 'error', error.message);
      }
    }));
  }

  function renderUnreadPanel() {
    const wrap = document.querySelector('#notifications-unread');
    if (!wrap) return;
    const unreadItems = notifications.filter(item => !item.read).slice(0, 6);
    wrap.innerHTML = unreadItems.length ? unreadItems.map(renderMiniCard).join('') : App.emptyState('No unread notifications right now.');
  }

  function renderRecentPanel() {
    const wrap = document.querySelector('#notifications-recent');
    if (!wrap) return;
    const recentItems = notifications.slice(0, 6);
    wrap.innerHTML = recentItems.length ? recentItems.map(renderMiniCard).join('') : App.emptyState('Recent workspace updates will appear here.');
  }

  function renderMiniCard(item) {
    return `
      <div class="notification-mini-item">
        <strong>${App.escapeHtml(item.type || 'Update')}</strong>
        <span>${App.escapeHtml(item.message || 'No message')}</span>
        ${item.read ? '<span class="pill pill-success">Read</span>' : '<span class="pill pill-warning">Unread</span>'}
        <small>${App.escapeHtml(App.formatDateTime(item.createdAt))}</small>
      </div>
    `;
  }

  document.querySelector('#mark-all-read').addEventListener('click', async () => {
    try {
      await App.api('/api/notifications/read-all', { method: 'PATCH' });
      await loadNotifications();
    } catch (error) {
      App.setMessage('#notifications-list', 'error', error.message);
    }
  });
  document.querySelector('#notification-search').addEventListener('input', renderNotifications);
  document.querySelector('#notification-filter').addEventListener('change', renderNotifications);
});
