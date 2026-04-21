
document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  document.querySelector('#email').value = params.get('email') || App.getPendingEmail();
  document.querySelector('#code').value = params.get('code') || App.getLastCode();
  document.querySelector('#reset-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    App.setMessage('#form-message', 'info', 'Resetting your password...');
    try {
      const payload = App.serializeForm(event.currentTarget);
      const response = await App.api('/api/auth/reset-password', {method: 'POST', body: payload, includeAuth: false});
      App.setMessage('#form-message', 'success', response.message || 'Password reset successful. Redirecting to login...');
      setTimeout(() => window.location.href = '/login', 900);
    } catch (error) {
      App.setMessage('#form-message', 'error', error.message);
    }
  });
});
