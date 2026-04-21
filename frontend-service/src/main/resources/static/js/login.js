
document.addEventListener('DOMContentLoaded', () => {
  if (App.getAccessToken()) {
    window.location.href = '/dashboard';
    return;
  }
  const form = document.querySelector('#login-form');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    App.setMessage('#form-message', 'info', 'Logging you in...');
    try {
      const payload = App.serializeForm(form);
      const response = await App.api('/api/auth/login', {method: 'POST', body: payload, includeAuth: false});
      App.storeAuth(response);
      App.setMessage('#form-message', 'success', response.message || 'Login successful. Redirecting...');
      setTimeout(() => window.location.href = '/dashboard', 700);
    } catch (error) {
      App.setMessage('#form-message', 'error', error.message);
    }
  });
});
