const alertBox = document.getElementById('alertBox');
const form = document.getElementById('contactForm');
const btn = document.getElementById('submitBtn');
const nameInput = document.getElementById('contactName');
const emailInput = document.getElementById('contactEmail');
const authBtn = document.getElementById('authBtn');
const navAppointmentsLink = document.getElementById('navAppointmentsLink');

async function loadUserData() {
  try {
    const res = await fetch('/api/auth/me', { cache: 'no-store' });
    if (!res.ok) {
      window.location.href = '/auth.html';
      return;
    }
    const data = await res.json();
    nameInput.value = data.user.name;
    emailInput.value = data.user.email;

    if (data.user.role === 'ADMIN' && navAppointmentsLink) {
      navAppointmentsLink.textContent = 'Panel Clínico';
    }
  } catch (err) {
    window.location.href = '/auth.html';
  }
}

if (authBtn) {
  authBtn.addEventListener('click', async (e) => {
    e.preventDefault();
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      window.location.href = '/auth.html';
    } catch (err) {
      window.location.href = '/auth.html';
    }
  });
}

loadUserData();

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  btn.disabled = true;
  btn.textContent = 'Enviando...';

  try {
    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: nameInput.value,
        email: emailInput.value,
        message: document.getElementById('contactMessage').value
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Error al enviar mensaje');

    alertBox.innerHTML = `
      <div class="alert alert-success">
        <p>${data.message}</p>
        ${data.previewUrl ? `<p><a href="${data.previewUrl}" target="_blank" style="color:var(--primary); font-weight:bold;">👉 Clic aquí para ver el correo simulado en Ethereal</a></p>` : ''}
      </div>
    `;
    document.getElementById('contactMessage').value = '';
  } catch (err) {
    alertBox.innerHTML = `<div class="alert alert-error">${err.message}</div>`;
  } finally {
    btn.disabled = false;
    btn.textContent = 'Enviar Mensaje';
  }
});