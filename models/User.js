const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  phone: {
    type: String,
    trim: true
  },
  upi_id: {
    type: String,
    trim: true
  },
  password_hash: {
    type: String,
    required: function() {
      return this.auth_provider === 'manual';
    }
  },
  auth_provider: {
    type: String,
    enum: ['manual', 'google'],
    default: 'manual'
  },
  created_at: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for faster queries
userSchema.index({ email: 1 });

module.exports = mongoose.model('User', userSchema);