
document.addEventListener('DOMContentLoaded', async () => {
  let users = [];
  try {
    await App.requireAuth(true);
    await loadUsers();
  } catch (_) { return; }

  function mapFormData(data, isUpdate) {
    const payload = {
      fullName: data.fullName,
      role: data.role,
      verified: data.verified === 'true'
    };
    if (!isUpdate) {
      payload.email = data.email;
      payload.password = data.password;
    }
    return payload;
  }

  function togglePasswordField(isUpdate) {
    const wrap = document.querySelector('#password-wrap');
    wrap.classList.toggle('hidden', isUpdate);
    document.querySelector('#email').disabled = isUpdate;
  }

  function resetForm() {
    document.querySelector('#admin-user-form').reset();
    document.querySelector('#userId').value = '';
    document.querySelector('#user-form-title').textContent = 'Create user';
    document.querySelector('#role').value = 'USER';
    document.querySelector('#verified').value = 'true';
    togglePasswordField(false);
  }

  async function loadUsers() {
    users = await App.api('/api/users');
    renderUsers();
  }

  function renderUsers() {
    const search = document.querySelector('#user-search').value.toLowerCase().trim();
    const filtered = users.filter(user => !search || [user.fullName, user.email, user.role].some(v => (v || '').toLowerCase().includes(search)));
    const wrap = document.querySelector('#admin-users-table');
    if (!filtered.length) {
      wrap.innerHTML = App.emptyState('No users found.');
      return;
    }
    wrap.innerHTML = `<table class="table"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Verified</th><th>Created</th><th>Actions</th></tr></thead><tbody>${filtered.map(user => `
      <tr>
        <td>${App.escapeHtml(user.fullName)}</td>
        <td>${App.escapeHtml(user.email)}</td>
        <td>${App.escapeHtml(user.role)}</td>
        <td>${user.verified ? '<span class="pill pill-success">Verified</span>' : '<span class="pill pill-warning">Pending</span>'}</td>
        <td>${App.escapeHtml(App.formatDateTime(user.createdAt))}</td>
        <td><div class="action-stack">
          <button class="button button-small button-secondary" data-action="edit" data-id="${user.id}">Edit</button>
          <button class="button button-small button-danger" data-action="delete" data-id="${user.id}">Delete</button>
        </div></td>
      </tr>`).join('')}</tbody></table>`;
    wrap.querySelectorAll('[data-action="edit"]').forEach(button => button.addEventListener('click', () => fillForm(button.dataset.id)));
    wrap.querySelectorAll('[data-action="delete"]').forEach(button => button.addEventListener('click', () => deleteUser(button.dataset.id)));
  }

  function fillForm(id) {
    const user = users.find(item => String(item.id) === String(id));
    if (!user) return;
    document.querySelector('#userId').value = user.id;
    document.querySelector('#fullName').value = user.fullName;
    document.querySelector('#email').value = user.email;
    document.querySelector('#role').value = user.role;
    document.querySelector('#verified').value = String(user.verified);
    document.querySelector('#user-form-title').textContent = 'Edit user';
    togglePasswordField(true);
    window.scrollTo({top: 0, behavior: 'smooth'});
  }

  async function deleteUser(id) {
    if (!confirm('Delete this user?')) return;
    try {
      await App.api(`/api/users/${id}`, {method: 'DELETE'});
      App.setMessage('#admin-user-message', 'success', 'User deleted successfully.');
      await loadUsers();
      resetForm();
    } catch (error) {
      App.setMessage('#admin-user-message', 'error', error.message);
    }
  }

  document.querySelector('#admin-user-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    App.setMessage('#admin-user-message', 'info', 'Saving user...');
    const id = document.querySelector('#userId').value;
    const formData = App.serializeForm(event.currentTarget);
    if (!id && !formData.password) {
      App.setMessage('#admin-user-message', 'error', 'Temporary password is required when creating a new user.');
      return;
    }
    try {
      if (id) {
        await App.api(`/api/users/${id}`, {method: 'PUT', body: mapFormData(formData, true)});
        App.setMessage('#admin-user-message', 'success', 'User updated successfully.');
      } else {
        await App.api('/api/users', {method: 'POST', body: mapFormData(formData, false)});
        App.setMessage('#admin-user-message', 'success', 'User created successfully.');
      }
      resetForm();
      await loadUsers();
    } catch (error) {
      App.setMessage('#admin-user-message', 'error', error.message);
    }
  });

  document.querySelector('#user-form-reset').addEventListener('click', resetForm);
  document.querySelector('#user-search').addEventListener('input', renderUsers);
});
