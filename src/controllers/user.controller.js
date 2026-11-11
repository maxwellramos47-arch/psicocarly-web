const { PrismaClient } = require('@prisma/client');
const { updateProfileSchema } = require('../schemas/user.schema');

const prisma = new PrismaClient();

const getProfile = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        rut: true,
        phone: true,
        birthDate: true,
        address: true,
        role: true,
        profileCompleted: true,
        createdAt: true
      }
    });

    if (!user) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const data = updateProfileSchema.parse(req.body);

    if (data.rut) {
      const existingRut = await prisma.user.findFirst({
        where: {
          rut: data.rut,
          id: { not: req.user.id }
        }
      });
      if (existingRut) {
        return res.status(409).json({ message: 'Este RUT ya se encuentra registrado en el sistema' });
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        name: data.name,
        rut: data.rut,
        phone: data.phone,
        birthDate: new Date(data.birthDate),
        address: data.address,
        profileCompleted: true
      },
      select: {
        id: true,
        name: true,
        email: true,
        rut: true,
        phone: true,
        birthDate: true,
        address: true,
        role: true,
        profileCompleted: true
      }
    });

    res.status(200).json({
      message: 'Ficha de datos actualizada exitosamente',
      user: updatedUser
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getProfile, updateProfile };