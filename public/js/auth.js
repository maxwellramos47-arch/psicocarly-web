const alertBox = document.getElementById('alertBox');

function showAlert(msg, isError = true) {
  if (!alertBox) return;
  alertBox.innerHTML = `<div class="alert ${isError ? 'alert-error' : 'alert-success'}">${msg}</div>`;
  setTimeout(() => { alertBox.innerHTML = ''; }, 6000);
}

function switchTab(tab) {
  const isLogin = tab === 'login';
  const tabLogin = document.getElementById('tabLogin');
  const tabRegister = document.getElementById('tabRegister');
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const forgotBox = document.getElementById('forgotPasswordBox');

  if (tabLogin) tabLogin.classList.toggle('active', isLogin);
  if (tabRegister) tabRegister.classList.toggle('active', !isLogin);
  if (loginForm) loginForm.style.display = isLogin ? 'block' : 'none';
  if (registerForm) registerForm.style.display = isLogin ? 'none' : 'block';
  if (forgotBox) forgotBox.style.display = 'none';

  if (alertBox) alertBox.innerHTML = '';
}

function togglePasswordVisibility(inputId, buttonElement) {
  const input = document.getElementById(inputId);
  if (!input) return;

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

const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (alertBox) alertBox.innerHTML = '';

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
}

const registerForm = document.getElementById('registerForm');
if (registerForm) {
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (alertBox) alertBox.innerHTML = '';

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
      registerForm.reset();
      setTimeout(() => {
        switchTab('login');
        const loginEmail = document.getElementById('loginEmail');
        if (loginEmail) loginEmail.value = email;
      }, 1500);
    } catch (err) {
      showAlert(err.message, true);
    }
  });
}

const forgotLink = document.getElementById('forgotPasswordLink');
const cancelRecoveryBtn = document.getElementById('cancelRecoveryBtn');
const sendRecoveryBtn = document.getElementById('sendRecoveryBtn');
const forgotBox = document.getElementById('forgotPasswordBox');
const recoveryEmailInput = document.getElementById('recoveryEmail');

if (forgotLink && forgotBox) {
  forgotLink.addEventListener('click', (e) => {
    e.preventDefault();
    forgotBox.style.display = forgotBox.style.display === 'none' ? 'block' : 'none';
    if (alertBox) alertBox.innerHTML = '';
  });
}

if (cancelRecoveryBtn && forgotBox) {
  cancelRecoveryBtn.addEventListener('click', () => {
    forgotBox.style.display = 'none';
    if (alertBox) alertBox.innerHTML = '';
  });
}

if (sendRecoveryBtn && recoveryEmailInput && forgotBox) {
  sendRecoveryBtn.addEventListener('click', async (e) => {
    const btn = e.target;
    const email = recoveryEmailInput.value.trim();

    if (!email) {
      showAlert('Por favor ingresa tu correo electrónico.', true);
      return;
    }

    btn.disabled = true;
    btn.textContent = 'Enviando...';
    if (alertBox) alertBox.innerHTML = '';

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'No se pudo procesar la solicitud');

      showAlert(data.message, false);
      recoveryEmailInput.value = '';
      forgotBox.style.display = 'none';
    } catch (err) {
      showAlert(err.message, true);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Enviar enlace';
    }
  });
}