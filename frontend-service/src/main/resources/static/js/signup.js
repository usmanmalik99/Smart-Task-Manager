document.addEventListener('DOMContentLoaded', async () => {
  const form = document.querySelector('#signup-form');
  const verifySection = document.querySelector('#verify-section');
  const verifyForm = document.querySelector('#verify-form');
  const emailInput = document.querySelector('#email');
  const verifyEmailInput = document.querySelector('#verify-email');
  const demoCodeBox = document.querySelector('#demo-code-box');
  const demoCodeValue = document.querySelector('#demo-code-value');

  if (form) {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      App.setMessage('#signup-message', 'info', 'Creating account...');
      try {
        const payload = App.serializeForm(form);
        payload.role = 'USER';

        const response = await App.api('/api/auth/signup', {
          method: 'POST',
          includeAuth: false,
          body: payload
        });

        App.setMessage('#signup-message', 'success', response.message || 'Signup successful.');

        if (response.requiresVerification) {
          if (verifySection) verifySection.classList.remove('hidden');
          if (verifyEmailInput && emailInput) verifyEmailInput.value = emailInput.value || '';

          if (response.demoCode && demoCodeBox && demoCodeValue) {
            demoCodeValue.textContent = response.demoCode;
            demoCodeBox.classList.remove('hidden');
          }
        } else if (response.accessToken) {
          App.storeTokens(response);
          window.location.href = '/dashboard';
        }
      } catch (error) {
        App.setMessage('#signup-message', 'error', error.message);
      }
    });
  }

  if (verifyForm) {
    verifyForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      App.setMessage('#verify-message', 'info', 'Verifying account...');
      try {
        const payload = App.serializeForm(verifyForm);
        const response = await App.api('/api/auth/verify-email', {
          method: 'POST',
          includeAuth: false,
          body: payload
        });

        App.setMessage('#verify-message', 'success', response.message || 'Email verified successfully. You can log in now.');
        setTimeout(() => { window.location.href = '/login'; }, 1200);
      } catch (error) {
        App.setMessage('#verify-message', 'error', error.message);
      }
    });
  }
});
