const urlParams = new URLSearchParams(window.location.search);
const token = urlParams.get('token');
const alertBox = document.getElementById('alertBox');
const resetForm = document.getElementById('resetForm');

function showAlert(msg, isError = true) {
  if (!alertBox) return;
  alertBox.innerHTML = `<div class="alert ${isError ? 'alert-error' : 'alert-success'}">${msg}</div>`;
}

if (!token) {
  showAlert('Enlace inválido o expirado. No se ha proporcionado un token de recuperación.', true);
  if (resetForm) resetForm.style.display = 'none';
}

if (resetForm) {
  resetForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (alertBox) alertBox.innerHTML = '';

    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (newPassword.length < 8) {
      showAlert('La contraseña debe tener mínimo 8 caracteres.', true);
      return;
    }

    if (!/[A-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      showAlert('La contraseña debe incluir al menos una letra mayúscula y un número.', true);
      return;
    }

    if (newPassword !== confirmPassword) {
      showAlert('Las contraseñas no coinciden.', true);
      return;
    }

    const submitBtn = resetForm.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Guardando...';
    }

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error al restablecer la contraseña');

      showAlert(`${data.message} Redirigiendo al inicio de sesión...`, false);
      resetForm.reset();
      setTimeout(() => {
        window.location.href = '/auth.html';
      }, 2500);
    } catch (err) {
      showAlert(err.message, true);
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Guardar Contraseña';
      }
    }
  });
}