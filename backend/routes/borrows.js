const router = require('express').Router()
const Borrow = require('../models/Borrow')
const Book   = require('../models/Book')
const Member = require('../models/Member')

// GET /api/borrows
router.get('/', async (req, res) => {
  try {
    const { status, page = 1, limit = 15 } = req.query
    const filter = {}
    if (status && status !== 'All') filter.status = status

    const total   = await Borrow.countDocuments(filter)
    const borrows = await Borrow.find(filter)
      .populate('book',   'title author coverEmoji coverColor genre')
      .populate('member', 'name email membershipId')
      .sort({ borrowedAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .lean()

    res.json({ borrows, total, page: Number(page), pages: Math.ceil(total / limit) })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// POST /api/borrows  — checkout a book
router.post('/', async (req, res) => {
  try {
    const { bookId, memberId, dueDate, notes } = req.body
    if (!bookId || !memberId) return res.status(400).json({ error: 'bookId and memberId required' })

    const [book, member] = await Promise.all([
      Book.findById(bookId),
      Member.findById(memberId)
    ])

    if (!book)   return res.status(404).json({ error: 'Book not found' })
    if (!member) return res.status(404).json({ error: 'Member not found' })
    if (book.availableCopies <= 0) return res.status(400).json({ error: 'No copies available' })
    if (member.status !== 'active') return res.status(400).json({ error: 'Member account not active' })

    // Default due date: 14 days from now
    const due = dueDate ? new Date(dueDate) : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)

    const borrow = await Borrow.create({ book: bookId, member: memberId, dueDate: due, notes })

    // Update book & member
    await Promise.all([
      Book.findByIdAndUpdate(bookId, {
        $inc: { availableCopies: -1, borrowedCount: 1 },
        $set: { status: book.availableCopies - 1 <= 0 ? 'borrowed' : 'available' }
      }),
      Member.findByIdAndUpdate(memberId, {
        $push: { booksCheckedOut: bookId },
        $inc:  { totalBorrowed: 1 }
      })
    ])

    const populated = await Borrow.findById(borrow._id)
      .populate('book',   'title author coverEmoji')
      .populate('member', 'name email membershipId')
      .lean()

    res.status(201).json(populated)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// PATCH /api/borrows/:id/return  — return a book
router.patch('/:id/return', async (req, res) => {
  try {
    const borrow = await Borrow.findById(req.params.id)
    if (!borrow) return res.status(404).json({ error: 'Borrow record not found' })
    if (borrow.status === 'returned') return res.status(400).json({ error: 'Already returned' })

    borrow.returnedAt = new Date()
    borrow.status     = 'returned'
    borrow.fine       = 0
    await borrow.save()

    // Restore book availability
    const book = await Book.findById(borrow.book)
    await Book.findByIdAndUpdate(borrow.book, {
      $inc: { availableCopies: 1 },
      $set: { status: 'available' }
    })

    // Remove from member checkedOut
    await Member.findByIdAndUpdate(borrow.member, {
      $pull: { booksCheckedOut: borrow.book }
    })

    res.json({ success: true, returnedAt: borrow.returnedAt })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// PATCH /api/borrows/:id/renew
router.patch('/:id/renew', async (req, res) => {
  try {
    const borrow = await Borrow.findById(req.params.id)
    if (!borrow) return res.status(404).json({ error: 'Not found' })
    if (borrow.renewalCount >= 2) return res.status(400).json({ error: 'Max renewals (2) reached' })
    const newDue = new Date(borrow.dueDate.getTime() + 14 * 24 * 60 * 60 * 1000)
    borrow.dueDate       = newDue
    borrow.renewalCount += 1
    borrow.status        = 'active'
    await borrow.save()
    res.json({ success: true, newDueDate: newDue, renewalCount: borrow.renewalCount })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

module.exports = router
