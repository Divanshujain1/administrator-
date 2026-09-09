const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User, Store } = require('../models');
const logAudit = require('../utils/auditLogger');

const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET || 'roxillar_super_secret_jwt_key_2026_production',
    { expiresIn: '7d' }
  );
};

const signup = async (req, res) => {
  try {
    const { name, email, password, address } = req.body;

    const existing = await User.findOne({ where: { email } });
    if (existing) {
      return res.status(400).json({ message: 'A user with this email address already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      address,
      role: 'USER'
    });

    await logAudit({
      action: 'USER_REGISTERED',
      details: `New normal user registered: ${email} (${name})`,
      user: { id: user.id, email: user.email, role: user.role },
      req
    });

    const token = generateToken(user);
    const userJson = user.toJSON();
    delete userJson.password;

    return res.status(201).json({
      message: 'Registration successful',
      token,
      user: userJson
    });
  } catch (err) {
    return res.status(500).json({ message: 'Error during registration', error: err.message });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({
      where: { email },
      include: [{ model: Store, as: 'store' }]
    });

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    await logAudit({
      action: 'USER_LOGIN',
      details: `User logged in: ${user.email} [Role: ${user.role}]`,
      user,
      req
    });

    const token = generateToken(user);
    const userJson = user.toJSON();
    delete userJson.password;

    return res.json({
      message: 'Login successful',
      token,
      user: userJson
    });
  } catch (err) {
    return res.status(500).json({ message: 'Error during login', error: err.message });
  }
};

const getMe = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] },
      include: [{ model: Store, as: 'store' }]
    });
    return res.json({ user });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch user profile', error: err.message });
  }
};

const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await user.save();

    await logAudit({
      action: 'PASSWORD_CHANGED',
      details: `User changed password: ${user.email}`,
      user: req.user,
      req
    });

    return res.json({ message: 'Password updated successfully' });
  } catch (err) {
    return res.status(500).json({ message: 'Error changing password', error: err.message });
  }
};

const googleAuth = async (req, res) => {
  try {
    const { email, name, googleUid } = req.body;

    if (!email || !googleUid) {
      return res.status(400).json({ message: 'Email and Google UID are required' });
    }

    let user = await User.findOne({
      where: { email },
      include: [{ model: Store, as: 'store' }]
    });

    let isNewUser = false;

    if (!user) {
      isNewUser = true;
      const randomPassword = await bcrypt.hash(googleUid + Date.now().toString(), 10);
      user = await User.create({
        name: name || email.split('@')[0].padEnd(20, ' ').substring(0, 60),
        email,
        password: randomPassword,
        address: 'Registered via Google Sign-In',
        role: 'USER'
      });
      user = await User.findOne({
        where: { id: user.id },
        include: [{ model: Store, as: 'store' }]
      });
    }

    await logAudit({
      action: isNewUser ? 'GOOGLE_SIGNUP' : 'GOOGLE_LOGIN',
      details: `Google Auth success for ${email}`,
      user,
      req
    });

    const token = generateToken(user);
    const userJson = user.toJSON();
    delete userJson.password;

    return res.json({
      message: isNewUser ? 'Google registration successful' : 'Google login successful',
      token,
      user: userJson
    });
  } catch (err) {
    return res.status(500).json({ message: 'Google authentication failed', error: err.message });
  }
};

module.exports = {
  signup,
  login,
  getMe,
  changePassword,
  googleAuth
};
