const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
// routes/rooms.js
const { createRoom, acceptInvite, updateEquity, getUserRooms } = require('../controllers/roomController');
const { addExpense, getExpenses } = require('../controllers/expenseController');
const { createSettlement, getSettlements } = require('../controllers/settlementController');

// POST /api/rooms
router.post('/', authenticateToken, createRoom);

// PUT /api/rooms/:room_id/members/:email/accept
router.put('/:room_id/members/:email/accept', authenticateToken, acceptInvite);

// PUT /api/rooms/:room_id/members/:email/equity
router.put('/:room_id/members/:email/equity', authenticateToken, updateEquity);

// GET /api/rooms/:email
router.get('/:email', authenticateToken, getUserRooms);

// POST /api/rooms/:room_id/expenses
router.post('/:room_id/expenses', authenticateToken, addExpense);

// GET /api/rooms/:room_id/expenses
router.get('/:room_id/expenses', authenticateToken, getExpenses);

// POST /api/rooms/:room_id/settlements
router.post('/:room_id/settlements', authenticateToken, createSettlement);

// GET /api/rooms/:room_id/settlements
router.get('/:room_id/settlements', authenticateToken, getSettlements);

module.exports = router;