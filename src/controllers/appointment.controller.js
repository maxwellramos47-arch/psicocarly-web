const { PrismaClient } = require('@prisma/client');
const { createAppointmentSchema, updateAppointmentSchema } = require('../schemas/appointment.schema');

const prisma = new PrismaClient();

const getAppointments = async (req, res, next) => {
  try {
    const isDoctor = req.user.role === 'ADMIN';
    const where = isDoctor ? {} : { userId: req.user.id };

    const appointments = await prisma.appointment.findMany({
      where,
      orderBy: { date: 'asc' },
      include: isDoctor ? { user: { select: { name: true, email: true } } } : false
    });

    res.status(200).json({ appointments });
  } catch (error) {
    next(error);
  }
};

const createAppointment = async (req, res, next) => {
  try {
    const data = createAppointmentSchema.parse(req.body);
    const appointmentDate = new Date(data.date);

    // Validar fin de semana (0 = Domingo, 6 = Sábado en UTC)
    const dayOfWeek = appointmentDate.getUTCDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      return res.status(400).json({
        message: 'No es posible agendar citas los fines de semana. La atención es de lunes a viernes.'
      });
    }

    const existingAppointment = await prisma.appointment.findFirst({
      where: {
        date: appointmentDate,
        status: { not: 'CANCELLED' }
      }
    });

    if (existingAppointment) {
      return res.status(409).json({
        message: 'El horario seleccionado ya no está disponible. Por favor elige otro horario.'
      });
    }

    const appointment = await prisma.appointment.create({
      data: {
        title: data.title,
        description: data.description,
        date: appointmentDate,
        status: 'PENDING',
        userId: req.user.id
      }
    });

    res.status(201).json({ message: 'Cita solicitada exitosamente', appointment });
  } catch (error) {
    next(error);
  }
};

const updateAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const data = updateAppointmentSchema.parse(req.body);

    const appointment = await prisma.appointment.findUnique({ where: { id } });
    if (!appointment) {
      return res.status(404).json({ message: 'Cita no encontrada' });
    }

    const isAdmin = req.user.role === 'ADMIN';
    const isOwner = appointment.userId === req.user.id;

    if (!isAdmin && !isOwner) {
      return res.status(403).json({ message: 'No tienes permiso para modificar esta cita' });
    }

    const updatePayload = {};
    if (data.title) updatePayload.title = data.title;
    if (data.description) updatePayload.description = data.description;

    if (data.date) {
      const newDate = new Date(data.date);
      const dayOfWeek = newDate.getUTCDay();
      if (dayOfWeek === 0 || dayOfWeek === 6) {
        return res.status(400).json({
          message: 'No se puede reprogramar a un fin de semana. Solo de lunes a viernes.'
        });
      }

      const conflict = await prisma.appointment.findFirst({
        where: {
          date: newDate,
          status: { not: 'CANCELLED' },
          id: { not: id }
        }
      });

      if (conflict) {
        return res.status(409).json({ message: 'El nuevo horario seleccionado ya está ocupado.' });
      }

      updatePayload.date = newDate;
      if (!isAdmin) updatePayload.status = 'PENDING';
    }

    if (isAdmin) {
      if (data.status) updatePayload.status = data.status;
    } else {
      if (data.status && data.status !== 'CANCELLED') {
        return res.status(403).json({ message: 'Los pacientes solo pueden cancelar citas, no confirmarlas' });
      }
      if (data.status === 'CANCELLED') {
        updatePayload.status = 'CANCELLED';
      }
    }

    const updated = await prisma.appointment.update({
      where: { id },
      data: updatePayload
    });

    const replyMsg = (!isAdmin && data.date)
      ? 'Reprogramación solicitada. La cita volvió a estado PENDING para revisión de la psicóloga.'
      : 'Cita actualizada correctamente.';

    res.status(200).json({ message: replyMsg, appointment: updated });
  } catch (error) {
    next(error);
  }
};

const deleteAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const appointment = await prisma.appointment.findUnique({ where: { id } });

    if (!appointment) {
      return res.status(404).json({ message: 'Cita no encontrada' });
    }

    const isAdmin = req.user.role === 'ADMIN';
    const isOwner = appointment.userId === req.user.id;

    if (!isAdmin && !isOwner) {
      return res.status(403).json({ message: 'No tienes permiso para eliminar esta cita' });
    }

    await prisma.appointment.delete({ where: { id } });
    res.status(200).json({ message: 'Cita eliminada correctamente de la agenda' });
  } catch (error) {
    next(error);
  }
};

const getOccupiedSlots = async (req, res, next) => {
  try {
    const { date } = req.query;

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ message: 'Parámetro date inválido. Debe ser YYYY-MM-DD' });
    }

    const checkDate = new Date(`${date}T12:00:00Z`);
    const day = checkDate.getUTCDay();
    if (day === 0 || day === 6) {
      return res.status(400).json({ message: 'Los fines de semana no están habilitados para atención clínica.' });
    }

    const appointments = await prisma.appointment.findMany({
      where: {
        status: { not: 'CANCELLED' }
      },
      select: { id: true, date: true }
    });

    const occupiedSlots = appointments
      .filter(app => {
        const appIso = new Date(app.date).toISOString();
        return appIso.startsWith(date);
      })
      .map(app => {
        const d = new Date(app.date);
        const hours = String(d.getUTCHours()).padStart(2, '0');
        const minutes = String(d.getUTCMinutes()).padStart(2, '0');
        return {
          id: app.id,
          time: `${hours}:${minutes}`
        };
      });

    res.status(200).json({ occupiedSlots });
  } catch (error) {
    next(error);
  }
};

const getPatients = async (req, res, next) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Acceso restringido a administración' });
    }

    const patients = await prisma.user.findMany({
      where: { role: 'USER' },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        _count: {
          select: { appointments: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.status(200).json({ patients });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAppointments, createAppointment, updateAppointment, deleteAppointment, getOccupiedSlots, getPatients };