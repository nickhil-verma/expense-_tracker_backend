const mongoose = require('mongoose');

const memberSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    lowercase: true
  },
  name: {
    type: String,
    required: true
  },
  equity: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'declined'],
    default: 'pending'
  }
});

const expenseRoomSchema = new mongoose.Schema({
  room_name: {
    type: String,
    required: true,
    trim: true
  },
  created_by: {
    type: String,
    required: true,
    lowercase: true
  },
  members: [memberSchema],
  created_at: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for faster queries
expenseRoomSchema.index({ created_by: 1 });
expenseRoomSchema.index({ 'members.email': 1 });

module.exports = mongoose.model('ExpenseRoom', expenseRoomSchema);