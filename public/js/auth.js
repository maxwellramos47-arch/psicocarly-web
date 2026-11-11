const alertBox = document.getElementById('alertBox');

function showAlert(msg, isError = true) {
  alertBox.innerHTML = `<div class="alert ${isError ? 'alert-error' : 'alert-success'}">${msg}</div>`;
  setTimeout(() => { alertBox.innerHTML = ''; }, 6000);
}

function switchTab(tab) {
  const isLogin = tab === 'login';
  document.getElementById('tabLogin').classList.toggle('active', isLogin);
  document.getElementById('tabRegister').classList.toggle('active', !isLogin);
  document.getElementById('loginForm').style.display = isLogin ? 'block' : 'none';
  document.getElementById('registerForm').style.display = isLogin ? 'none' : 'block';
  alertBox.innerHTML = '';
}

function togglePasswordVisibility(inputId, buttonElement) {
  const input = document.getElementById(inputId);
  const isHidden = input.type === 'password';

  input.type = isHidden ? 'text' : 'password';

  const iconEyeOpen = `
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
    </svg>
  `;

  const iconEyeSlash = `
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
    </svg>
  `;

  buttonElement.innerHTML = isHidden ? iconEyeOpen : iconEyeSlash;
  buttonElement.title = isHidden ? 'Ocultar contraseña' : 'Mostrar contraseña';
}

document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  alertBox.innerHTML = '';

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: document.getElementById('loginEmail').value.trim(),
        password: document.getElementById('loginPassword').value
      })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || 'Error al iniciar sesión');
    }

    window.location.href = '/citas';
  } catch (err) {
    showAlert(err.message, true);
  }
});

document.getElementById('registerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  alertBox.innerHTML = '';

  const name = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value;
  const passwordConfirm = document.getElementById('regPasswordConfirm').value;

  if (password.length < 8) {
    showAlert('La contraseña debe tener mínimo 8 caracteres.', true);
    return;
  }

  if (!/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
    showAlert('La contraseña debe incluir al menos una letra mayúscula y un número.', true);
    return;
  }

  if (password !== passwordConfirm) {
    showAlert('Las contraseñas no coinciden. Por favor verifícalas.', true);
    return;
  }

  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });

    const data = await res.json();

    if (!res.ok) {
      const errorMessage = data.message || (data.errors ? data.errors.join('. ') : 'Error al registrar usuario');
      throw new Error(errorMessage);
    }

    showAlert('¡Cuenta creada exitosamente! Ya puedes iniciar sesión con tus credenciales.', false);
    document.getElementById('registerForm').reset();
    setTimeout(() => {
      switchTab('login');
      document.getElementById('loginEmail').value = email;
    }, 1500);
  } catch (err) {
    showAlert(err.message, true);
  }
});