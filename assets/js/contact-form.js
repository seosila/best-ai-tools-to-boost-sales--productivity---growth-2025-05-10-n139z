const contactFormMessages = {
  en: {pending: 'Sending your request…', success: 'Thank you! Your request has been sent for review.', error: 'Your request could not be sent. Please try again in a moment. Your information has been kept in the form.'},
  de: {pending: 'Ihre Anfrage wird gesendet …', success: 'Vielen Dank! Ihre Anfrage wurde zur Prüfung gesendet.', error: 'Ihre Anfrage konnte nicht gesendet werden. Bitte versuchen Sie es in Kürze erneut. Ihre Angaben wurden im Formular beibehalten.'},
  fr: {pending: 'Envoi de votre demande…', success: 'Merci ! Votre demande a été envoyée pour examen.', error: 'Votre demande n’a pas pu être envoyée. Réessayez dans un instant ; vos informations ont été conservées.'}
};
const contactMessages = contactFormMessages[document.documentElement.lang] || contactFormMessages.en;
document.querySelectorAll('[data-sb-contact-form]').forEach(form => {
  const button = form.querySelector('button[type="submit"]');
  const status = form.querySelector('.sb-form-status');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!form.reportValidity() || button.disabled) return;
    button.disabled = true;
    status.textContent = contactMessages.pending;
    status.dataset.state = 'pending';
    try {
      const response = await fetch(form.action, {method: 'POST', body: new FormData(form), headers: {'Accept': 'application/json'}});
      if (!response.ok) throw new Error('Submission failed');
      form.reset();
      status.textContent = contactMessages.success;
      status.dataset.state = 'success';
    } catch (error) {
      status.textContent = contactMessages.error;
      status.dataset.state = 'error';
    } finally { button.disabled = false; }
  });
});
