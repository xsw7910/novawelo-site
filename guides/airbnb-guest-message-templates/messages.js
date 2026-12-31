'use strict';
document.querySelectorAll('.copy-message').forEach(button => {
  button.addEventListener('click', async () => {
    const field=document.getElementById(button.dataset.message);
    const status=button.parentElement.querySelector('.status');
    try {
      await navigator.clipboard.writeText(field.value);
      status.textContent='Copied!';
    } catch {
      field.focus(); field.select();
      status.textContent='Message selected. Use your device’s Copy command.';
    }
  });
});
