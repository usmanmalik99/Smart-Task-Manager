document.addEventListener('DOMContentLoaded', async () => {
  let currentUser;
  let projects = [];
  const malikProjectQueryKey = 'projectId';
  const u$manSelectedProjectStorageKey = 'stm.selectedProjectId';
  const params = new URLSearchParams(window.location.search);
  let selectedProjectId = params.get(malikProjectQueryKey) || sessionStorage.getItem(u$manSelectedProjectStorageKey) || null;
  let selectedProject = null;
  let projectTasks = [];
  let editingTaskId = null;

  try {
    currentUser = await App.requireAuth();
    hydrateUser(currentUser);
    await App.updateNotificationBadges();
    await refreshProjects();
    focusProjectCreationIfRequested();
  } catch (_) {
    return;
  }

  function hydrateUser(user) {
    const topProfileName = document.querySelector('#top-profile-name');
    if (topProfileName) topProfileName.textContent = user.fullName;
    const topAvatar = document.querySelector('.profile-avatar');
    if (topAvatar) topAvatar.textContent = (user.fullName || 'U').charAt(0).toUpperCase();
  }

  async function refreshProjects(selectId = selectedProjectId) {
    projects = await App.api('/api/projects');
    if (selectedProjectId && !projects.some(project => String(project.id) === String(selectedProjectId))) {
      selectedProjectId = null;
      sessionStorage.removeItem(u$manSelectedProjectStorageKey);
    }

    renderStats();
    renderProjects();
    populateProjectSelectors();

    if (projects.length) {
      selectedProjectId = selectId && projects.some(project => String(project.id) === String(selectId))
        ? selectId
        : projects[0].id;
      await loadProject(selectedProjectId);
      return;
    }

    selectedProjectId = null;
    selectedProject = null;
    projectTasks = [];
    populateProjectSelectors();
    renderMembers();
    renderTasks();
    populateAssigneeOptions();
    toggleProjectBoundForms(false);
  }

  async function loadProject(projectId) {
    if (!projectId) return;
    selectedProject = await App.api(`/api/projects/${projectId}`);
    selectedProjectId = selectedProject.id;
    sessionStorage.setItem(u$manSelectedProjectStorageKey, String(selectedProject.id));
    projectTasks = await App.api(`/api/tasks?projectId=${projectId}`);

    renderProjects();
    populateProjectSelectors();
    renderMembers();
    renderTasks();
    populateAssigneeOptions();
    toggleProjectBoundForms(true);
  }

  function renderStats() {
    const totalProjects = projects.length;
    const totalTasks = projects.reduce((sum, project) => sum + (project.totalTasks || 0), 0);
    const completed = projects.reduce((sum, project) => sum + (project.completedTasks || 0), 0);
    const members = new Set(projects.flatMap(project => (project.members || []).map(member => member.email))).size;

    document.querySelector('#project-stats').innerHTML = `
      <article class="card metric-card"><div class="metric-label">Projects</div><div class="metric-value">${totalProjects}</div><div class="metric-note">Workspaces you can access</div></article>
      <article class="card metric-card"><div class="metric-label">Tasks</div><div class="metric-value">${totalTasks}</div><div class="metric-note">Inside all visible projects</div></article>
      <article class="card metric-card"><div class="metric-label">Completed</div><div class="metric-value">${completed}</div><div class="metric-note">Finished tasks</div></article>
      <article class="card metric-card"><div class="metric-label">Members</div><div class="metric-value">${members}</div><div class="metric-note">Project collaborators</div></article>
    `;
  }

  function renderProjects() {
    const wrap = document.querySelector('#project-list');
    if (!projects.length) {
      wrap.innerHTML = App.emptyState('No projects yet. Create your first project here.');
      return;
    }

    wrap.innerHTML = projects.map(project => {
      const percent = project.totalTasks ? Math.round((project.completedTasks / project.totalTasks) * 100) : 0;
      return `
        <button class="project-select-card ${String(project.id) === String(selectedProjectId) ? 'active' : ''}" data-project-id="${project.id}" type="button">
          <div class="list-item-title">${App.escapeHtml(project.name)}</div>
          <div class="list-item-subtitle">${App.escapeHtml(project.description || 'No description provided')}</div>
          <div class="project-card-meta-row">
            <span>${App.escapeHtml(project.currentUserRole || 'MEMBER')}</span>
            <span>${project.completedTasks}/${project.totalTasks} done</span>
            <span>${percent}%</span>
          </div>
        </button>
      `;
    }).join('');

    wrap.querySelectorAll('[data-project-id]').forEach(button => {
      button.addEventListener('click', () => loadProject(button.dataset.projectId));
    });
  }

  function populateProjectSelectors() {
    const memberSelect = document.querySelector('#memberProjectId');
    const taskSelect = document.querySelector('#taskProjectId');
    const selects = [memberSelect, taskSelect].filter(Boolean);

    const options = !projects.length
      ? '<option value="">No projects available</option>'
      : projects.map(project => `<option value="${project.id}">${App.escapeHtml(project.name)}</option>`).join('');

    selects.forEach(select => {
      const previousValue = select.value;
      select.innerHTML = options;
      if (projects.some(project => String(project.id) === String(previousValue))) {
        select.value = previousValue;
      }
      if (selectedProjectId && projects.some(project => String(project.id) === String(selectedProjectId))) {
        select.value = String(selectedProjectId);
      }
      select.disabled = !projects.length;
    });
  }

  async function syncSelectedProject(nextProjectId) {
    if (!nextProjectId || String(nextProjectId) === String(selectedProjectId)) return;
    await loadProject(nextProjectId);
  }

  function toggleProjectBoundForms(enabled) {
    const memberForm = document.querySelector('#member-form');
    const taskForm = document.querySelector('#task-form');
    memberForm.classList.toggle('compact-hidden', !enabled);
    taskForm.classList.toggle('compact-hidden', !enabled);

    const roleChip = document.querySelector('#project-role-chip');
    roleChip.textContent = enabled ? `${selectedProject.currentUserRole} access` : 'Select project';
    roleChip.classList.toggle('muted-pill', !enabled);

    const summaryWrap = document.querySelector('#current-project-summary');
    if (!enabled || !selectedProject) {
      summaryWrap.innerHTML = App.emptyState('Create or select a project to manage members and tasks.');
      return;
    }

    const totalMembers = (selectedProject.members || []).length;
    const completedTasks = projectTasks.filter(task => task.status === 'COMPLETED').length;
    summaryWrap.innerHTML = `
      <div class="current-project-summary-card">
        <div>
          <div class="metric-label">Current project</div>
          <div class="list-item-title">${App.escapeHtml(selectedProject.name || 'Untitled project')}</div>
          <div class="list-item-subtitle">${App.escapeHtml(selectedProject.description || 'No description yet')}</div>
        </div>
        <div class="project-card-meta-row">
          <span>${App.escapeHtml(selectedProject.currentUserRole || 'MEMBER')}</span>
          <span>${totalMembers} member${totalMembers === 1 ? '' : 's'}</span>
          <span>${completedTasks}/${projectTasks.length} done</span>
        </div>
      </div>
    `;
  }

  function renderMembers() {
    const wrap = document.querySelector('#project-members');
    if (!selectedProject) {
      wrap.innerHTML = App.emptyState('Choose a project to see members.');
      return;
    }

    const canAddMembers = selectedProject.currentUserRole === 'OWNER' || currentUser.role === 'ADMIN';
    const memberForm = document.querySelector('#member-form');
    const projectSelect = document.querySelector('#memberProjectId');
    if (projectSelect && selectedProjectId) projectSelect.value = String(selectedProjectId);

    memberForm.querySelectorAll('input, select, button').forEach(control => {
      if (control.id === 'memberProjectId') {
        control.disabled = !projects.length;
      } else {
        control.disabled = !canAddMembers;
      }
    });

    wrap.innerHTML = (selectedProject.members || []).map(member => {
      const canRemove = currentUser.role === 'ADMIN'
        || selectedProject.currentUserRole === 'OWNER'
        || (selectedProject.currentUserRole === 'EDITOR' && member.role === 'VIEWER');

      return `
        <div class="team-member-card">
          <div class="team-member-avatar">${App.escapeHtml((member.fullName || 'U').charAt(0).toUpperCase())}</div>
          <div>
            <div class="list-item-title">${App.escapeHtml(member.fullName || member.email || 'Project member')}</div>
            <div class="list-item-subtitle">${App.escapeHtml(member.email || 'No email')}</div>
          </div>
          <div class="team-member-meta">
            <span>${App.escapeHtml(member.role)}</span>
            ${canRemove && member.role !== 'OWNER' ? `<button class="text-action-btn" data-remove-member="${member.userId}">Remove</button>` : '<strong>—</strong>'}
          </div>
        </div>
      `;
    }).join('') || App.emptyState('No members added yet.');

    wrap.querySelectorAll('[data-remove-member]').forEach(button => {
      button.addEventListener('click', async () => {
        try {
          await App.api(`/api/projects/${selectedProject.id}/members/${button.dataset.removeMember}`, { method: 'DELETE' });
          App.setMessage('#member-form-message', 'success', 'Member removed from the project.');
          await refreshProjects(selectedProject.id);
        } catch (error) {
          App.setMessage('#member-form-message', 'error', error.message);
        }
      });
    });
  }

  function populateAssigneeOptions() {
    const wrap = document.querySelector('#task-assignee-wrap');
    const taskProjectSelect = document.querySelector('#taskProjectId');
    if (taskProjectSelect && selectedProjectId) taskProjectSelect.value = String(selectedProjectId);

    if (!selectedProject) {
      wrap.innerHTML = '<label>Assign to</label><div class="replica-readonly-input">Select a project first</div>';
      return;
    }

    wrap.innerHTML = `
      <label for="taskUserId">Assigned user</label>
      <select id="taskUserId" name="userId">
        <option value="">Unassigned</option>
        ${(selectedProject.members || [])
          .filter(member => member.role !== 'VIEWER' || String(member.userId) === String(currentUser.id))
          .map(member => `<option value="${member.userId}">${App.escapeHtml(member.fullName || member.email || 'Member')} (${App.escapeHtml(member.role)})</option>`)
          .join('')}
      </select>
      <div class="inline-helper-text">Owners and editors can assign work to owners and editors. Viewers stay read-only unless the task belongs to them.</div>
    `;
  }

  function renderTasks() {
    const wrap = document.querySelector('#project-task-table');
    if (!selectedProject) {
      wrap.innerHTML = App.emptyState('Select a project to manage tasks.');
      return;
    }

    const search = document.querySelector('#task-search').value.toLowerCase().trim();
    const status = document.querySelector('#task-status-filter').value;
    const filtered = projectTasks.filter(task => {
      const assignedMember = (selectedProject.members || []).find(member => String(member.userId || '') === String(task.userId || ''));
      const matchesSearch = !search || [task.title, task.description, task.assignedUserName, assignedMember?.fullName, assignedMember?.email]
        .some(value => (value || '').toLowerCase().includes(search));
      const matchesStatus = status === 'ALL' || task.status === status;
      return matchesSearch && matchesStatus;
    });

    if (!filtered.length) {
      wrap.innerHTML = App.emptyState('No tasks found for this project.');
      return;
    }

    wrap.innerHTML = `
      <table class="table modern-project-table">
        <thead><tr><th>Task</th><th>Assigned user</th><th>Status</th><th>Due</th><th>Actions</th></tr></thead>
        <tbody>${filtered.map(task => {
          const canEditTask = currentUser.role === 'ADMIN' || selectedProject.currentUserRole === 'OWNER' || selectedProject.currentUserRole === 'EDITOR';
          const canCompleteTask = canEditTask || String(task.userId || '') === String(currentUser.id);
          const actions = [
            canEditTask ? `<button class="task-action-btn edit" data-edit-task="${task.id}">Edit</button>` : '',
            canCompleteTask && task.status !== 'COMPLETED' ? `<button class="task-action-btn complete" data-status-task="${task.id}" data-status="COMPLETED">Complete</button>` : '',
            canEditTask ? `<button class="task-action-btn delete" data-delete-task="${task.id}">Delete</button>` : ''
          ].filter(Boolean).join('');

          return `
          <tr>
            <td><strong>${App.escapeHtml(task.title)}</strong><div class="muted">${App.escapeHtml(task.description || 'No description')}</div></td>
            <td>${App.escapeHtml(task.assignedUserName || 'Unassigned')}</td>
            <td>${App.renderTaskBadge(task.status)}</td>
            <td>${App.escapeHtml(App.formatDate(task.dueDate))}</td>
            <td><div class="action-stack">${actions || '<span class="muted">No actions</span>'}</div></td>
          </tr>`;
        }).join('')}</tbody>
      </table>
    `;

    wrap.querySelectorAll('[data-edit-task]').forEach(button => button.addEventListener('click', () => fillTaskForm(button.dataset.editTask)));
    wrap.querySelectorAll('[data-status-task]').forEach(button => {
      button.addEventListener('click', async () => {
        try {
          await App.api(`/api/tasks/${button.dataset.statusTask}/status?status=${button.dataset.status}`, { method: 'PATCH' });
          await loadProject(selectedProject.id);
        } catch (error) {
          App.setMessage('#task-form-message', 'error', error.message);
        }
      });
    });
    wrap.querySelectorAll('[data-delete-task]').forEach(button => {
      button.addEventListener('click', async () => {
        try {
          await App.api(`/api/tasks/${button.dataset.deleteTask}`, { method: 'DELETE' });
          App.setMessage('#task-form-message', 'success', 'Task deleted successfully.');
          await loadProject(selectedProject.id);
          resetTaskForm();
        } catch (error) {
          App.setMessage('#task-form-message', 'error', error.message);
        }
      });
    });
  }

  function fillTaskForm(taskId) {
    const task = projectTasks.find(item => String(item.id) === String(taskId));
    if (!task) return;

    editingTaskId = task.id;
    document.querySelector('#taskTitle').value = task.title || '';
    document.querySelector('#taskDescription').value = task.description || '';
    document.querySelector('#taskDueDate').value = task.dueDate || '';
    document.querySelector('#taskPriority').value = task.priority || 'MEDIUM';
    document.querySelector('#taskStatus').value = task.status || 'TODO';
    document.querySelector('#taskId').value = task.id;

    const projectSelect = document.querySelector('#taskProjectId');
    if (projectSelect && selectedProjectId) projectSelect.value = String(selectedProjectId);

    const assignee = document.querySelector('#taskUserId');
    if (assignee) assignee.value = task.userId || '';
  }

  function resetTaskForm() {
    editingTaskId = null;
    document.querySelector('#task-form').reset();
    document.querySelector('#taskId').value = '';
    document.querySelector('#taskPriority').value = 'MEDIUM';
    document.querySelector('#taskStatus').value = 'TODO';

    const taskProjectSelect = document.querySelector('#taskProjectId');
    if (taskProjectSelect && selectedProjectId) taskProjectSelect.value = String(selectedProjectId);
    populateAssigneeOptions();
  }

  function focusProjectCreationIfRequested() {
    const requestedFocus = sessionStorage.getItem('stm.tasksFocus');
    const shouldFocusFromQuery = params.get('focusProject') === '1';
    const createForm = document.querySelector('#project-form');
    const createName = document.querySelector('#projectName');
    if (!createForm || !createName) return;

    if (requestedFocus === 'project-form' || shouldFocusFromQuery || window.location.hash === '#project-form' || !projects.length) {
      sessionStorage.removeItem('stm.tasksFocus');
      createForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
      window.setTimeout(() => createName.focus(), 160);
    }
  }

  async function submitProjectForm(form) {
    const submitButton = form.querySelector('button[type="submit"]');
    const originalLabel = submitButton ? submitButton.textContent : 'Create project';

    try {
      const payload = App.serializeForm(form);
      payload.name = (payload.name || '').trim();
      payload.description = (payload.description || '').trim();
      if (!payload.name) throw new Error('Enter a project name first.');
      if (!payload.description) delete payload.description;

      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = 'Creating...';
      }

      const created = await App.api('/api/projects', { method: 'POST', body: payload });
      App.setMessage('#project-form-message', 'success', 'Project created successfully.');
      form.reset();
      await refreshProjects(created?.id || null);
      if (created?.id) await loadProject(created.id);
    } catch (error) {
      App.setMessage('#project-form-message', 'error', error.message);
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = originalLabel;
      }
    }
  }

  document.querySelector('#project-form').setAttribute('action', 'javascript:void(0);');
  document.querySelector('#project-form').addEventListener('submit', async event => {
    event.preventDefault();
    event.stopPropagation();
    await submitProjectForm(event.currentTarget);
  });

  document.querySelector('#member-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;

    try {
      const payload = App.serializeForm(form);
      const targetProjectId = payload.projectId || selectedProject?.id;
      if (!targetProjectId) throw new Error('Select a project first.');
      payload.emailOrUsername = (payload.emailOrUsername || '').trim();
      if (!payload.emailOrUsername) throw new Error('Enter an existing user email, username, or full name.');

      await App.api(`/api/projects/${targetProjectId}/members`, { method: 'POST', body: payload });
      App.setMessage('#member-form-message', 'success', 'Member added to project.');
      form.reset();
      document.querySelector('#memberRole').value = 'EDITOR';
      await refreshProjects(targetProjectId);
    } catch (error) {
      App.setMessage('#member-form-message', 'error', error.message);
    }
  });

  document.querySelector('#task-form').addEventListener('submit', async event => {
    event.preventDefault();

    try {
      const payload = App.serializeForm(event.currentTarget);
      const targetProjectId = payload.projectId || selectedProject?.id;
      if (!targetProjectId) throw new Error('Select a project first.');

      payload.title = (payload.title || '').trim();
      payload.description = (payload.description || '').trim();
      payload.projectId = targetProjectId;
      if (!payload.description) delete payload.description;
      if (!payload.userId) delete payload.userId;
      if (!payload.dueDate) delete payload.dueDate;

      if (editingTaskId) {
        await App.api(`/api/tasks/${editingTaskId}`, { method: 'PUT', body: payload });
        App.setMessage('#task-form-message', 'success', 'Task updated successfully.');
      } else {
        await App.api('/api/tasks', { method: 'POST', body: payload });
        App.setMessage('#task-form-message', 'success', 'Task created inside project.');
      }

      resetTaskForm();
      await refreshProjects(targetProjectId);
    } catch (error) {
      App.setMessage('#task-form-message', 'error', error.message);
    }
  });

  document.querySelector('#task-form-reset').addEventListener('click', resetTaskForm);
  document.querySelector('#memberProjectId').addEventListener('change', async event => {
    await syncSelectedProject(event.target.value);
  });
  document.querySelector('#taskProjectId').addEventListener('change', async event => {
    await syncSelectedProject(event.target.value);
  });
  document.querySelector('#task-search').addEventListener('input', renderTasks);
  document.querySelector('#task-status-filter').addEventListener('change', renderTasks);
});
