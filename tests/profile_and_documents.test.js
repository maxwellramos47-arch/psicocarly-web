const request = require('supertest');
const app = require('../src/app');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

describe('Suite de Perfil, Documentos y Rendimiento - PsicoCarly', () => {
  let authCookie = '';
  const testUser = {
    name: 'Paciente Pruebas',
    email: 'paciente_pruebas_perfil@test.com',
    password: 'Password123'
  };
  const testRut = '12.345.678-9';

  const cleanup = async () => {
    try {
      const existingUser = await prisma.user.findFirst({
        where: {
          OR: [
            { email: testUser.email },
            { rut: testRut }
          ]
        }
      });

      if (existingUser) {
        await prisma.clinicalDocument.deleteMany({
          where: { userId: existingUser.id }
        });
        await prisma.user.delete({
          where: { id: existingUser.id }
        });
      }
    } catch (_) {
    }
  };

  beforeAll(async () => {
    await cleanup();

    await request(app)
      .post('/api/auth/register')
      .send(testUser);

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: testUser.email, password: testUser.password });

    const setCookieHeader = loginRes.headers['set-cookie'];
    if (setCookieHeader) {
      authCookie = setCookieHeader.map(c => c.split(';')[0]).join('; ');
    }
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  it('Debe consultar el perfil del paciente sin exponer la contraseña', async () => {
    const res = await request(app)
      .get('/api/users/profile')
      .set('Cookie', authCookie);

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('user');
    expect(res.body.user).toHaveProperty('email', testUser.email);
    expect(res.body.user).not.toHaveProperty('password');
    expect(res.body.user.profileCompleted).toBe(false);
  });

  it('Debe rechazar la firma del consentimiento si el perfil no está completado (403)', async () => {
    const docRes = await request(app)
      .get('/api/documents')
      .set('Cookie', authCookie);

    expect(docRes.statusCode).toBe(200);
    const docId = docRes.body.document.id;

    const signRes = await request(app)
      .post(`/api/documents/${docId}/sign`)
      .set('Cookie', authCookie)
      .send({ signatureData: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' });

    expect(signRes.statusCode).toBe(403);
    expect(signRes.body.message).toMatch(/completar tu Ficha de Identificación/);
  });

  it('Debe validar formato de RUT chileno en la actualización de perfil', async () => {
    const res = await request(app)
      .put('/api/users/profile')
      .set('Cookie', authCookie)
      .send({
        name: 'Paciente Pruebas',
        rut: 'rut-invalido',
        phone: '+56912345678',
        birthDate: '1995-05-15',
        address: 'Santiago Centro'
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/Formato de RUT no válido/);
  });

  it('Debe actualizar los datos de la ficha clínica exitosamente', async () => {
    const res = await request(app)
      .put('/api/users/profile')
      .set('Cookie', authCookie)
      .send({
        name: 'Paciente Pruebas',
        rut: testRut,
        phone: '+56912345678',
        birthDate: '1995-05-15',
        address: 'Providencia, Santiago'
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.user.profileCompleted).toBe(true);
    expect(res.body.user.rut).toBe(testRut);
  });

  it('Debe permitir firmar el consentimiento una vez completada la ficha clínica', async () => {
    const docRes = await request(app)
      .get('/api/documents')
      .set('Cookie', authCookie);

    const docId = docRes.body.document.id;

    const signRes = await request(app)
      .post(`/api/documents/${docId}/sign`)
      .set('Cookie', authCookie)
      .send({ signatureData: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' });

    expect(signRes.statusCode).toBe(200);
    expect(signRes.body.document.isSigned).toBe(true);
    expect(signRes.body.document).toHaveProperty('signedAt');
    expect(signRes.body.document.content).toContain(testRut);
  });

  it('Debe impedir firmar dos veces el mismo documento (409 Conflict)', async () => {
    const docRes = await request(app)
      .get('/api/documents')
      .set('Cookie', authCookie);

    const docId = docRes.body.document.id;

    const signRes = await request(app)
      .post(`/api/documents/${docId}/sign`)
      .set('Cookie', authCookie)
      .send({ signatureData: 'data:image/png;base64,otra_firma' });

    expect(signRes.statusCode).toBe(409);
    expect(signRes.body.message).toMatch(/ya se encuentra firmado/);
  });

  it('Rendimiento: Endpoint de consulta de perfil debe responder en menos de 1200 ms', async () => {
    const startTime = Date.now();

    const res = await request(app)
      .get('/api/users/profile')
      .set('Cookie', authCookie);

    const responseTime = Date.now() - startTime;

    expect(res.statusCode).toBe(200);
    expect(responseTime).toBeLessThan(1200);
  });
});