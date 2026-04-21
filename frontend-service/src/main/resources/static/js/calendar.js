
document.addEventListener('DOMContentLoaded', async () => {
  try {
    const user = await App.requireAuth();
    await App.updateNotificationBadges();
    hydrateUser(user);
    const tasks = await App.api('/api/tasks');
    renderCalendar(Array.isArray(tasks) ? tasks : []);
  } catch (error) {
    App.showPageError(error.message || 'Calendar data could not be loaded.');
  }

  function hydrateUser(user) {
    const topProfileName = document.querySelector('#top-profile-name');
    if (topProfileName) topProfileName.textContent = user.fullName;
    const topAvatar = document.querySelector('.profile-avatar');
    if (topAvatar) topAvatar.textContent = (user.fullName || 'U').charAt(0).toUpperCase();
  }

  function renderCalendar(tasks) {
    const dated = tasks.filter(task => task.dueDate).sort((a, b) => new Date(`${a.dueDate}T${a.dueTime || '23:59'}`) - new Date(`${b.dueDate}T${b.dueTime || '23:59'}`));
    const today = new Date();
    const todayKey = App.toLocalDateKey(today);
    const weekLimit = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    weekLimit.setDate(weekLimit.getDate() + 7);
    const todayTasks = dated.filter(task => task.dueDate === todayKey);
    const weekTasks = dated.filter(task => {
      const due = App.parseLocalDate(task.dueDate);
      if (!due) return false;
      const dueTime = due.getTime();
      return dueTime >= App.parseLocalDate(todayKey).getTime() && dueTime <= weekLimit.getTime();
    });
    const groups = dated.reduce((acc, task) => {
      (acc[task.dueDate] ||= []).push(task);
      return acc;
    }, {});

    const stats = document.querySelector('#calendar-stats');
    stats.innerHTML = `
      <article class="card metric-card"><div class="metric-label">Scheduled</div><div class="metric-value">${dated.length}</div><div class="metric-note">Tasks with a due date</div></article>
      <article class="card metric-card"><div class="metric-label">Due Today</div><div class="metric-value">${todayTasks.length}</div><div class="metric-note">Need attention now</div></article>
      <article class="card metric-card"><div class="metric-label">This Week</div><div class="metric-value">${weekTasks.length}</div><div class="metric-note">Coming up next</div></article>
      <article class="card metric-card"><div class="metric-label">Completed</div><div class="metric-value">${tasks.filter(task => task.status === 'COMPLETED').length}</div><div class="metric-note">Finished tasks</div></article>
    `;

    document.querySelector('#calendar-agenda').innerHTML = dated.length ? Object.entries(groups).slice(0, 8).map(([date, items]) => `
      <section class="agenda-group">
        <div class="agenda-date">${App.escapeHtml(App.formatDate(date))}</div>
        <div class="agenda-items">${items.map(task => `<div class="agenda-item"><div><div class="list-item-title">${App.escapeHtml(task.title)}</div><div class="list-item-subtitle">${App.escapeHtml(task.description || 'No description provided')}</div></div><div class="agenda-right">${App.renderTaskBadge(task.status)}<span class="agenda-time">${App.escapeHtml(task.dueTime || 'Any time')}</span></div></div>`).join('')}</div>
      </section>`).join('') : App.emptyState('No scheduled tasks yet.');

    document.querySelector('#calendar-today').innerHTML = todayTasks.length ? todayTasks.map(task => App.cardTaskMarkup(task)).join('') : App.emptyState('No tasks due today.');
    document.querySelector('#calendar-week').innerHTML = weekTasks.length ? weekTasks.slice(0, 6).map(task => App.cardTaskMarkup(task)).join('') : App.emptyState('Nothing due this week.');

    document.querySelector('#calendar-summary').innerHTML = `
      <div class="list-item"><div class="list-item-title">Calendar now uses real task dates</div><div class="list-item-subtitle">Tasks appear here only when you create them and add due dates.</div></div>
      <div class="list-item"><div class="list-item-title">No fake page redirects</div><div class="list-item-subtitle">Calendar has its own page now instead of opening notifications.</div></div>
      <div class="list-item"><div class="list-item-title">Best next step</div><div class="list-item-subtitle">Create projects and tasks with due dates so the schedule fills up naturally.</div></div>
    `;
  }
});
