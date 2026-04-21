document.addEventListener('DOMContentLoaded', async () => {
  const malikWorkspaceBuild = 'u$man-malik-v22';
  document.documentElement.dataset.workspaceBuild = malikWorkspaceBuild;
  let user;
  try {
    user = await App.requireAuth();
    hydrate(user);
    fillProfile(user);
    await App.updateNotificationBadges();
  } catch (_) { return; }

  function hydrate(data) {
    document.querySelector('#top-profile-name').textContent = data.fullName;
    document.querySelector('.profile-avatar').textContent = (data.fullName || 'U').charAt(0).toUpperCase();
    document.querySelector('#profile-stats').innerHTML = `
      <article class="card metric-card"><div class="metric-label">Role</div><div class="metric-value small-metric">${App.escapeHtml(data.role || 'USER')}</div><div class="metric-note">Current access level</div></article>
      <article class="card metric-card"><div class="metric-label">Email</div><div class="metric-value small-metric">${App.escapeHtml(data.email || '—')}</div><div class="metric-note">Login email</div></article>
      <article class="card metric-card"><div class="metric-label">Verified</div><div class="metric-value">${data.verified ? 'Yes' : 'No'}</div><div class="metric-note">Account verification</div></article>
      <article class="card metric-card"><div class="metric-label">Member since</div><div class="metric-value small-metric">${App.escapeHtml(App.formatDate(data.createdAt))}</div><div class="metric-note">Workspace joined date</div></article>
    `;
  }

  function fillProfile(data) {
    document.querySelector('#fullName').value = data.fullName || '';
    document.querySelector('#email').value = data.email || '';
    document.querySelector('#role').value = data.role || '';
    document.querySelector('#verified').value = data.verified ? 'Yes' : 'No';
  }

  document.querySelector('#profile-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      const payload = App.serializeForm(event.currentTarget);
      user = await App.api('/api/users/me', { method: 'PUT', body: payload });
      localStorage.setItem('stm.user', JSON.stringify(user));
      hydrate(user);
      fillProfile(user);
      App.setMessage('#profile-message', 'success', 'Profile updated successfully.');
    } catch (error) {
      App.setMessage('#profile-message', 'error', error.message);
    }
  });

  document.querySelector('#password-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const payload = App.serializeForm(event.currentTarget);
    if (payload.newPassword !== payload.confirmPassword) {
      App.setMessage('#password-message', 'error', 'New password and confirm password must match.');
      return;
    }
    try {
      await App.api('/api/auth/change-password', { method: 'POST', body: payload });
      event.currentTarget.reset();
      App.setMessage('#password-message', 'success', 'Password changed successfully.');
    } catch (error) {
      App.setMessage('#password-message', 'error', error.message);
    }
  });
});
