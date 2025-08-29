const User = require('../models/User');

const getUser = async (req, res) => {
  try {
    const { email } = req.params;

    if (!email) {
      return res.status(400).json({
        error: 'Email parameter is required',
        code: 'MISSING_EMAIL'
      });
    }

    const user = await User.findOne({ 
      email: email.toLowerCase() 
    }).select('-password_hash');

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    res.json({
      user: {
        name: user.name,
        email: user.email,
        phone: user.phone,
        upi_id: user.upi_id,
        auth_provider: user.auth_provider,
        created_at: user.created_at
      }
    });

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'SERVER_ERROR'
    });
  }
};

const updateUser = async (req, res) => {
  try {
    const { email } = req.params;
    const { name, phone, upi_id } = req.body;

    if (!email) {
      return res.status(400).json({
        error: 'Email parameter is required',
        code: 'MISSING_EMAIL'
      });
    }

    // Check if user is updating their own profile
    if (req.user.email !== email.toLowerCase()) {
      return res.status(403).json({
        error: 'You can only update your own profile',
        code: 'UNAUTHORIZED_UPDATE'
      });
    }

    const updateData = {};
    if (name !== undefined) updateData.name = name.trim();
    if (phone !== undefined) updateData.phone = phone?.trim();
    if (upi_id !== undefined) updateData.upi_id = upi_id?.trim();

    const user = await User.findOneAndUpdate(
      { email: email.toLowerCase() },
      updateData,
      { new: true, runValidators: true }
    ).select('-password_hash');

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    res.json({
      message: 'User updated successfully',
      user: {
        name: user.name,
        email: user.email,
        phone: user.phone,
        upi_id: user.upi_id,
        auth_provider: user.auth_provider,
        created_at: user.created_at
      }
    });

  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'SERVER_ERROR'
    });
  }
};

module.exports = {
  getUser,
  updateUser
};