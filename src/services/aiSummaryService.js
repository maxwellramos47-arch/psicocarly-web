const { GoogleGenAI } = require('@google/genai');
const { z } = require('zod');

const AiSummarySchema = z.object({
  resumen_claro: z.string().min(5).max(400),
  tema_principal: z.string().min(3).max(80),
  urgencia_sugerida: z.enum(['baja', 'media', 'alta']),
  preguntas_sugeridas: z.array(z.string().min(5)).min(1).max(3),
});

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function summarizeAppointmentNote(description) {
  const cleanText = (description || '').trim();

  if (!cleanText || cleanText.length < 10) {
    return null;
  }

  const systemInstruction = `
Eres un asistente administrativo de apoyo para una psicóloga clínica.
Tu única tarea es resumir en español neutro y palabras claras lo que escribió un paciente al agendar su cita.
REGLAS ESTRICTAS:
- NO emitas diagnósticos médicos ni psicológicos.
- NO inventes información que no esté en el texto.
- Responde ÚNICAMENTE con un objeto JSON válido con esta estructura:
{
  "resumen_claro": "string (1 a 2 oraciones claras y objetivas)",
  "tema_principal": "string (ej: estrés laboral, duelo, ansiedad, orientación familiar)",
  "urgencia_sugerida": "baja" | "media" | "alta",
  "preguntas_sugeridas": ["pregunta 1", "pregunta 2"]
}
`.trim();

  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    contents: `${systemInstruction}\n\nTexto del paciente:\n"""${cleanText}"""`,
    config: {
      responseMimeType: 'application/json',
      temperature: 0.2,
    },
  });

  const rawText = response.text ? response.text.trim() : '';
  const parsed = JSON.parse(rawText);

  return AiSummarySchema.parse(parsed);
}

module.exports = { summarizeAppointmentNote };