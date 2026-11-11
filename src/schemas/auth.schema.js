const { z } = require('zod');

const registerSchema = z.object({
  name: z
    .string({ required_error: 'El nombre es obligatorio' })
    .trim()
    .min(3, { message: 'El nombre debe tener al menos 3 caracteres' }),
  email: z
    .string({ required_error: 'El correo electrónico es obligatorio' })
    .trim()
    .email({ message: 'Ingresa un formato de correo electrónico válido' }),
  password: z
    .string({ required_error: 'La contraseña es obligatoria' })
    .min(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
    .regex(/[A-Z]/, { message: 'La contraseña debe incluir al menos una letra mayúscula' })
    .regex(/[0-9]/, { message: 'La contraseña debe incluir al menos un número' })
});

const loginSchema = z.object({
  email: z
    .string({ required_error: 'El correo electrónico es obligatorio' })
    .trim()
    .email({ message: 'Ingresa un formato de correo electrónico válido' }),
  password: z
    .string({ required_error: 'La contraseña es obligatoria' })
    .min(1, { message: 'Por favor ingresa tu contraseña' })
});

module.exports = { registerSchema, loginSchema };