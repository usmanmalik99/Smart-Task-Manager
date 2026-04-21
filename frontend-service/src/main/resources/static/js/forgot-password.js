
document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('#forgot-form');
  const card = document.querySelector('#reset-code-card');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    App.setMessage('#form-message', 'info', 'Generating a reset code...');
    card.classList.add('hidden');
    try {
      const payload = App.serializeForm(form);
      const response = await App.api('/api/auth/forgot-password', {method: 'POST', body: payload, includeAuth: false});
      const code = response.demoCode || '';
      App.setPendingEmail(payload.email);
      App.setLastCode(code);
      App.setMessage('#form-message', 'success', response.message || 'Reset code created.');
      if (code) {
        card.innerHTML = `<strong>Reset code</strong><p>Use this code on the reset password page.</p><div class="message info">${App.escapeHtml(code)}</div><a class="button button-primary button-small" href="/reset-password?email=${encodeURIComponent(payload.email)}&code=${encodeURIComponent(code)}">Reset password</a>`;
        card.classList.remove('hidden');
      }
    } catch (error) {
      App.setMessage('#form-message', 'error', error.message);
    }
  });
});
