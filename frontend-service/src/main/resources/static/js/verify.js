
document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  document.querySelector('#email').value = params.get('email') || App.getPendingEmail();
  document.querySelector('#resendEmail').value = params.get('email') || App.getPendingEmail();
  document.querySelector('#code').value = params.get('code') || App.getLastCode();

  document.querySelector('#verify-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    App.setMessage('#form-message', 'info', 'Verifying your email...');
    try {
      const payload = App.serializeForm(event.currentTarget);
      const response = await App.api('/api/auth/verify-email', {method: 'POST', body: payload, includeAuth: false});
      App.setMessage('#form-message', 'success', response.message || 'Email verified. You can now log in.');
      setTimeout(() => window.location.href = '/login', 900);
    } catch (error) {
      App.setMessage('#form-message', 'error', error.message);
    }
  });

  document.querySelector('#resend-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    App.setMessage('#resend-message', 'info', 'Generating a new code...');
    try {
      const email = document.querySelector('#resendEmail').value.trim();
      const response = await App.api('/api/auth/resend-verification', {method: 'POST', body: {email}, includeAuth: false});
      const code = response.demoCode || '';
      App.setPendingEmail(email);
      App.setLastCode(code);
      document.querySelector('#code').value = code;
      App.setMessage('#resend-message', 'success', `${response.message || 'New code generated.'}${code ? ` Demo code: ${code}` : ''}`);
    } catch (error) {
      App.setMessage('#resend-message', 'error', error.message);
    }
  });
});
