const { Router } = require('express');
const nodemailer = require('nodemailer');
const { z } = require('zod');
const { authenticateToken } = require('../middlewares/auth.middleware');

const router = Router();

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Nombre requerido'),
  email: z.string().trim().email('Correo inválido'),
  message: z.string().trim().min(5, 'El mensaje debe tener al menos 5 caracteres')
});

router.post('/', authenticateToken, async (req, res, next) => {
  try {
    const { name, email, message } = contactSchema.parse(req.body);

    let transporter;

    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass
        }
      });
    } else {
      transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: false,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });
    }

    const info = await transporter.sendMail({
      from: `"${name}" <${email}>`,
      to: process.env.EMAIL_RECEIVER || 'contacto@psicocarla.cl',
      subject: `Nueva consulta de paciente: ${name}`,
      text: message,
      html: `
        <div style="font-family: sans-serif; padding: 15px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="color: #2a6f97;">Consulta PsicoCarla</h2>
          <p><strong>Paciente:</strong> ${name}</p>
          <p><strong>Correo:</strong> ${email}</p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 15px 0;">
          <p><strong>Mensaje:</strong></p>
          <p style="white-space: pre-line; background: #f8fafc; padding: 10px; border-radius: 4px;">${message}</p>
        </div>
      `
    });

    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      console.log(`\n📧 [Correo Simulado Enviado] Revisa el resultado aquí:\n👉 ${previewUrl}\n`);
    }

    res.status(200).json({
      message: 'Mensaje enviado correctamente a la psicóloga.',
      previewUrl
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;