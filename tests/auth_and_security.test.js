const request = require('supertest');
const app = require('../src/app');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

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

describe('Flujo de Recuperación de Contraseña (Forgot & Reset Password)', () => {
  const recoveryEmail = 'recuperacion_test@psicocarly.cl';
  const originalPassword = 'PasswordOriginal123';
  const newPassword = 'PasswordNueva456';
  let validToken = '';

  const cleanupUser = async () => {
    const users = await prisma.user.findMany({
      where: {
        OR: [
          { email: recoveryEmail },
          { email: { endsWith: '@test.cl' } }
        ]
      },
      select: { id: true }
    });

    const ids = users.map(u => u.id);
    if (ids.length === 0) return;

    await prisma.clinicalDocument.deleteMany({ where: { userId: { in: ids } } });
    await prisma.appointment.deleteMany({ where: { userId: { in: ids } } });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
  };

  beforeAll(async () => {
    await cleanupUser();

    await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Usuario Recuperación',
        email: recoveryEmail,
        password: originalPassword
      });
  }, 20000);

  afterAll(async () => {
    try {
      await cleanupUser();
    } finally {
      await prisma.$disconnect();
    }
  }, 20000);

  it('1. Debe aceptar la solicitud de recuperación y generar token en BD', async () => {
    const res = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: recoveryEmail });

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toMatch(/recibirás un enlace/i);

    const user = await prisma.user.findUnique({
      where: { email: recoveryEmail }
    });

    expect(user.resetToken).toBeDefined();
    expect(user.resetToken).not.toBeNull();
    expect(user.resetTokenExpires).toBeDefined();
    expect(new Date(user.resetTokenExpires).getTime()).toBeGreaterThan(Date.now());

    validToken = user.resetToken;
  });

  it('2. Debe rechazar el reseteo con un token inválido o falso (400)', async () => {
    const res = await request(app)
      .post('/api/auth/reset-password')
      .send({
        token: 'token-completamente-invalido-12345',
        newPassword: newPassword
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/inválido o ha expirado/i);
  });

  it('3. Debe rechazar contraseñas débiles o menores a 8 caracteres (400)', async () => {
    const res = await request(app)
      .post('/api/auth/reset-password')
      .send({
        token: validToken,
        newPassword: '123'
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/al menos 8 caracteres/i);
  });

  it('4. Debe restablecer exitosamente la contraseña y quemar el token', async () => {
    const res = await request(app)
      .post('/api/auth/reset-password')
      .send({
        token: validToken,
        newPassword: newPassword
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toMatch(/actualizada exitosamente/i);

    const user = await prisma.user.findUnique({
      where: { email: recoveryEmail }
    });
    expect(user.resetToken).toBeNull();
    expect(user.resetTokenExpires).toBeNull();
  });

  it('5. Debe permitir iniciar sesión con la nueva clave y rechazar la anterior', async () => {
    const failedLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: recoveryEmail,
        password: originalPassword
      });
    expect(failedLogin.statusCode).toBe(401);

    const successLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: recoveryEmail,
        password: newPassword
      });
    expect(successLogin.statusCode).toBe(200);
    expect(successLogin.headers['set-cookie']).toBeDefined();
  });
});