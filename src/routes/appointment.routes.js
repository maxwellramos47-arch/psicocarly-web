const { Router } = require('express');
const { getAppointments, createAppointment, updateAppointment, deleteAppointment,getOccupiedSlots, getPatients } = require('../controllers/appointment.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');

const router = Router();

router.use(authenticateToken);

router.get('/patients', getPatients)
router.get('/occupied', getOccupiedSlots);
router.get('/', getAppointments);
router.post('/', createAppointment);
router.put('/:id', updateAppointment);
router.delete('/:id', deleteAppointment);

module.exports = router;