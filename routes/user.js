const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { getUser, updateUser } = require('../controllers/userController');

// GET /api/users/:email
router.get('/:email', authenticateToken, getUser);

// PUT /api/users/:email
router.put('/:email', authenticateToken, updateUser);

module.exports = router;