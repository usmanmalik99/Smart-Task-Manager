document.addEventListener('DOMContentLoaded', async () => {
  let currentUser;
  let projects = [];
  let tasks = [];
  let notifications = [];
  let activeProjectId = null;
  let activeProject = null;
  const sessionStartedAt = new Date();

  try {
    currentUser = await App.requireAuth();
    hydrateUser(currentUser);
    await loadDashboard();
    wireDashboardNavigation();
    wireMemberForm();
    startDashboardClock();
    updateTodayHeading();
  } catch (_) {
    return;
  }

  function hydrateUser(user) {
    const topProfileName = document.querySelector('#top-profile-name');
    if (topProfileName) topProfileName.textContent = user.fullName || 'User';
    const avatar = document.querySelector('.profile-avatar');
    if (avatar) avatar.textContent = (user.fullName || 'U').charAt(0).toUpperCase();
    const welcome = document.querySelector('#welcome-title');
    if (welcome) welcome.textContent = 'Dashboard';
  }

  function updateTodayHeading() {
    const dayName = document.querySelector('#today-day-name');
    if (!dayName) return;
    dayName.textContent = new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(new Date());
  }

  async function loadDashboard() {
    const [projectData, taskData, notificationData] = await Promise.all([
      App.api('/api/projects'),
      App.api('/api/tasks'),
      App.api('/api/notifications')
    ]);

    projects = Array.isArray(projectData) ? projectData : [];
    tasks = Array.isArray(taskData) ? taskData : [];
    notifications = Array.isArray(notificationData) ? notificationData : [];

    if (activeProjectId && !projects.some(project => String(project.id) === String(activeProjectId))) {
      activeProjectId = null;
      activeProject = null;
    }
    if (!activeProjectId && projects.length) {
      activeProjectId = projects[0].id;
    }
    await hydrateActiveProject();

    renderStats();
    renderProjects();
    renderProgress();
    renderNotifications();
    renderChart();
    renderReminderCard();
    renderTeamCollaboration();
    wireSearch();
    await App.updateNotificationBadges();
  }

  async function hydrateActiveProject() {
    if (!activeProjectId) {
      activeProject = null;
      return;
    }
    try {
      activeProject = await App.api(`/api/projects/${activeProjectId}`);
    } catch (_) {
      activeProject = projects.find(project => String(project.id) === String(activeProjectId)) || null;
    }
  }

  function renderStats() {
    const totalProjects = projects.length;
    const completedProjects = projects.filter(project => (project.totalTasks || 0) > 0 && project.completedTasks === project.totalTasks).length;
    const runningProjects = projects.filter(project => (project.totalTasks || 0) > 0 && project.completedTasks < project.totalTasks).length;
    const pendingProjects = projects.filter(project => (project.totalTasks || 0) === 0).length;

    const stats = [
      { label: 'Total Projects', value: totalProjects, note: totalProjects ? `${totalProjects} workspace${totalProjects === 1 ? '' : 's'} available` : 'Create your first workspace' },
      { label: 'Ended Projects', value: completedProjects, note: completedProjects ? 'All project tasks completed' : 'Nothing finished yet' },
      { label: 'Running Projects', value: runningProjects, note: runningProjects ? 'Projects currently in motion' : 'No active project right now' },
      { label: 'Pending Project', value: pendingProjects, note: pendingProjects ? 'Waiting for task setup' : 'Everything has work inside it' }
    ];

    document.querySelector('#dashboard-stats').innerHTML = stats.map((item, index) => `
      <article class="card metric-card dashboard-stat-card ${index === 0 ? 'primary-stat-card' : ''}">
        <div class="dashboard-stat-top">
          <div class="metric-label">${item.label}</div>
          <span class="dashboard-stat-arrow">↗</span>
        </div>
        <div class="metric-value">${item.value}</div>
        <div class="metric-note">${item.note}</div>
      </article>
    `).join('');
  }

  function renderProjects(filteredProjects = projects) {
    const wrap = document.querySelector('#project-overview-list');
    if (!wrap) return;

    if (!filteredProjects.length) {
      wrap.innerHTML = `<div class="dashboard-empty-card"><div class="dashboard-empty-icon">＋</div><div><strong>No projects yet</strong><p>Create your first project from the Tasks page.</p></div><a href="/tasks?focusProject=1" class="replica-mini-pill replica-mini-pill-link">Create now</a></div>`;
      return;
    }

    wrap.innerHTML = filteredProjects.map(project => {
      const totalTasks = project.totalTasks || 0;
      const completedTasks = project.completedTasks || 0;
      const percent = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;
      const isActive = String(project.id) === String(activeProjectId);
      return `
        <article class="dashboard-project-item ${isActive ? 'is-active' : ''}" data-project-card="${project.id}">
          <div class="dashboard-project-item-top">
            <div>
              <div class="task-card-title">${App.escapeHtml(project.name)}</div>
              <div class="task-card-meta">${App.escapeHtml(project.description || 'No description yet')}</div>
            </div>
            <span class="dashboard-project-percent">${percent}%</span>
          </div>
          <div class="dashboard-project-meta-row">
            <span>${App.escapeHtml(project.currentUserRole || 'MEMBER')}</span>
            <span>${completedTasks}/${totalTasks} done</span>
          </div>
          <div class="dashboard-project-actions-row">
            <button class="dashboard-select-project-btn" type="button" data-select-project="${project.id}">${isActive ? 'Selected' : 'Select'}</button>
            <a class="dashboard-open-project-link" href="/tasks?projectId=${project.id}" data-open-project="${project.id}">Open in tasks</a>
          </div>
        </article>
      `;
    }).join('');

    wrap.querySelectorAll('[data-select-project]').forEach(button => {
      button.addEventListener('click', async () => {
        activeProjectId = button.dataset.selectProject;
        await hydrateActiveProject();
        renderProjects(filteredProjects);
        renderTeamCollaboration();
        App.setMessage('#dashboard-member-form-message', '', '');
      });
    });

    wrap.querySelectorAll('[data-open-project]').forEach(link => {
      link.addEventListener('click', () => {
        const projectId = link.dataset.openProject;
        if (projectId) sessionStorage.setItem('stm.selectedProjectId', projectId);
      });
    });
  }

  function renderProgress() {
    const completed = tasks.filter(task => task.status === 'COMPLETED').length;
    const inProgress = tasks.filter(task => task.status === 'IN_PROGRESS').length;
    const pending = tasks.filter(task => task.status === 'TODO').length;
    const total = completed + inProgress + pending;
    const completePct = total ? Math.round((completed / total) * 100) : 0;
    const runPct = total ? Math.round((inProgress / total) * 100) : 0;

    const arc = document.querySelector('.replica-progress-arc');
    const percent = document.querySelector('#progress-percent');
    const meta = document.querySelector('#project-progress-meta');

    if (percent) percent.textContent = `${completePct}%`;
    if (arc) {
      arc.style.background = `conic-gradient(#16935b 0 ${completePct}%, #0f633a ${completePct}% ${completePct + runPct}%, #dfe7df ${completePct + runPct}% 100%)`;
    }
    if (meta) {
      meta.textContent = total
        ? `${completed} completed · ${inProgress} in progress · ${pending} pending`
        : 'No tasks yet. Progress starts when you create work.';
    }
  }

  function renderNotifications() {
    return notifications;
  }

  function renderChart() {
    const chartWrap = document.querySelector('#dashboard-productivity-chart');
    if (!chartWrap) return;

    const weekdays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    const today = new Date();
    const dayBuckets = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today);
      date.setDate(today.getDate() - (6 - index));
      date.setHours(0, 0, 0, 0);
      return {
        key: date.toISOString().slice(0, 10),
        short: weekdays[date.getDay()],
        full: new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(date),
        total: 0,
        isToday: index === 6
      };
    });

    tasks.forEach(task => {
      const rawDate = task.updatedAt || task.createdAt || task.dueDate;
      if (!rawDate) return;
      const date = new Date(rawDate);
      date.setHours(0, 0, 0, 0);
      const key = date.toISOString().slice(0, 10);
      const bucket = dayBuckets.find(item => item.key === key);
      if (bucket) bucket.total += 1;
    });

    const max = Math.max(...dayBuckets.map(item => item.total), 1);

    chartWrap.innerHTML = `
      <section class="chart-card dashboard-chart-card">
        <div class="chart-top-row">
          <div>
            <h3>Project Analytics</h3>
            <p>Task activity for the last 7 days.</p>
          </div>
          <div class="chart-range-group">
            <button type="button" class="chart-range-button active">7D</button>
          </div>
        </div>
        <div class="productivity-bars dashboard-activity-bars">
          ${dayBuckets.map(item => {
            const height = item.total ? Math.max(58, Math.round((item.total / max) * 180)) : 44;
            const shellClass = item.total === 0
              ? ''
              : item.isToday
                ? 'today'
                : item.total >= Math.ceil(max * 0.7)
                  ? 'is-active'
                  : 'is-mid';
            return `
              <div class="productivity-bar-col">
                <div class="dashboard-bar-shell ${shellClass}" title="${item.full}: ${item.total} task update${item.total === 1 ? '' : 's'}">
                  <div class="productivity-bar ${item.total === 0 ? 'is-empty' : ''}" style="height:${height}px;"></div>
                </div>
                <div class="productivity-label">${item.short}</div>
              </div>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }

  function renderReminderCard() {
    const wrap = document.querySelector('#dashboard-reminders-card');
    if (!wrap) return;

    const nextTask = tasks
      .filter(task => task.dueDate && task.status !== 'COMPLETED')
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))[0];

    if (!nextTask) {
      wrap.innerHTML = `
        <section class="reminder-card dashboard-reminder-card">
          <h3>Reminders</h3>
          <div class="reminder-title">No upcoming deadline</div>
          <div class="reminder-time">Add due dates to tasks and the next deadline will appear here.</div>
          <div class="dashboard-reminder-placeholder"><span>Next reminder</span><strong>Schedule will appear automatically</strong></div>
          <a href="/tasks?focusProject=1" class="reminder-button">Open Tasks</a>
        </section>
      `;
      return;
    }

    wrap.innerHTML = `
      <section class="reminder-card dashboard-reminder-card">
        <h3>Reminders</h3>
        <div class="reminder-title">${App.escapeHtml(nextTask.title)}</div>
        <div class="reminder-time">${App.escapeHtml(nextTask.projectName || 'Project')} · Due ${App.escapeHtml(App.formatDate(nextTask.dueDate))}</div>
        <div class="reminder-chip-row">${App.renderTaskBadge(nextTask.status)}</div>
        <a href="/tasks?projectId=${nextTask.projectId || ''}" class="reminder-button" data-open-task-project="${nextTask.projectId || ''}">Open Project</a>
      </section>
    `;

    const link = wrap.querySelector('[data-open-task-project]');
    if (link) {
      link.addEventListener('click', () => {
        if (nextTask.projectId) sessionStorage.setItem('stm.selectedProjectId', String(nextTask.projectId));
      });
    }
  }

  function renderTeamCollaboration() {
    const wrap = document.querySelector('#dashboard-team-list');
    const projectCopy = document.querySelector('#dashboard-team-project-copy');
    const indicator = document.querySelector('#dashboard-team-project-indicator');
    const memberForm = document.querySelector('#dashboard-member-form');
    if (!wrap) return;

    if (!activeProject) {
      if (projectCopy) projectCopy.textContent = 'Select a project to review its members.';
      if (indicator) indicator.textContent = 'No project';
      if (memberForm) memberForm.classList.add('disabled');
      memberForm?.querySelectorAll('input, select, button').forEach(control => control.disabled = true);
      wrap.innerHTML = `<div class="dashboard-team-empty"><div class="dashboard-empty-icon">👥</div><strong>No project selected</strong><p>Select a project from the Project panel to view or add members here.</p></div>`;
      return;
    }

    const members = Array.isArray(activeProject.members) ? [...activeProject.members] : [];
    const ownerKey = String(currentUser.id || currentUser.email || 'me');
    const alreadyHasCurrentUser = members.some(member => String(member.userId || member.email) === ownerKey || String(member.email || '').toLowerCase() === String(currentUser.email || '').toLowerCase());
    if (!alreadyHasCurrentUser) {
      members.unshift({
        userId: currentUser.id,
        fullName: currentUser.fullName || 'You',
        email: currentUser.email || 'No email',
        role: activeProject.currentUserRole || currentUser.role || 'OWNER'
      });
    }

    const canAddMembers = currentUser.role === 'ADMIN' || activeProject.currentUserRole === 'OWNER';
    if (projectCopy) projectCopy.textContent = `Members attached to ${activeProject.name}.`;
    if (indicator) indicator.textContent = activeProject.name;
    if (memberForm) memberForm.classList.toggle('disabled', !canAddMembers);
    memberForm?.querySelectorAll('input, select, button').forEach(control => control.disabled = !canAddMembers);

    if (!members.length) {
      wrap.innerHTML = `<div class="dashboard-team-empty"><div class="dashboard-empty-icon">👥</div><strong>No members yet</strong><p>Add project members here and they will appear in this list.</p></div>`;
      return;
    }

    wrap.innerHTML = members.map(member => {
      const assignedCount = tasks.filter(task => String(task.userId || '') === String(member.userId || '') && String(task.projectId || '') === String(activeProject.id)).length;
      const displayName = member.fullName || member.email || 'Project member';
      const subtitle = member.email || 'No email';
      const initials = displayName.charAt(0).toUpperCase();
      return `
        <div class="dashboard-team-member">
          <div class="dashboard-team-avatar">${App.escapeHtml(initials)}</div>
          <div class="dashboard-team-copy">
            <div class="dashboard-team-name-row">
              <strong>${App.escapeHtml(displayName)}</strong>
              <span class="dashboard-role-chip">${App.escapeHtml(member.role || 'MEMBER')}</span>
            </div>
            <div class="dashboard-team-sub">${App.escapeHtml(subtitle)}</div>
            <div class="dashboard-team-meta">${assignedCount} assigned task${assignedCount === 1 ? '' : 's'} in this project</div>
          </div>
        </div>
      `;
    }).join('');
  }

  function wireMemberForm() {
    const form = document.querySelector('#dashboard-member-form');
    if (!form || form.dataset.wired === 'true') return;
    form.dataset.wired = 'true';
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!activeProject) {
        App.setMessage('#dashboard-member-form-message', 'error', 'Select a project first.');
        return;
      }
      const payload = App.serializeForm(form);
      if (!payload.emailOrUsername?.trim()) {
        App.setMessage('#dashboard-member-form-message', 'error', 'Enter an email or username first.');
        return;
      }
      try {
        await App.api(`/api/projects/${activeProject.id}/members`, { method: 'POST', body: payload });
        App.setMessage('#dashboard-member-form-message', 'success', 'Member added to the selected project.');
        form.reset();
        form.querySelector('#dashboardMemberRole').value = 'EDITOR';
        await loadDashboard();
      } catch (error) {
        App.setMessage('#dashboard-member-form-message', 'error', error.message);
      }
    });
  }

  function wireSearch() {
    const searchInput = document.querySelector('#dashboard-search');
    if (!searchInput || searchInput.dataset.wired === 'true') return;
    searchInput.dataset.wired = 'true';
    searchInput.addEventListener('input', () => {
      const term = searchInput.value.trim().toLowerCase();
      if (!term) {
        renderProjects(projects);
        return;
      }
      const filteredProjects = projects.filter(project => {
        return [project.name, project.description, project.currentUserRole]
          .some(value => String(value || '').toLowerCase().includes(term));
      });
      if (filteredProjects.length && !filteredProjects.some(project => String(project.id) === String(activeProjectId))) {
        activeProjectId = filteredProjects[0].id;
        hydrateActiveProject().then(renderTeamCollaboration);
      }
      renderProjects(filteredProjects);
    });
  }

  function wireDashboardNavigation() {
    document.querySelectorAll('a[href*="/tasks?focusProject=1"]').forEach(link => {
      link.addEventListener('click', () => sessionStorage.setItem('stm.tasksFocus', 'project-form'));
    });
  }

  function startDashboardClock() {
    const timeEl = document.querySelector('#dashboard-live-time');
    const dateEl = document.querySelector('#dashboard-live-date');
    const sessionEl = document.querySelector('#dashboard-session-time');
    if (!timeEl || !dateEl || !sessionEl) return;

    const render = () => {
      const now = new Date();
      const elapsedSeconds = Math.max(0, Math.floor((now.getTime() - sessionStartedAt.getTime()) / 1000));
      const hours = String(Math.floor(elapsedSeconds / 3600)).padStart(2, '0');
      const minutes = String(Math.floor((elapsedSeconds % 3600) / 60)).padStart(2, '0');
      const seconds = String(elapsedSeconds % 60).padStart(2, '0');

      timeEl.textContent = new Intl.DateTimeFormat(undefined, {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      }).format(now);
      dateEl.textContent = new Intl.DateTimeFormat(undefined, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      }).format(now);
      sessionEl.textContent = `Session: ${hours}:${minutes}:${seconds}`;
    };

    render();
    window.setInterval(render, 1000);
  }
});
