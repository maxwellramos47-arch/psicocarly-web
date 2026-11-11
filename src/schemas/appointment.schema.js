const { z } = require('zod');

const createAppointmentSchema = z.object({
  title: z.string().trim().min(3, 'El motivo o título debe tener al menos 3 caracteres'),
  description: z.string().trim().optional(),
  date: z.string().datetime({ message: 'Formato de fecha inválido. Usa formato ISO (ej: 2026-11-10T15:30:00Z)' })
});

const updateAppointmentSchema = z.object({
  title: z.string().trim().min(3).optional(),
  description: z.string().trim().optional(),
  date: z.string().datetime({ message: 'Formato de fecha inválido. Usa formato ISO' }).optional(),
  status: z.enum(['PENDING', 'CONFIRMED', 'CANCELLED']).optional()
});

module.exports = { createAppointmentSchema, updateAppointmentSchema };