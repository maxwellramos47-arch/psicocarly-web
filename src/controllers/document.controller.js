const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const DEFAULT_CONSENT_TEXT = `Yo, [PACIENTE_NOMBRE], RUT [PACIENTE_RUT], domiciliado/a en [PACIENTE_DIRECCION], declaro que he sido informado/a de manera clara y comprensible sobre las características, objetivos y condiciones del proceso psicoterapéutico llevado a cabo por la profesional Carla Olguín. Entiendo que las sesiones tienen una duración de 50 minutos y que toda la información tratada en consulta se encuentra protegida bajo estricto secreto profesional y la normativa legal vigente (Ley N° 20.584). Asimismo, me comprometo a avisar con al menos 24 horas de anticipación en caso de requerir la cancelación o reprogramación de una hora agendada.`;

const getPatientDocument = async (req, res, next) => {
  try {
    const isDoctor = req.user.role === 'ADMIN';
    const targetUserId = isDoctor && req.query.userId ? req.query.userId : req.user.id;

    const user = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: {
        id: true,
        name: true,
        email: true,
        rut: true,
        phone: true,
        address: true,
        profileCompleted: true
      }
    });

    if (!user) {
      return res.status(404).json({ message: 'Paciente no encontrado' });
    }

    let doc = await prisma.clinicalDocument.findFirst({
      where: { userId: targetUserId }
    });

    if (!doc) {
      const parsedContent = DEFAULT_CONSENT_TEXT
        .replace('[PACIENTE_NOMBRE]', user.name || 'Paciente')
        .replace('[PACIENTE_RUT]', user.rut || '(RUT no registrado)')
        .replace('[PACIENTE_DIRECCION]', user.address || '(Dirección no registrada)');

      doc = await prisma.clinicalDocument.create({
        data: {
          userId: targetUserId,
          title: 'Consentimiento Informado de Psicoterapia',
          content: parsedContent,
          isSigned: false
        }
      });
    }

    res.status(200).json({
      document: doc,
      profileCompleted: user.profileCompleted
    });
  } catch (error) {
    next(error);
  }
};

const signDocument = async (req, res, next) => {
  try {
    const { documentId } = req.params;
    const { signatureData } = req.body;

    if (!signatureData) {
      return res.status(400).json({ message: 'Se requiere el trazo de la firma digitalizada' });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id }
    });

    if (!user.profileCompleted || !user.rut || !user.phone) {
      return res.status(403).json({
        message: 'Debes completar tu Ficha de Identificación (RUT, Teléfono y Dirección) en tu perfil antes de poder firmar este documento clínico.'
      });
    }

    const doc = await prisma.clinicalDocument.findUnique({
      where: { id: documentId }
    });

    if (!doc) {
      return res.status(404).json({ message: 'Documento clínico no encontrado' });
    }

    if (doc.userId !== req.user.id) {
      return res.status(403).json({ message: 'No tienes permiso para firmar este documento' });
    }

    if (doc.isSigned) {
      return res.status(409).json({ message: 'Este documento ya se encuentra firmado' });
    }

    const signerIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';

    const updatedContent = DEFAULT_CONSENT_TEXT
      .replace('[PACIENTE_NOMBRE]', user.name)
      .replace('[PACIENTE_RUT]', user.rut)
      .replace('[PACIENTE_DIRECCION]', user.address || 'Sin especificar');

    const signedDoc = await prisma.clinicalDocument.update({
      where: { id: documentId },
      data: {
        content: updatedContent,
        isSigned: true,
        signatureData,
        signedAt: new Date(),
        signerIp: String(signerIp)
      }
    });

    res.status(200).json({
      message: 'Consentimiento informado firmado electrónicamente con éxito.',
      document: signedDoc
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getPatientDocument, signDocument };