const {
  sendEmail,
  generateWhatsAppLink,
  buildPaymentReminderMessage
} = require('../src/services/notification.service');

describe('Suite de Servicios y Notificaciones - PsicoCarly', () => {

  describe('Servicio SMTP (Email)', () => {
    it('Debe procesar y simular el envío de correos sin fallos en entorno de pruebas', async () => {
      const emailPayload = {
        to: 'paciente_test@correo.com',
        subject: 'Confirmación de Hora - PsicoCarla',
        text: 'Tu cita ha sido confirmada con éxito.',
        html: '<strong>Tu cita ha sido confirmada con éxito.</strong>'
      };

      const result = await sendEmail(emailPayload);

      expect(result).toHaveProperty('messageId');
      expect(result.response).toMatch(/accepted|250/);
      expect(result.envelope.to).toContain('paciente_test@correo.com');
    });
  });

  describe('Generador de Enlaces de WhatsApp (wa.me)', () => {
    it('Debe generar una URL de WhatsApp válida sanitizando el número', () => {
      const rawPhone = '+56 9 1234 5678';
      const message = 'Hola Carla, quisiera consultar por mi hora.';
      const url = generateWhatsAppLink(rawPhone, message);

      expect(url).toBeDefined();
      expect(url).toContain('https://wa.me/56912345678');
      expect(url).toContain('text=Hola%20Carla%2C%20quisiera%20consultar%20por%20mi%20hora.');
    });

    it('Debe retornar null si no se proporciona un número de teléfono', () => {
      const url = generateWhatsAppLink(null, 'Mensaje');
      expect(url).toBeNull();
    });

    it('Debe construir correctamente la plantilla del recordatorio de pago a 48 horas', () => {
      const reminder = buildPaymentReminderMessage(
        'María',
        '25 de Noviembre a las 15:00 hrs',
        'https://psicocarly-web.onrender.com/pagar/abc-123'
      );

      expect(reminder).toContain('María');
      expect(reminder).toContain('48 horas antes');
      expect(reminder).toContain('https://psicocarly-web.onrender.com/pagar/abc-123');
    });
  });
});