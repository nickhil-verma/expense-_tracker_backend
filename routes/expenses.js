const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { deleteExpense } = require('../controllers/expenseController');

// DELETE /api/expenses/:expense_id
router.delete('/:expense_id', authenticateToken, deleteExpense);

module.exports = router;