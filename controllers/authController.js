const bcrypt = require('bcryptjs');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const { generateToken } = require('../middleware/auth');

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const register = async (req, res) => {
  try {
    const { name, email, phone, upi_id, password } = req.body;

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({
        error: 'Name, email, and password are required',
        code: 'MISSING_FIELDS'
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({
        error: 'User already exists with this email',
        code: 'USER_EXISTS'
      });
    }

    // Hash password
    const saltRounds = 12;
    const password_hash = await bcrypt.hash(password, saltRounds);

    // Create user
    const user = new User({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone?.trim(),
      upi_id: upi_id?.trim(),
      password_hash,
      auth_provider: 'manual'
    });

    await user.save();

    // Generate token
    const token = generateToken(user);

    res.status(201).json({
      message: 'User registered successfully',
      token,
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
    console.error('Registration error:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'SERVER_ERROR'
    });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        error: 'Email and password are required',
        code: 'MISSING_FIELDS'
      });
    }

    // Find user
    const user = await User.findOne({ 
      email: email.toLowerCase(),
      auth_provider: 'manual'
    });

    if (!user) {
      return res.status(401).json({
        error: 'Invalid email or password',
        code: 'INVALID_CREDENTIALS'
      });
    }

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({
        error: 'Invalid email or password',
        code: 'INVALID_CREDENTIALS'
      });
    }

    // Generate token
    const token = generateToken(user);

    res.json({
      message: 'Login successful',
      token,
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
    console.error('Login error:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'SERVER_ERROR'
    });
  }
};

const googleLogin = async (req, res) => {
  try {
    const { id_token } = req.body;

    if (!id_token) {
      return res.status(400).json({
        error: 'Google ID token is required',
        code: 'MISSING_TOKEN'
      });
    }

    // Verify Google token
    const ticket = await client.verifyIdToken({
      idToken: id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const { name, email } = payload;

    // Check if user exists
    let user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      // Create new user
      user = new User({
        name,
        email: email.toLowerCase(),
        auth_provider: 'google'
      });
      await user.save();
    } else if (user.auth_provider !== 'google') {
      return res.status(409).json({
        error: 'Account exists with different authentication method',
        code: 'AUTH_CONFLICT'
      });
    }

    // Generate token
    const token = generateToken(user);

    res.json({
      message: 'Google login successful',
      token,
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
    console.error('Google login error:', error);
    res.status(401).json({
      error: 'Invalid Google token',
      code: 'INVALID_GOOGLE_TOKEN'
    });
  }
};

module.exports = {
  register,
  login,
  googleLogin
};