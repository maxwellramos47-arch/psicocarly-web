const nodemailer = require('nodemailer');

let transporter;

if (process.env.NODE_ENV === 'test' || !process.env.SMTP_USER) {
  transporter = {
    sendMail: async (mailOptions) => {
      return {
        messageId: `mock-${Date.now()}`,
        response: '250 Mock email accepted',
        envelope: { from: mailOptions.from, to: [mailOptions.to] }
      };
    }
  };
} else {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 465,
    secure: process.env.SMTP_SECURE === 'true' || true,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
}

const sendEmail = async ({ to, subject, html, text }) => {
  const mailOptions = {
    from: `"PsicoCarla" <${process.env.SMTP_USER || 'no-reply@psicocarly.cl'}>`,
    to,
    subject,
    text: text || '',
    html: html || `<p>${text}</p>`
  };

  return await transporter.sendMail(mailOptions);
};

/**
 * Generar enlace formal de WhatsApp (wa.me) con mensaje codificado
 */
const generateWhatsAppLink = (phone, message) => {
  if (!phone) return null;
  const cleanPhone = phone.replace(/[^\d]/g, '');
  const encodedText = encodeURIComponent(message);
  return `https://wa.me/${cleanPhone}?text=${encodedText}`;
};

const buildPaymentReminderMessage = (patientName, appointmentDate, paymentLink) => {
  return `Hola ${patientName}, te recordamos que tienes una sesión agendada para el día ${appointmentDate}. Para asegurar tu cupo, el pago debe completarse al menos 48 horas antes. Puedes realizarlo aquí: ${paymentLink}`;
};

module.exports = { sendEmail, generateWhatsAppLink, buildPaymentReminderMessage, transporter };