
document.addEventListener('DOMContentLoaded', async () => {
  try {
    const user = await App.requireAuth();
    await App.updateNotificationBadges();
    hydrateUser(user);
    const [tasks, projects] = await Promise.all([App.api('/api/tasks'), App.api('/api/projects')]);
    renderTeam(Array.isArray(projects) ? projects : [], Array.isArray(tasks) ? tasks : [], user);
  } catch (error) {
    App.showPageError(error.message || 'Team data could not be loaded.');
  }

  function hydrateUser(user) {
    const topProfileName = document.querySelector('#top-profile-name');
    if (topProfileName) topProfileName.textContent = user.fullName;
    const topAvatar = document.querySelector('.profile-avatar');
    if (topAvatar) topAvatar.textContent = (user.fullName || 'U').charAt(0).toUpperCase();
  }

  function renderTeam(projects, tasks, currentUser) {
    const selectedProjectId = sessionStorage.getItem('stm.selectedProjectId');
    const scopedProjects = selectedProjectId
      ? projects.filter(project => String(project.id) === String(selectedProjectId))
      : projects;
    const activeProjects = scopedProjects.length ? scopedProjects : projects;

    const memberMap = new Map();
    activeProjects.forEach(project => {
      (project.members || []).forEach(member => {
        const key = String(member.userId || member.email || `${project.id}-${member.fullName}`);
        if (!memberMap.has(key)) {
          memberMap.set(key, {
            ...member,
            projectNames: new Set(),
            initials: (member.fullName || member.email || 'U').trim().charAt(0).toUpperCase()
          });
        }
        memberMap.get(key).projectNames.add(project.name || 'Project');
      });
    });

    if (!memberMap.size && currentUser) {
      memberMap.set(String(currentUser.id), {
        userId: currentUser.id,
        fullName: currentUser.fullName,
        email: currentUser.email,
        role: currentUser.role || 'USER',
        projectNames: new Set(),
        initials: (currentUser.fullName || 'U').trim().charAt(0).toUpperCase()
      });
    }

    const visibleUsers = Array.from(memberMap.values()).sort((a, b) => (a.fullName || '').localeCompare(b.fullName || ''));
    const taskScopeIds = new Set(activeProjects.map(project => String(project.id)));
    const scopedTasks = taskScopeIds.size ? tasks.filter(task => taskScopeIds.has(String(task.projectId))) : tasks;
    const assignedCount = new Set(scopedTasks.map(task => task.userId).filter(Boolean)).size;
    const openTasks = scopedTasks.filter(task => task.status !== 'COMPLETED').length;

    document.querySelector('#team-stats').innerHTML = `
      <article class="card metric-card"><div class="metric-label">Members</div><div class="metric-value">${visibleUsers.length}</div><div class="metric-note">Project collaborators</div></article>
      <article class="card metric-card"><div class="metric-label">Assigned Members</div><div class="metric-value">${assignedCount}</div><div class="metric-note">Based on user IDs</div></article>
      <article class="card metric-card"><div class="metric-label">Open Tasks</div><div class="metric-value">${openTasks}</div><div class="metric-note">Still need work</div></article>
      <article class="card metric-card"><div class="metric-label">Completed</div><div class="metric-value">${scopedTasks.filter(task => task.status === 'COMPLETED').length}</div><div class="metric-note">Finished by the team</div></article>
    `;

    document.querySelector('#team-members').innerHTML = visibleUsers.map(member => {
      const memberTasks = scopedTasks.filter(task => String(task.userId || '') === String(member.userId || ''));
      const projectLabel = Array.from(member.projectNames || []).join(' • ') || 'No project context yet';
      return `<div class="team-member-card"><div class="team-member-avatar">${member.initials}</div><div><div class="list-item-title">${App.escapeHtml(member.fullName || 'Project member')}</div><div class="list-item-subtitle">${App.escapeHtml(member.email || 'No email')}</div><div class="list-item-subtitle">${App.escapeHtml(projectLabel)}</div></div><div class="team-member-meta"><span>${App.escapeHtml(member.role || 'MEMBER')}</span><strong>${memberTasks.length} tasks</strong></div></div>`;
    }).join('');

    const workload = visibleUsers.map(member => ({ label: member.fullName || member.email || 'Member', value: scopedTasks.filter(task => String(task.userId || '') === String(member.userId || '')).length }));
    document.querySelector('#team-workload').innerHTML = workload.map(row => {
      const max = Math.max(...workload.map(item => item.value), 1);
      const percent = Math.round((row.value / max) * 100);
      return `<div class="analytics-bar-row"><div class="analytics-bar-head"><span>${App.escapeHtml(row.label)}</span><strong>${row.value}</strong></div><div class="analytics-bar-track"><div class="analytics-bar-fill" style="width:${percent}%"></div></div></div>`;
    }).join('') || App.emptyState('No team workload yet.');

    document.querySelector('#team-recent-tasks').innerHTML = scopedTasks.length ? scopedTasks.slice().sort((a, b) => new Date(b.updatedAt || b.createdAt || b.dueDate || 0) - new Date(a.updatedAt || a.createdAt || a.dueDate || 0)).slice(0, 5).map(task => App.cardTaskMarkup(task)).join('') : App.emptyState('No task activity yet.');
    document.querySelector('#team-open-work').innerHTML = scopedTasks.filter(task => task.status !== 'COMPLETED').slice(0, 5).map(task => App.cardTaskMarkup(task)).join('') || App.emptyState('No open work right now.');
  }
});
