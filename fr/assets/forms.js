document.querySelectorAll('[data-sb-form]').forEach(form => {
  const button = form.querySelector('button[type="submit"]');
  const status = form.querySelector('.sb-form-status');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!form.reportValidity() || button.disabled) return;
    button.disabled = true;
    status.textContent = 'Envoi de votre demande…';
    status.dataset.state = 'pending';
    try {
      const response = await fetch(form.action, {method: 'POST', body: new FormData(form), headers: {'Accept': 'application/json'}});
      if (!response.ok) throw new Error('Submission failed');
      form.reset();
      status.textContent = 'Merci ! Votre demande a été envoyée pour examen.';
      status.dataset.state = 'success';
    } catch (error) {
      status.textContent = 'Votre demande n’a pas pu être envoyée. Réessayez dans un instant ; vos informations ont été conservées.';
      status.dataset.state = 'error';
    } finally { button.disabled = false; }
  });
});
