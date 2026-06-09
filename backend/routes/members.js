const router = require('express').Router()
const Member = require('../models/Member')
const Borrow = require('../models/Borrow')

// GET /api/members
router.get('/', async (req, res) => {
  try {
    const { q, status, type, page = 1, limit = 15 } = req.query
    const filter = {}
    if (status && status !== 'All') filter.status = status
    if (type   && type   !== 'All') filter.membershipType = type
    if (q) filter.$or = [
      { name:  { $regex: q, $options: 'i' } },
      { email: { $regex: q, $options: 'i' } },
      { membershipId: { $regex: q, $options: 'i' } }
    ]

    const total   = await Member.countDocuments(filter)
    const members = await Member.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .lean()

    res.json({ members, total, page: Number(page), pages: Math.ceil(total / limit) })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// GET /api/members/:id
router.get('/:id', async (req, res) => {
  try {
    const member = await Member.findById(req.params.id).lean()
    if (!member) return res.status(404).json({ error: 'Member not found' })
    const borrows = await Borrow.find({ member: req.params.id })
      .populate('book', 'title author coverEmoji coverColor')
      .sort({ borrowedAt: -1 })
      .limit(10)
      .lean()
    res.json({ ...member, recentBorrows: borrows })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// POST /api/members
router.post('/', async (req, res) => {
  try {
    const member = await Member.create(req.body)
    res.status(201).json(member)
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ error: 'Email already registered' })
    res.status(400).json({ error: err.message })
  }
})

// PUT /api/members/:id
router.put('/:id', async (req, res) => {
  try {
    const member = await Member.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    if (!member) return res.status(404).json({ error: 'Member not found' })
    res.json(member)
  } catch (err) { res.status(400).json({ error: err.message }) }
})

// DELETE /api/members/:id
router.delete('/:id', async (req, res) => {
  try {
    const member = await Member.findByIdAndDelete(req.params.id)
    if (!member) return res.status(404).json({ error: 'Member not found' })
    res.json({ success: true })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

module.exports = router
