
document.addEventListener('DOMContentLoaded', async () => {
  try {
    const user = await App.requireAuth();
    await App.updateNotificationBadges();
    hydrateUser(user);
    const [tasks, notifications] = await Promise.all([App.api('/api/tasks'), App.api('/api/notifications')]);
    renderAnalytics(Array.isArray(tasks) ? tasks : [], Array.isArray(notifications) ? notifications : []);
  } catch (error) {
    App.showPageError(error.message || 'Analytics could not be loaded.');
  }

  function hydrateUser(user) {
    const topProfileName = document.querySelector('#top-profile-name');
    if (topProfileName) topProfileName.textContent = user.fullName;
    const topAvatar = document.querySelector('.profile-avatar');
    if (topAvatar) topAvatar.textContent = (user.fullName || 'U').charAt(0).toUpperCase();
  }

  function renderAnalytics(tasks, notifications) {
    const total = tasks.length;
    const completed = tasks.filter(task => task.status === 'COMPLETED').length;
    const inProgress = tasks.filter(task => task.status === 'IN_PROGRESS').length;
    const pending = tasks.filter(task => task.status === 'TODO').length;
    const progress = total ? Math.round((completed / total) * 100) : 0;
    document.querySelector('#analytics-stats').innerHTML = `
      <article class="card metric-card"><div class="metric-label">Completion Rate</div><div class="metric-value">${progress}%</div><div class="metric-note">Based on real task data</div></article>
      <article class="card metric-card"><div class="metric-label">Completed</div><div class="metric-value">${completed}</div><div class="metric-note">Tasks finished</div></article>
      <article class="card metric-card"><div class="metric-label">Open Work</div><div class="metric-value">${inProgress + pending}</div><div class="metric-note">In progress and pending</div></article>
      <article class="card metric-card"><div class="metric-label">Unread Alerts</div><div class="metric-value">${notifications.filter(item => !item.read).length}</div><div class="metric-note">Need review</div></article>
    `;
    renderBarSet('#analytics-status-bars', [
      { label: 'Completed', value: completed, total },
      { label: 'In Progress', value: inProgress, total },
      { label: 'Pending', value: pending, total }
    ]);
    const low = tasks.filter(task => task.priority === 'LOW').length;
    const med = tasks.filter(task => (task.priority || 'MEDIUM') === 'MEDIUM').length;
    const high = tasks.filter(task => task.priority === 'HIGH').length;
    renderBarSet('#analytics-priority-bars', [
      { label: 'Low', value: low, total: Math.max(total, 1) },
      { label: 'Medium', value: med, total: Math.max(total, 1) },
      { label: 'High', value: high, total: Math.max(total, 1) }
    ]);
    document.querySelector('#analytics-summary').innerHTML = `
      <div class="analytics-summary-box"><strong>${progress}%</strong><span>Overall completion</span></div>
      <div class="analytics-summary-box"><strong>${total}</strong><span>Total tracked tasks</span></div>
      <div class="analytics-summary-box"><strong>${completed}</strong><span>Tasks done</span></div>
      <div class="analytics-summary-box"><strong>${inProgress}</strong><span>Currently moving</span></div>
    `;
    document.querySelector('#analytics-activity').innerHTML = notifications.length ? notifications.slice(0, 5).map(item => `<div class="list-item"><div class="list-item-title">${App.escapeHtml(item.type)}</div><div class="list-item-subtitle">${App.escapeHtml(item.message)}</div></div>`).join('') : App.emptyState('Analytics will grow as tasks and notifications are created.');
  }

  function renderBarSet(selector, rows) {
    const wrap = document.querySelector(selector);
    wrap.innerHTML = rows.map(row => {
      const percent = row.total ? Math.round((row.value / row.total) * 100) : 0;
      return `<div class="analytics-bar-row"><div class="analytics-bar-head"><span>${App.escapeHtml(row.label)}</span><strong>${row.value}</strong></div><div class="analytics-bar-track"><div class="analytics-bar-fill" style="width:${percent}%"></div></div><div class="analytics-bar-foot">${percent}%</div></div>`;
    }).join('');
  }
});
