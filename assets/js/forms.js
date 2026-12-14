document.querySelectorAll('[data-sb-form]').forEach(form => {
  const button = form.querySelector('button[type="submit"]');
  const status = form.querySelector('.sb-form-status');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!form.reportValidity() || button.disabled) return;
    button.disabled = true;
    status.textContent = 'Sending your request…';
    status.dataset.state = 'pending';
    try {
      const response = await fetch(form.action, {method: 'POST', body: new FormData(form), headers: {'Accept': 'application/json'}});
      if (!response.ok) throw new Error('Submission failed');
      form.reset();
      status.textContent = 'Thank you! Your request has been sent for review.';
      status.dataset.state = 'success';
    } catch (error) {
      status.textContent = 'Your request could not be sent. Please try again in a moment. Your information has been kept in the form.';
      status.dataset.state = 'error';
    } finally { button.disabled = false; }
  });
});
