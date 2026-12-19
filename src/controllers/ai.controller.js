const { summarizeAppointmentNote } = require('../services/aiSummaryService');
const { summarizeRequestSchema } = require('../validators/ai.validator');

async function summarizeNoteController(req, res, next) {
  try {
    const { description } = summarizeRequestSchema.parse(req.body);
    const summary = await summarizeAppointmentNote(description);

    return res.status(200).json({
      ok: true,
      data: summary,
    });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({
        ok: false,
        error: 'Datos inválidos o respuesta de IA fuera de formato.',
        details: error.errors,
      });
    }

    console.error('[AI Summary Error]:', error.message);
    return res.status(502).json({
      ok: false,
      error: 'No fue posible generar el resumen en este momento.',
    });
  }
}

module.exports = { summarizeNoteController };