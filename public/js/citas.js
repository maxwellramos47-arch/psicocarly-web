const alertBox = document.getElementById('alertBox');
let currentUser = null;

let currentAppointmentId = null;
let rescheduleTimeSlot = null;
let newAppointmentTimeSlot = null;

let allAppointmentsCache = [];

const CLINICAL_HOURS = [
  '09:00', '10:00', '11:00', '12:00', 
  '14:00', '15:00', '16:00', '17:00', '18:00'
];

function showAlert(msg, isError = true) {
  alertBox.innerHTML = `<div class="alert ${isError ? 'alert-error' : 'alert-success'}">${msg}</div>`;
  setTimeout(() => { alertBox.innerHTML = ''; }, 4000);
}

function isWeekend(dateStr) {
  const dateObj = new Date(`${dateStr}T12:00:00`);
  const day = dateObj.getDay();
  return day === 0 || day === 6;
}

async function checkAuthAndInit() {
  try {
    const res = await fetch('/api/auth/me', { cache: 'no-store' });
    if (!res.ok) {
      window.location.href = '/auth.html';
      return;
    }
    const data = await res.json();
    currentUser = data.user;

    const isAdmin = currentUser.role === 'ADMIN';

    const navLink = document.getElementById('navAppointmentsLink');
    if (navLink) {
      navLink.textContent = isAdmin ? 'Panel Clínico' : 'Mis Citas';
    }

    document.getElementById('userHeader').innerHTML = `
      <h3>${isAdmin ? 'Panel de Control' : 'Bienvenido/a'}, <strong>${currentUser.name}</strong> 
      <span class="badge ${isAdmin ? 'badge-CONFIRMED' : 'badge-PENDING'}">${isAdmin ? 'Psicóloga Administradora' : 'Paciente'}</span></h3>
    `;

    if (isAdmin) {
      document.getElementById('adminPanel').style.display = 'block';
      document.getElementById('colUser').style.display = 'table-cell';
      document.getElementById('agendaTitle').textContent = 'Agenda Global de Consultas';
      document.getElementById('formTitle').textContent = 'Agendar Hora para Paciente';
      document.getElementById('agendaCard').style.display = 'none';
      loadPatients();
    } else {
      document.getElementById('agendaTitle').textContent = 'Mis Citas Agendadas';
      document.getElementById('formTitle').textContent = 'Solicitar Nueva Cita';
    }

    initNewAppointmentForm();
    loadAppointments();
  } catch (err) {
    window.location.href = '/auth.html';
  }
}

document.getElementById('logoutLink').addEventListener('click', async (e) => {
  e.preventDefault();
  await fetch('/api/auth/logout', { method: 'POST' });
  window.location.href = '/auth.html';
});

function switchAdminTab(tab) {
  document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
  event.target.closest('.tab-btn').classList.add('active');

  document.getElementById('tabRequests').style.display = tab === 'requests' ? 'block' : 'none';
  document.getElementById('agendaCard').style.display = tab === 'agenda' ? 'block' : 'none';
  document.getElementById('tabPatients').style.display = tab === 'patients' ? 'block' : 'none';
}

async function loadAppointments() {
  try {
    const res = await fetch('/api/appointments', { cache: 'no-store' });
    if (res.status === 401 || res.status === 403) {
      window.location.href = '/auth.html';
      return;
    }
    const data = await res.json();
    allAppointmentsCache = data.appointments || [];

    if (currentUser.role === 'ADMIN') {
      updateAdminDashboard(allAppointmentsCache);
    }
    renderAppointmentsTable(allAppointmentsCache);
  } catch (err) {
    showAlert(err.message);
  }
}

function updateAdminDashboard(appointments) {
  const pending = appointments.filter(a => a.status === 'PENDING');
  const confirmed = appointments.filter(a => a.status === 'CONFIRMED');

  document.getElementById('statPending').textContent = pending.length;
  document.getElementById('badgePending').textContent = pending.length;
  document.getElementById('statConfirmed').textContent = confirmed.length;

  const pendingList = document.getElementById('pendingRequestsList');
  if (pending.length === 0) {
    pendingList.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--muted)">No hay solicitudes pendientes de revisión.</td></tr>`;
    return;
  }

  pendingList.innerHTML = pending.map(app => {
    const d = new Date(app.date);
    const dateFormatted = `${d.toLocaleDateString('es-CL')} ${String(d.getUTCHours()).padStart(2,'0')}:${String(d.getUTCMinutes()).padStart(2,'0')} hrs`;
    const hasDescription = app.description && app.description.trim().length >= 10;

    return `
      <tr>
        <td><strong>${dateFormatted}</strong></td>
        <td>${app.user ? app.user.name : 'No identificado'}</td>
        <td><small>${app.user ? app.user.email : '-'}</small></td>
        <td>${app.title} ${app.description ? `<br><small style="color:var(--muted)">${app.description}</small>` : ''}</td>
        <td>
          <button class="btn btn-sm" onclick="changeStatus('${app.id}', 'CONFIRMED')">Aprobar</button>
          <button class="btn btn-sm btn-danger" onclick="changeStatus('${app.id}', 'CANCELLED')">Rechazar</button>
          ${hasDescription ? `<button class="btn btn-sm btn-secondary" onclick="openAiSummaryModal('${app.id}')">Resumir con IA</button>` : ''}
        </td>
      </tr>
    `;
  }).join('');
}

async function loadPatients() {
  try {
    const res = await fetch('/api/appointments/patients', { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();

    document.getElementById('statPatients').textContent = data.patients.length;
    const list = document.getElementById('patientsList');

    if (data.patients.length === 0) {
      list.innerHTML = `<tr><td colspan="4" style="text-align:center; color:var(--muted)">No hay pacientes registrados aún.</td></tr>`;
      return;
    }

    list.innerHTML = data.patients.map(p => `
      <tr>
        <td><strong>${p.name}</strong></td>
        <td>${p.email}</td>
        <td>${new Date(p.createdAt).toLocaleDateString('es-CL')}</td>
        <td><span class="badge badge-PENDING">${p._count.appointments} cita(s)</span></td>
      </tr>
    `).join('');
  } catch (err) {
    console.error('Error cargando pacientes:', err);
  }
}

function renderAppointmentsTable(appointments) {
  const tbody = document.getElementById('appointmentsList');
  const isAdmin = currentUser.role === 'ADMIN';

  if (!appointments || appointments.length === 0) {
    tbody.innerHTML = `<tr><td colspan="${isAdmin ? 5 : 4}">No hay citas agendadas.</td></tr>`;
    return;
  }

  tbody.innerHTML = appointments.map(app => {
    const d = new Date(app.date);
    const dateFormatted = `${d.toLocaleDateString('es-CL')} ${String(d.getUTCHours()).padStart(2,'0')}:${String(d.getUTCMinutes()).padStart(2,'0')} hrs`;
    const hasDescription = app.description && app.description.trim().length >= 10;

    return `
      <tr>
        <td><strong>${dateFormatted}</strong></td>
        <td><strong>${app.title}</strong><br><small style="color:var(--muted)">${app.description || ''}</small></td>
        ${isAdmin ? `<td>${app.user ? app.user.name : '-'}</td>` : ''}
        <td><span class="badge badge-${app.status}">${app.status}</span></td>
        <td>
          ${isAdmin && app.status === 'PENDING' ? `
            <button class="btn btn-sm" onclick="changeStatus('${app.id}', 'CONFIRMED')">Confirmar</button>
            <button class="btn btn-sm btn-danger" onclick="changeStatus('${app.id}', 'CANCELLED')">Rechazar</button>
          ` : ''}
          ${isAdmin && hasDescription ? `
            <button class="btn btn-sm btn-secondary" onclick="openAiSummaryModal('${app.id}')">Resumir con IA</button>
          ` : ''}
          <button class="btn btn-sm btn-primary" onclick="openRescheduleModal('${app.id}')">Mover</button>
          <button class="btn btn-sm btn-danger" onclick="deleteAppointment('${app.id}')">Eliminar</button>
        </td>
      </tr>
    `;
  }).join('');
}

const newAppDate = document.getElementById('newAppDate');
const newSlotsContainer = document.getElementById('newSlotsContainer');
const submitAppBtn = document.getElementById('submitAppBtn');

function initNewAppointmentForm() {
  const d = new Date();
  if (d.getDay() === 6) d.setDate(d.getDate() + 2);
  else if (d.getDay() === 0) d.setDate(d.getDate() + 1);

  const validDateIso = d.toISOString().split('T')[0];
  newAppDate.min = new Date().toISOString().split('T')[0];
  newAppDate.value = validDateIso;
  loadSlotsForNewApp(validDateIso);
}

newAppDate.addEventListener('change', () => {
  if (!newAppDate.value) return;

  if (isWeekend(newAppDate.value)) {
    showAlert('La consulta no atiende sábados ni domingos. Por favor selecciona un día de lunes a viernes.', true);
    newSlotsContainer.innerHTML = '<p style="color:var(--danger); grid-column: span 3;">Fines de semana no disponibles para atención.</p>';
    submitAppBtn.disabled = true;
    newAppointmentTimeSlot = null;
    return;
  }

  loadSlotsForNewApp(newAppDate.value);
});

async function loadSlotsForNewApp(dateStr) {
  newSlotsContainer.innerHTML = '<p style="font-size: 0.85rem; color: var(--muted); grid-column: span 3;">Consultando horarios...</p>';
  newAppointmentTimeSlot = null;
  submitAppBtn.disabled = true;

  try {
    const res = await fetch(`/api/appointments/occupied?date=${dateStr}`);
    const data = await res.json();
    const occupiedTimes = data.occupiedSlots.map(s => s.time);

    newSlotsContainer.innerHTML = CLINICAL_HOURS.map(hour => {
      const isOccupied = occupiedTimes.includes(hour);
      if (isOccupied) {
        return `<button type="button" class="slot-btn" disabled title="Hora Ocupada">${hour} (Ocupada)</button>`;
      }
      return `<button type="button" class="slot-btn" onclick="selectNewSlot(this, '${hour}')">${hour}</button>`;
    }).join('');
  } catch (err) {
    newSlotsContainer.innerHTML = '<p style="color:var(--danger); grid-column: span 3;">Error al obtener horarios.</p>';
  }
}

function selectNewSlot(buttonElement, hour) {
  newSlotsContainer.querySelectorAll('.slot-btn').forEach(b => b.classList.remove('selected'));
  buttonElement.classList.add('selected');
  newAppointmentTimeSlot = hour;
  submitAppBtn.disabled = false;
}

document.getElementById('appointmentForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!newAppDate.value || !newAppointmentTimeSlot) {
    showAlert('Debes seleccionar un horario disponible.');
    return;
  }

  const isoDateTime = `${newAppDate.value}T${newAppointmentTimeSlot}:00.000Z`;

  try {
    const res = await fetch('/api/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: document.getElementById('appTitle').value,
        description: document.getElementById('appDesc').value,
        date: isoDateTime
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Error al solicitar cita');

    showAlert('Cita agendada correctamente', false);
    document.getElementById('appTitle').value = '';
    document.getElementById('appDesc').value = '';
    loadSlotsForNewApp(newAppDate.value);
    loadAppointments();
    if (currentUser.role === 'ADMIN') loadPatients();
  } catch (err) {
    showAlert(err.message);
  }
});

const modal = document.getElementById('rescheduleModal');
const modalDatePicker = document.getElementById('modalDatePicker');
const modalSlotsContainer = document.getElementById('slotsContainer');
const confirmRescheduleBtn = document.getElementById('confirmRescheduleBtn');

function openRescheduleModal(appointmentId) {
  currentAppointmentId = appointmentId;
  rescheduleTimeSlot = null;
  confirmRescheduleBtn.disabled = true;

  const today = new Date().toISOString().split('T')[0];
  modalDatePicker.min = today;
  modalDatePicker.value = today;
  loadSlotsForReschedule(today);
  modal.style.display = 'flex';
}

function closeRescheduleModal() {
  modal.style.display = 'none';
  currentAppointmentId = null;
  rescheduleTimeSlot = null;
}

modalDatePicker.addEventListener('change', () => {
  if (!modalDatePicker.value) return;

  if (isWeekend(modalDatePicker.value)) {
    showAlert('No se atiende fines de semana. Selecciona de lunes a viernes.', true);
    modalSlotsContainer.innerHTML = '<p style="color:var(--danger); grid-column: span 3;">Fines de semana no disponibles.</p>';
    confirmRescheduleBtn.disabled = true;
    rescheduleTimeSlot = null;
    return;
  }

  loadSlotsForReschedule(modalDatePicker.value);
});

async function loadSlotsForReschedule(dateStr) {
  modalSlotsContainer.innerHTML = '<p style="font-size: 0.85rem; color: var(--muted); grid-column: span 3;">Consultando agenda...</p>';
  rescheduleTimeSlot = null;
  confirmRescheduleBtn.disabled = true;

  try {
    const res = await fetch(`/api/appointments/occupied?date=${dateStr}`);
    const data = await res.json();

    const occupiedTimes = data.occupiedSlots
      .filter(s => s.id !== currentAppointmentId)
      .map(s => s.time);

    modalSlotsContainer.innerHTML = CLINICAL_HOURS.map(hour => {
      const isOccupied = occupiedTimes.includes(hour);
      if (isOccupied) {
        return `<button type="button" class="slot-btn" disabled title="Hora Ocupada">${hour} (Ocupada)</button>`;
      }
      return `<button type="button" class="slot-btn" onclick="selectRescheduleSlot(this, '${hour}')">${hour}</button>`;
    }).join('');
  } catch (err) {
    modalSlotsContainer.innerHTML = '<p style="color:var(--danger); grid-column: span 3;">Error al obtener horarios.</p>';
  }
}

function selectRescheduleSlot(buttonElement, hour) {
  modalSlotsContainer.querySelectorAll('.slot-btn').forEach(b => b.classList.remove('selected'));
  buttonElement.classList.add('selected');
  rescheduleTimeSlot = hour;
  confirmRescheduleBtn.disabled = false;
}

async function submitReschedule() {
  if (!currentAppointmentId || !modalDatePicker.value || !rescheduleTimeSlot) return;

  const isoDateTime = `${modalDatePicker.value}T${rescheduleTimeSlot}:00.000Z`;

  try {
    const res = await fetch(`/api/appointments/${currentAppointmentId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: isoDateTime })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Error al reprogramar');

    showAlert(data.message, false);
    closeRescheduleModal();
    loadSlotsForNewApp(newAppDate.value);
    loadAppointments();
  } catch (err) {
    showAlert(err.message);
  }
}

async function changeStatus(id, status) {
  try {
    const res = await fetch(`/api/appointments/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'No se pudo actualizar el estado');
    
    showAlert(data.message, false);
    loadSlotsForNewApp(newAppDate.value);
    loadAppointments();
  } catch (err) {
    showAlert(err.message);
  }
}

async function deleteAppointment(id) {
  if (!confirm('¿Seguro que deseas eliminar esta cita de la agenda?')) return;
  try {
    const res = await fetch(`/api/appointments/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Error al eliminar');
    showAlert('Cita eliminada correctamente', false);
    loadSlotsForNewApp(newAppDate.value);
    loadAppointments();
    if (currentUser.role === 'ADMIN') loadPatients();
  } catch (err) {
    showAlert(err.message);
  }
}

async function openAiSummaryModal(appointmentId) {
  const modal = document.getElementById('aiSummaryModal');
  const content = document.getElementById('aiSummaryContent');
  const app = allAppointmentsCache.find(a => a.id === appointmentId);

  if (!app || !app.description) {
    showAlert('Esta solicitud no tiene observaciones para resumir.');
    return;
  }

  modal.style.display = 'flex';
  content.innerHTML = '<p>Analizando descripción con IA...</p>';

  try {
    const res = await fetch('/api/ai/summarize-note', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ description: app.description })
    });

    const json = await res.json();

    if (!res.ok || !json.ok) {
      content.innerHTML = `<p style="color: var(--danger);">${json.error || 'No se pudo generar el resumen.'}</p>`;
      return;
    }

    const { resumen_claro, tema_principal, urgencia_sugerida, preguntas_sugeridas } = json.data;
    const questionsHtml = (preguntas_sugeridas || [])
      .map(q => `<li>${q}</li>`)
      .join('');

    content.innerHTML = `
      <div style="margin-bottom: 0.75rem;">
        <strong>Tema principal:</strong> ${tema_principal}<br>
        <strong>Urgencia sugerida:</strong> <span style="text-transform: uppercase;">${urgencia_sugerida}</span>
      </div>
      <div style="margin-bottom: 0.75rem;">
        <strong>Resumen claro:</strong>
        <p style="margin: 0.25rem 0 0;">${resumen_claro}</p>
      </div>
      <div>
        <strong>Preguntas sugeridas para la primera sesión:</strong>
        <ul style="margin: 0.25rem 0 0 1.2rem;">${questionsHtml}</ul>
      </div>
    `;
  } catch (err) {
    console.error('Error al consultar resumen IA:', err);
    content.innerHTML = '<p style="color: var(--danger);">Error de conexión al generar el resumen.</p>';
  }
}

function closeAiSummaryModal() {
  document.getElementById('aiSummaryModal').style.display = 'none';
}

checkAuthAndInit();

checkAuthAndInit();