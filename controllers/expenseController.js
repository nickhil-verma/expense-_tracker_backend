const Expense = require('../models/Expense');
const ExpenseRoom = require('../models/ExpenseRoom');

const addExpense = async (req, res) => {
  try {
    const { room_id } = req.params;
    const { description, amount, paid_by } = req.body;

    if (!description || !amount || !paid_by) {
      return res.status(400).json({
        error: 'Description, amount, and paid_by are required',
        code: 'MISSING_FIELDS'
      });
    }

    if (amount <= 0) {
      return res.status(400).json({
        error: 'Amount must be greater than 0',
        code: 'INVALID_AMOUNT'
      });
    }

    // Get room and verify user is a member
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

    // Verify paid_by is a member
    const paidByMember = room.members.find(m => m.email === paid_by.email?.toLowerCase() && m.status === 'accepted');
    if (!paidByMember) {
      return res.status(400).json({
        error: 'Paid by user is not an accepted member of this room',
        code: 'INVALID_PAID_BY'
      });
    }

    // Calculate splits based on equity
    const acceptedMembers = room.members.filter(m => m.status === 'accepted');
    const totalEquity = acceptedMembers.reduce((sum, m) => sum + m.equity, 0);

    if (totalEquity === 0) {
      return res.status(400).json({
        error: 'No equity distribution set for room members',
        code: 'NO_EQUITY_SET'
      });
    }

    const splits = acceptedMembers.map(member => {
      const splitAmount = (member.equity / totalEquity) * amount;
      return {
        email: member.email,
        name: member.name,
        equity: member.equity,
        amount: Math.round(splitAmount * 100) / 100 // Round to 2 decimal places
      };
    });

    // Adjust for rounding errors
    const totalSplitAmount = splits.reduce((sum, s) => sum + s.amount, 0);
    const difference = amount - totalSplitAmount;
    if (Math.abs(difference) > 0.01) {
      splits[0].amount += difference; // Add difference to first member
    }

    const expense = new Expense({
      room_id,
      description: description.trim(),
      amount,
      paid_by: {
        email: paid_by.email.toLowerCase(),
        name: paid_by.name
      },
      splits
    });

    await expense.save();

    res.status(201).json({
      message: 'Expense added successfully',
      expense: {
        id: expense._id,
        room_id: expense.room_id,
        description: expense.description,
        amount: expense.amount,
        paid_by: expense.paid_by,
        splits: expense.splits,
        created_at: expense.created_at
      }
    });

  } catch (error) {
    console.error('Add expense error:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'SERVER_ERROR'
    });
  }
};

const getExpenses = async (req, res) => {
  try {
    const { room_id } = req.params;
    const { filter } = req.query;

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

    // Calculate date filter
    let dateFilter = {};
    if (filter) {
      const now = new Date();
      switch (filter) {
        case 'day':
          dateFilter.created_at = {
            $gte: new Date(now.getFullYear(), now.getMonth(), now.getDate())
          };
          break;
        case 'week':
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          dateFilter.created_at = { $gte: weekAgo };
          break;
        case 'month':
          dateFilter.created_at = {
            $gte: new Date(now.getFullYear(), now.getMonth(), 1)
          };
          break;
      }
    }

    // Get expenses
    const expenses = await Expense.find({
      room_id,
      ...dateFilter
    }).sort({ created_at: -1 });

    // Calculate balances
    const balances = {};
    const acceptedMembers = room.members.filter(m => m.status === 'accepted');
    
    // Initialize balances
    acceptedMembers.forEach(member => {
      balances[member.email] = {
        name: member.name,
        email: member.email,
        total_paid: 0,
        total_owed: 0,
        net_balance: 0
      };
    });

    // Calculate from expenses
    expenses.forEach(expense => {
      // Add to paid amount
      if (balances[expense.paid_by.email]) {
        balances[expense.paid_by.email].total_paid += expense.amount;
      }

      // Add to owed amounts
      expense.splits.forEach(split => {
        if (balances[split.email]) {
          balances[split.email].total_owed += split.amount;
        }
      });
    });

    // Calculate net balances
    Object.values(balances).forEach(balance => {
      balance.net_balance = balance.total_paid - balance.total_owed;
    });

    res.json({
      expenses: expenses.map(expense => ({
        id: expense._id,
        description: expense.description,
        amount: expense.amount,
        paid_by: expense.paid_by,
        splits: expense.splits,
        created_at: expense.created_at
      })),
      balances: Object.values(balances),
      summary: {
        total_expenses: expenses.length,
        total_amount: expenses.reduce((sum, e) => sum + e.amount, 0),
        filter_applied: filter || 'all'
      }
    });

  } catch (error) {
    console.error('Get expenses error:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'SERVER_ERROR'
    });
  }
};

const deleteExpense = async (req, res) => {
  try {
    const { expense_id } = req.params;

    const expense = await Expense.findById(expense_id);
    if (!expense) {
      return res.status(404).json({
        error: 'Expense not found',
        code: 'EXPENSE_NOT_FOUND'
      });
    }

    // Verify user is a member of the room and can delete (creator or paid_by)
    const room = await ExpenseRoom.findById(expense.room_id);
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

    // Only room creator or person who paid can delete
    const canDelete = room.created_by === req.user.email || expense.paid_by.email === req.user.email;
    if (!canDelete) {
      return res.status(403).json({
        error: 'Only room creator or payer can delete this expense',
        code: 'UNAUTHORIZED_DELETE'
      });
    }

    await Expense.findByIdAndDelete(expense_id);

    res.json({
      message: 'Expense deleted successfully'
    });

  } catch (error) {
    console.error('Delete expense error:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'SERVER_ERROR'
    });
  }
};


module.exports = {
  addExpense,
  getExpenses,
  deleteExpense,
  
}; 