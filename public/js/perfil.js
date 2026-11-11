const alertBox = document.getElementById('alertBox');

function showAlert(msg, isError = true) {
  alertBox.innerHTML = `<div class="alert ${isError ? 'alert-error' : 'alert-success'}">${msg}</div>`;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function loadProfile() {
  try {
    const res = await fetch('/api/users/profile');
    if (!res.ok) {
      if (res.status === 401) window.location.href = '/auth.html';
      throw new Error('Error al cargar la información del perfil');
    }
    const data = await res.json();
    const u = data.user;

    document.getElementById('profName').value = u.name || '';
    document.getElementById('profEmail').value = u.email || '';
    document.getElementById('profRut').value = u.rut || '';
    document.getElementById('profPhone').value = u.phone || '';
    document.getElementById('profAddress').value = u.address || '';
    
    if (u.birthDate) {
      document.getElementById('profBirthDate').value = u.birthDate.split('T')[0];
    }

    if (!u.profileCompleted) {
      showAlert('Por favor completa tus datos de identificación para habilitar la firma de consentimientos y solicitud de citas.', false);
    }
  } catch (err) {
    showAlert(err.message, true);
  }
}

document.getElementById('profileForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  alertBox.innerHTML = '';

  const payload = {
    name: document.getElementById('profName').value.trim(),
    rut: document.getElementById('profRut').value.trim(),
    phone: document.getElementById('profPhone').value.trim(),
    birthDate: document.getElementById('profBirthDate').value,
    address: document.getElementById('profAddress').value.trim()
  };

  try {
    const res = await fetch('/api/users/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Error al actualizar');

    showAlert('Ficha clínica guardada exitosamente.', false);
  } catch (err) {
    showAlert(err.message, true);
  }
});

document.getElementById('logoutBtn').addEventListener('click', async () => {
  await fetch('/api/auth/logout', { method: 'POST' });
  window.location.href = '/auth.html';
});

loadProfile();