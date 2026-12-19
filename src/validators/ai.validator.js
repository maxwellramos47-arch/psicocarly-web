const { z } = require('zod');

const summarizeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, 'La descripción debe tener al menos 10 caracteres.')
    .max(1500, 'La descripción no puede superar los 1500 caracteres.'),
});

module.exports = { summarizeRequestSchema };