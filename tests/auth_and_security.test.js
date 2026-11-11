const request = require('supertest');
const app = require('../src/app');

describe('Suite de Seguridad y Autenticación - PsicoCarly', () => {

  it('Debe rechazar registros con contraseñas de menos de 8 caracteres (400)', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Paciente Test',
        email: 'paciente@test.com',
        password: '123'
      });

    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('message');
    expect(res.body.message).toMatch(/8 caracteres/);
  });

  it('Debe rechazar registros con correos de formato inválido (400)', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Paciente Test',
        email: 'correo-invalido',
        password: 'Password123'
      });

    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('message');
    expect(res.body.message).toMatch(/correo electrónico válido/);
  });

  it('Debe bloquear peticiones a rutas protegidas sin sesión o sin token (401)', async () => {
    const res = await request(app).get('/api/appointments');
    expect(res.statusCode).toBe(401);
  });

  it('Debe incluir cabeceras de seguridad HTTP inyectadas por Helmet', async () => {
    const res = await request(app).get('/');
    expect(res.headers).toHaveProperty('x-content-type-options', 'nosniff');
    expect(res.headers).toHaveProperty('x-frame-options');
  });
});