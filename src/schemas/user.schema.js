const { z } = require('zod');

const rutRegex = /^(\d{1,2}\.?\d{3}\.?\d{3}-[\dkK])$/;

const updateProfileSchema = z.object({
  name: z.string().trim().min(3, 'El nombre debe tener al menos 3 caracteres'),
  rut: z.string().trim().regex(rutRegex, 'Formato de RUT no válido (ej: 12.345.678-9)'),
  phone: z.string().trim().min(8, 'Ingresa un número de teléfono válido (ej: +56912345678)'),
  birthDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Fecha de nacimiento inválida'
  }),
  address: z.string().trim().min(5, 'Ingresa tu dirección o comuna')
});

module.exports = { updateProfileSchema };