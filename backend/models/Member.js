const mongoose = require('mongoose')

const memberSchema = new mongoose.Schema(
  {
    name:         { type: String, required: true, trim: true },
    email:        { type: String, required: true, unique: true, trim: true, lowercase: true },
    phone:        { type: String, trim: true },
    membershipId: { type: String, unique: true },
    membershipType: {
      type: String,
      enum: ['basic', 'premium', 'student', 'senior'],
      default: 'basic'
    },
    status: {
      type: String,
      enum: ['active', 'suspended', 'expired'],
      default: 'active'
    },
    address:      { type: String, trim: true },
    booksCheckedOut: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Book' }],
    totalBorrowed:{ type: Number, default: 0 },
    joinedAt:     { type: Date, default: Date.now },
    expiresAt:    { type: Date }
  },
  { timestamps: true }
)

// Auto-generate membership ID before save
memberSchema.pre('save', function (next) {
  if (!this.membershipId) {
    this.membershipId = 'LIB-' + Date.now().toString(36).toUpperCase()
  }
  if (!this.expiresAt) {
    const exp = new Date()
    exp.setFullYear(exp.getFullYear() + 1)
    this.expiresAt = exp
  }
  next()
})

module.exports = mongoose.model('Member', memberSchema)
