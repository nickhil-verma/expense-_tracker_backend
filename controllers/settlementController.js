const Settlement = require('../models/Settlement');
const ExpenseRoom = require('../models/ExpenseRoom');
const User = require('../models/User');

const generateUPILink = (upi_id, amount, name, description = 'Settlement') => {
  const encodedName = encodeURIComponent(name);
  const encodedDescription = encodeURIComponent(description);
  return `upi://pay?pa=${upi_id}&pn=${encodedName}&am=${amount}&cu=INR&tn=${encodedDescription}`;
};

const createSettlement = async (req, res) => {
  try {
    const { room_id } = req.params;
    const { payer, receiver, amount } = req.body;

    if (!payer || !receiver || !amount) {
      return res.status(400).json({
        error: 'Payer, receiver, and amount are required',
        code: 'MISSING_FIELDS'
      });
    }

    if (amount <= 0) {
      return res.status(400).json({
        error: 'Amount must be greater than 0',
        code: 'INVALID_AMOUNT'
      });
    }

    if (payer.email === receiver.email) {
      return res.status(400).json({
        error: 'Payer and receiver cannot be the same person',
        code: 'SAME_PAYER_RECEIVER'
      });
    }

    // Verify room exists and user is a member
    const room = await ExpenseRoom.findById(room_id);
    if (!room) {
      return res.status(404).json({
        error: 'Room not found',
        code: 'ROOM_NOT_FOUND'
      });
    }

    const userMember = room.members.find(m => m.email === req.user.email && m.status === 'accepted');
    if (!userMember) {
      return res.status(403).json({
        error: 'You are not an accepted member of this room',
        code: 'NOT_ROOM_MEMBER'
      });
    }

    // Verify payer and receiver are room members
    const payerMember = room.members.find(m => m.email === payer.email?.toLowerCase() && m.status === 'accepted');
    const receiverMember = room.members.find(m => m.email === receiver.email?.toLowerCase() && m.status === 'accepted');

    if (!payerMember || !receiverMember) {
      return res.status(400).json({
        error: 'Both payer and receiver must be accepted members of this room',
        code: 'INVALID_MEMBERS'
      });
    }

    // Get receiver's UPI ID
    const receiverUser = await User.findOne({ email: receiver.email.toLowerCase() });
    if (!receiverUser || !receiverUser.upi_id) {
      return res.status(400).json({
        error: 'Receiver must have a UPI ID set in their profile',
        code: 'NO_UPI_ID'
      });
    }

    // Generate UPI deep link
    const upi_link = generateUPILink(
      receiverUser.upi_id, 
      amount, 
      receiverUser.name, 
      `Settlement - ${room.room_name}`
    );

    const settlement = new Settlement({
      room_id,
      payer: {
        email: payer.email.toLowerCase(),
        name: payer.name
      },
      receiver: {
        email: receiver.email.toLowerCase(),
        name: receiver.name,
        upi_id: receiverUser.upi_id
      },
      amount,
      upi_link
    });

    await settlement.save();

    res.status(201).json({
      message: 'Settlement recorded successfully',
      settlement: {
        id: settlement._id,
        room_id: settlement.room_id,
        payer: settlement.payer,
        receiver: settlement.receiver,
        amount: settlement.amount,
        upi_link: settlement.upi_link,
        created_at: settlement.created_at
      }
    });

  } catch (error) {
    console.error('Create settlement error:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'SERVER_ERROR'
    });
  }
};

const getSettlements = async (req, res) => {
  try {
    const { room_id } = req.params;

    // Verify user is a member of the room
    const room = await ExpenseRoom.findById(room_id);
    if (!room) {
      return res.status(404).json({
        error: 'Room not found',
        code: 'ROOM_NOT_FOUND'
      });
    }

    const userMember = room.members.find(m => m.email === req.user.email && m.status === 'accepted');
    if (!userMember) {
      return res.status(403).json({
        error: 'You are not an accepted member of this room',
        code: 'NOT_ROOM_MEMBER'
      });
    }

    const settlements = await Settlement.find({ room_id }).sort({ created_at: -1 });

    res.json({
      settlements: settlements.map(settlement => ({
        id: settlement._id,
        payer: settlement.payer,
        receiver: settlement.receiver,
        amount: settlement.amount,
        upi_link: settlement.upi_link,
        created_at: settlement.created_at
      })),
      summary: {
        total_settlements: settlements.length,
        total_amount: settlements.reduce((sum, s) => sum + s.amount, 0)
      }
    });

  } catch (error) {
    console.error('Get settlements error:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'SERVER_ERROR'
    });
  }
};

module.exports = {
  createSettlement,
  getSettlements
};