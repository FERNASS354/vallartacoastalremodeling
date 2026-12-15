// Photos and review text are part of the page. No connection to the preview server.
(() => {
  const dialog = document.querySelector('.review-dialog');
  if (dialog && typeof dialog.showModal === 'function') {
    dialog.querySelector('button').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
    for (const link of document.querySelectorAll('.client-photo')) {
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const image = dialog.querySelector('img');
        image.src = link.href;
        image.alt = link.querySelector('img').alt;
        dialog.querySelector('p').textContent = link.dataset.credit;
        dialog.showModal();
      });
    }
  }

  const form = document.querySelector('#site-review-form');
  const es = document.documentElement.lang === 'es';
  form.addEventListener('submit', event => {
    event.preventDefault();
    const fields = form.elements;
    for (const input of [fields.reviewer, fields.comment]) {
      input.value = input.value.trim();
      if (input.value.length < input.minLength) {
        input.setCustomValidity((es ? 'Mínimo de caracteres ' : 'Minimum characters ') + input.minLength);
        input.reportValidity();
        input.addEventListener('input', () => input.setCustomValidity(''), { once: true });
        return;
      }
    }
    if (!form.reportValidity() || !fields.publish.checked) return;
    const draft = new URL(form.action);
    draft.searchParams.set('text', [
      es ? 'Hola Luis, comparto mi reseña para la página web.' : 'Hi Luis, here is my review for the website.',
      fields.reviewer.value + ' · ' + fields.rating.value + '/5',
      fields.comment.value,
      form.querySelector('.review-consent').textContent.trim(),
    ].join('\n\n'));
    window.open(draft.href, '_blank', 'noopener,noreferrer');
  });
  form.querySelector('button[type="submit"]').disabled = false;
})();
