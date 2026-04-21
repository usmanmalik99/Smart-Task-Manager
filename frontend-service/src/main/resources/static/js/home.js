
document.addEventListener('DOMContentLoaded', () => {
  if (App.getAccessToken()) {
    const primary = document.querySelector('.hero-actions .button-primary');
    if (primary) {
      primary.textContent = 'Open dashboard';
      primary.setAttribute('href', '/dashboard');
    }
  }
});
