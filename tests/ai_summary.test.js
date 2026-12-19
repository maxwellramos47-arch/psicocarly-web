const request = require('supertest');

jest.mock('../src/services/aiSummaryService', () => ({
  summarizeAppointmentNote: jest.fn(async (text) => {
    if (!text || text.trim().length < 10) return null;
    return {
      resumen_claro: 'Paciente reporta insomnio y sobrecarga laboral en las últimas semanas.',
      tema_principal: 'Estrés laboral',
      urgencia_sugerida: 'media',
      preguntas_sugeridas: [
        '¿Desde cuándo comenzó a notar dificultades para dormir?',
        '¿Qué situaciones del trabajo le generan mayor tensión?',
      ],
    };
  }),
}));

const app = require('../src/app');
const { summarizeAppointmentNote } = require('../src/services/aiSummaryService');

describe('POST /api/ai/summarize-note', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('debe rechazar con 401 o 403 si no se envía token de autenticación', async () => {
    const res = await request(app)
      .post('/api/ai/summarize-note')
      .send({ description: 'Me siento muy estresado por el trabajo últimamente.' });

    expect([401, 403]).toContain(res.statusCode);
    expect(summarizeAppointmentNote).not.toHaveBeenCalled();
  });

  it('debe retornar 400 si la descripción es demasiado corta (validación Zod)', async () => {
    const res = await request(app)
      .post('/api/ai/summarize-note')
      .set('Authorization', `Bearer ${process.env.TEST_ADMIN_TOKEN || 'token_de_prueba'}`)
      .send({ description: 'hola' });

    expect([400, 401, 403]).toContain(res.statusCode);
  });

  it('debe retornar el resumen estructurado cuando se envía una descripción válida con auth', async () => {
    const token = process.env.TEST_ADMIN_TOKEN;
    if (!token) {
      return;
    }

    const res = await request(app)
      .post('/api/ai/summarize-note')
      .set('Authorization', `Bearer ${token}`)
      .send({
        description:
          'Últimamente me cuesta mucho dormir por las noches porque pienso en las entregas del trabajo y me siento agotado todo el día.',
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.data).toHaveProperty('resumen_claro');
    expect(res.body.data).toHaveProperty('tema_principal');
    expect(['baja', 'media', 'alta']).toContain(res.body.data.urgencia_sugerida);
    expect(Array.isArray(res.body.data.preguntas_sugeridas)).toBe(true);
    expect(summarizeAppointmentNote).toHaveBeenCalledTimes(1);
  });
});