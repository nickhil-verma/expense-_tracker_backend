const ExpenseRoom = require('../models/ExpenseRoom');
const User = require('../models/User');

const createRoom = async (req, res) => {
  try {
    const { room_name, members } = req.body;

    if (!room_name || !members || !Array.isArray(members)) {
      return res.status(400).json({
        error: 'Room name and members array are required',
        code: 'MISSING_FIELDS'
      });
    }

    // Validate members format
    for (let member of members) {
      if (!member.email || !member.name) {
        return res.status(400).json({
          error: 'Each member must have email and name',
          code: 'INVALID_MEMBER_FORMAT'
        });
      }
    }

    // Add creator to members if not already included
    const creatorEmail = req.user.email;
    const creatorInMembers = members.some(m => m.email.toLowerCase() === creatorEmail);
    
    const processedMembers = members.map(member => ({
      email: member.email.toLowerCase(),
      name: member.name,
      equity: 0, // Will be set later
      status: member.email.toLowerCase() === creatorEmail ? 'accepted' : 'pending'
    }));

    if (!creatorInMembers) {
      processedMembers.push({
        email: creatorEmail,
        name: req.user.name,
        equity: 0,
        status: 'accepted'
      });
    }

    const room = new ExpenseRoom({
      room_name: room_name.trim(),
      created_by: creatorEmail,
      members: processedMembers
    });

    await room.save();

    res.status(201).json({
      message: 'Room created successfully',
      room: {
        id: room._id,
        room_name: room.room_name,
        created_by: room.created_by,
        members: room.members,
        created_at: room.created_at
      }
    });

  } catch (error) {
    console.error('Create room error:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'SERVER_ERROR'
    });
  }
};

const acceptInvite = async (req, res) => {
  try {
    const { room_id, email } = req.params;

    // Check if user is accepting their own invite
    if (req.user.email !== email.toLowerCase()) {
      return res.status(403).json({
        error: 'You can only accept your own invites',
        code: 'UNAUTHORIZED_ACCEPT'
      });
    }

    const room = await ExpenseRoom.findById(room_id);
    if (!room) {
      return res.status(404).json({
        error: 'Room not found',
        code: 'ROOM_NOT_FOUND'
      });
    }

    const memberIndex = room.members.findIndex(m => m.email === email.toLowerCase());
    if (memberIndex === -1) {
      return res.status(404).json({
        error: 'Member not found in this room',
        code: 'MEMBER_NOT_FOUND'
      });
    }

    room.members[memberIndex].status = 'accepted';
    await room.save();

    res.json({
      message: 'Invite accepted successfully',
      member: room.members[memberIndex]
    });

  } catch (error) {
    console.error('Accept invite error:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'SERVER_ERROR'
    });
  }
};

const updateEquity = async (req, res) => {
  try {
    const { room_id, email } = req.params;
    const { equity } = req.body;

    if (typeof equity !== 'number' || equity < 0 || equity > 100) {
      return res.status(400).json({
        error: 'Equity must be a number between 0 and 100',
        code: 'INVALID_EQUITY'
      });
    }

    const room = await ExpenseRoom.findById(room_id);
    if (!room) {
      return res.status(404).json({
        error: 'Room not found',
        code: 'ROOM_NOT_FOUND'
      });
    }

    // Check if user is room creator or updating their own equity
    const isCreator = room.created_by === req.user.email;
    const isOwnEquity = email.toLowerCase() === req.user.email;

    if (!isCreator && !isOwnEquity) {
      return res.status(403).json({
        error: 'Only room creator or member themselves can update equity',
        code: 'UNAUTHORIZED_EQUITY_UPDATE'
      });
    }

    const memberIndex = room.members.findIndex(m => m.email === email.toLowerCase());
    if (memberIndex === -1) {
      return res.status(404).json({
        error: 'Member not found in this room',
        code: 'MEMBER_NOT_FOUND'
      });
    }

    // Check total equity doesn't exceed 100%
    const currentEquity = room.members[memberIndex].equity;
    const totalEquity = room.members.reduce((sum, m) => sum + m.equity, 0) - currentEquity + equity;

    if (totalEquity > 100) {
      return res.status(400).json({
        error: `Total equity would be ${totalEquity}%. Cannot exceed 100%`,
        code: 'EQUITY_EXCEEDED'
      });
    }

    room.members[memberIndex].equity = equity;
    await room.save();

    res.json({
      message: 'Equity updated successfully',
      member: room.members[memberIndex],
      total_equity: totalEquity
    });

  } catch (error) {
    console.error('Update equity error:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'SERVER_ERROR'
    });
  }
};

const getUserRooms = async (req, res) => {
  try {
    const { email } = req.params;

    // Check if user is requesting their own rooms
    if (req.user.email !== email.toLowerCase()) {
      return res.status(403).json({
        error: 'You can only view your own rooms',
        code: 'UNAUTHORIZED_VIEW'
      });
    }

    const rooms = await ExpenseRoom.find({
      $or: [
        { created_by: email.toLowerCase() },
        { 'members.email': email.toLowerCase() }
      ]
    }).sort({ created_at: -1 });

    const roomsWithMemberStatus = rooms.map(room => {
      const userMembership = room.members.find(m => m.email === email.toLowerCase());
      return {
        id: room._id,
        room_name: room.room_name,
        created_by: room.created_by,
        is_creator: room.created_by === email.toLowerCase(),
        member_status: userMembership ? userMembership.status : 'not_member',
        equity: userMembership ? userMembership.equity : 0,
        total_members: room.members.length,
        accepted_members: room.members.filter(m => m.status === 'accepted').length,
        created_at: room.created_at
      };
    });

    res.json({
      rooms: roomsWithMemberStatus
    });

  } catch (error) {
    console.error('Get user rooms error:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'SERVER_ERROR'
    });
  }
};

module.exports = {
  createRoom,
  acceptInvite,
  updateEquity,
  getUserRooms
};