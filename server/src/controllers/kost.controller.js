const Joi        = require('joi');
const Room       = require('../models/room.model');
const Resident   = require('../models/resident.model');
const Invoice    = require('../models/kostInvoice.model');

const roomSchema = Joi.object({
  number:        Joi.string().max(20).required(),
  type:          Joi.string().max(50).default('Standar'),
  floor:         Joi.number().integer().min(1).optional().allow(null),
  price_monthly: Joi.number().min(0).required(),
  facilities:    Joi.string().max(500).optional().allow('', null),
  status:        Joi.string().valid('available','occupied','maintenance').default('available'),
  notes:         Joi.string().max(500).optional().allow('', null),
});

const residentSchema = Joi.object({
  room_id:       Joi.string().uuid().optional().allow(null),
  name:          Joi.string().min(2).max(255).required(),
  phone:         Joi.string().max(20).optional().allow('', null),
  id_card:       Joi.string().max(50).optional().allow('', null),
  check_in:      Joi.string().isoDate().required(),
  check_out:     Joi.string().isoDate().optional().allow('', null),
  monthly_price: Joi.number().min(0).required(),
  due_day:       Joi.number().integer().min(1).max(28).default(1),
  deposit:       Joi.number().min(0).default(0),
  notes:         Joi.string().max(500).optional().allow('', null),
});

// ── Rooms ─────────────────────────────────────────────────────────────────
async function listRooms(req, res) {
  try {
    const { status } = req.query;
    const rows = await Room.list(req.tenantId, { status });
    res.json({ success: true, data: rows });
  } catch (e) { res.status(500).json({ success: false, error: { message: e.message } }); }
}

async function getRoom(req, res) {
  try {
    const room = await Room.findById(req.tenantId, req.params.id);
    if (!room) return res.status(404).json({ success: false, error: { message: 'Kamar tidak ditemukan' } });
    res.json({ success: true, data: room });
  } catch (e) { res.status(500).json({ success: false, error: { message: e.message } }); }
}

async function createRoom(req, res) {
  const { error, value } = roomSchema.validate(req.body);
  if (error) return res.status(422).json({ success: false, error: { message: error.details[0].message } });
  try {
    const room = await Room.create(req.tenantId, value);
    res.status(201).json({ success: true, data: room });
  } catch (e) {
    const msg = e.code === '23505' ? 'Nomor kamar sudah digunakan' : e.message;
    res.status(400).json({ success: false, error: { message: msg } });
  }
}

async function updateRoom(req, res) {
  const { error, value } = roomSchema.validate(req.body, { allowUnknown: true });
  if (error) return res.status(422).json({ success: false, error: { message: error.details[0].message } });
  try {
    const room = await Room.update(req.tenantId, req.params.id, value);
    if (!room) return res.status(404).json({ success: false, error: { message: 'Kamar tidak ditemukan' } });
    res.json({ success: true, data: room });
  } catch (e) {
    const msg = e.code === '23505' ? 'Nomor kamar sudah digunakan' : e.message;
    res.status(400).json({ success: false, error: { message: msg } });
  }
}

async function deleteRoom(req, res) {
  try {
    await Room.remove(req.tenantId, req.params.id);
    res.json({ success: true });
  } catch (e) {
    const msg = e.code === '23503' ? 'Kamar masih memiliki penghuni, tidak bisa dihapus' : e.message;
    res.status(400).json({ success: false, error: { message: msg } });
  }
}

async function roomStats(req, res) {
  try {
    const stats = await Room.stats(req.tenantId);
    res.json({ success: true, data: stats });
  } catch (e) { res.status(500).json({ success: false, error: { message: e.message } }); }
}

// ── Residents ──────────────────────────────────────────────────────────────
async function listResidents(req, res) {
  try {
    const active = req.query.active === 'true' ? true : req.query.active === 'false' ? false : undefined;
    const rows = await Resident.list(req.tenantId, { active });
    res.json({ success: true, data: rows });
  } catch (e) { res.status(500).json({ success: false, error: { message: e.message } }); }
}

async function getResident(req, res) {
  try {
    const resident = await Resident.findById(req.tenantId, req.params.id);
    if (!resident) return res.status(404).json({ success: false, error: { message: 'Penghuni tidak ditemukan' } });
    res.json({ success: true, data: resident });
  } catch (e) { res.status(500).json({ success: false, error: { message: e.message } }); }
}

async function createResident(req, res) {
  const { error, value } = residentSchema.validate(req.body);
  if (error) return res.status(422).json({ success: false, error: { message: error.details[0].message } });
  try {
    const resident = await Resident.create(req.tenantId, value);
    // Auto set room status → occupied
    if (value.room_id) await Room.update(req.tenantId, value.room_id, { status: 'occupied' });
    res.status(201).json({ success: true, data: resident });
  } catch (e) { res.status(500).json({ success: false, error: { message: e.message } }); }
}

async function updateResident(req, res) {
  const { error, value } = residentSchema.validate(req.body, { allowUnknown: true });
  if (error) return res.status(422).json({ success: false, error: { message: error.details[0].message } });
  try {
    const resident = await Resident.update(req.tenantId, req.params.id, value);
    if (!resident) return res.status(404).json({ success: false, error: { message: 'Penghuni tidak ditemukan' } });
    res.json({ success: true, data: resident });
  } catch (e) { res.status(500).json({ success: false, error: { message: e.message } }); }
}

async function checkoutResident(req, res) {
  try {
    const resident = await Resident.findById(req.tenantId, req.params.id);
    if (!resident) return res.status(404).json({ success: false, error: { message: 'Penghuni tidak ditemukan' } });

    const updated = await Resident.update(req.tenantId, req.params.id, {
      is_active: false,
      check_out: req.body.check_out || new Date().toISOString().slice(0,10),
    });
    // Free up the room
    if (resident.room_id) await Room.update(req.tenantId, resident.room_id, { status: 'available' });
    res.json({ success: true, data: updated });
  } catch (e) { res.status(500).json({ success: false, error: { message: e.message } }); }
}

// ── Invoices ───────────────────────────────────────────────────────────────
async function listInvoices(req, res) {
  try {
    const { resident_id, status, month, year, limit } = req.query;
    // Mark overdue first
    await Invoice.markOverdue(req.tenantId);
    const rows = await Invoice.list(req.tenantId, { residentId: resident_id, status, month, year, limit });
    res.json({ success: true, data: rows });
  } catch (e) { res.status(500).json({ success: false, error: { message: e.message } }); }
}

async function getInvoice(req, res) {
  try {
    const inv = await Invoice.findById(req.tenantId, req.params.id);
    if (!inv) return res.status(404).json({ success: false, error: { message: 'Tagihan tidak ditemukan' } });
    res.json({ success: true, data: inv });
  } catch (e) { res.status(500).json({ success: false, error: { message: e.message } }); }
}

async function generateInvoice(req, res) {
  const schema = Joi.object({
    resident_id:   Joi.string().uuid().required(),
    period_month:  Joi.number().integer().min(1).max(12).required(),
    period_year:   Joi.number().integer().min(2020).required(),
    extra_charges: Joi.number().min(0).default(0),
    extra_notes:   Joi.string().max(255).optional().allow('', null),
    discount:      Joi.number().min(0).default(0),
    notes:         Joi.string().max(500).optional().allow('', null),
  });
  const { error, value } = schema.validate(req.body);
  if (error) return res.status(422).json({ success: false, error: { message: error.details[0].message } });

  try {
    const resident = await Resident.findById(req.tenantId, value.resident_id);
    if (!resident) return res.status(404).json({ success: false, error: { message: 'Penghuni tidak ditemukan' } });
    if (!resident.room_id) return res.status(400).json({ success: false, error: { message: 'Penghuni belum punya kamar' } });

    const amount      = parseFloat(resident.monthly_price);
    const extra       = parseFloat(value.extra_charges) || 0;
    const discount    = parseFloat(value.discount) || 0;
    const total       = amount + extra - discount;

    const dueDate = new Date(value.period_year, value.period_month - 1, resident.due_day);
    const invNumber = await Invoice.nextInvoiceNumber(req.tenantId);

    const inv = await Invoice.create(req.tenantId, {
      resident_id:   resident.id,
      room_id:       resident.room_id,
      invoice_number: invNumber,
      period_month:  value.period_month,
      period_year:   value.period_year,
      amount,
      extra_charges: extra,
      extra_notes:   value.extra_notes,
      discount,
      total_amount:  total,
      due_date:      dueDate.toISOString().slice(0,10),
      notes:         value.notes,
    });
    res.status(201).json({ success: true, data: inv });
  } catch (e) {
    const msg = e.code === '23505' ? 'Tagihan periode ini sudah ada' : e.message;
    res.status(400).json({ success: false, error: { message: msg } });
  }
}

async function payInvoice(req, res) {
  const schema = Joi.object({
    payment_method: Joi.string().valid('cash','transfer','qris').default('cash'),
    notes:          Joi.string().max(255).optional().allow('', null),
  });
  const { error, value } = schema.validate(req.body);
  if (error) return res.status(422).json({ success: false, error: { message: error.details[0].message } });

  try {
    const inv = await Invoice.markPaid(req.tenantId, req.params.id, {
      paid_by:        req.user.id,
      payment_method: value.payment_method,
      notes:          value.notes,
    });
    if (!inv) return res.status(400).json({ success: false, error: { message: 'Tagihan sudah lunas atau tidak ditemukan' } });
    res.json({ success: true, data: inv });
  } catch (e) { res.status(500).json({ success: false, error: { message: e.message } }); }
}

async function unpaidByResident(req, res) {
  try {
    await Invoice.markOverdue(req.tenantId);
    const rows = await Invoice.findUnpaidByResident(req.tenantId, req.params.residentId);
    res.json({ success: true, data: rows });
  } catch (e) { res.status(500).json({ success: false, error: { message: e.message } }); }
}

async function invoiceStats(req, res) {
  try {
    const [roomStats, invStats] = await Promise.all([
      Room.stats(req.tenantId),
      Invoice.summaryStats(req.tenantId),
    ]);
    res.json({ success: true, data: { rooms: roomStats, invoices: invStats } });
  } catch (e) { res.status(500).json({ success: false, error: { message: e.message } }); }
}

module.exports = {
  listRooms, getRoom, createRoom, updateRoom, deleteRoom, roomStats,
  listResidents, getResident, createResident, updateResident, checkoutResident,
  listInvoices, getInvoice, generateInvoice, payInvoice, unpaidByResident, invoiceStats,
};
