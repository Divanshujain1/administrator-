const { Op } = require('sequelize');
const bcrypt = require('bcryptjs');
const { User, Store, Rating } = require('../models');

const getUsers = async (req, res) => {
  try {
    const { name, email, address, role, search, sortField = 'name', sortOrder = 'ASC' } = req.query;

    const where = {};

    if (role && role !== 'ALL') {
      where.role = role;
    }

    if (name) {
      where.name = { [Op.like]: `%${name}%` };
    }

    if (email) {
      where.email = { [Op.like]: `%${email}%` };
    }

    if (address) {
      where.address = { [Op.like]: `%${address}%` };
    }

    if (search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
        { address: { [Op.like]: `%${search}%` } }
      ];
    }

    const validSortFields = ['name', 'email', 'address', 'role', 'createdAt'];
    const orderColumn = validSortFields.includes(sortField) ? sortField : 'name';
    const orderDirection = sortOrder.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    const users = await User.findAll({
      where,
      attributes: { exclude: ['password'] },
      include: [
        {
          model: Store,
          as: 'store',
          include: [
            {
              model: Rating,
              as: 'ratings',
              attributes: ['rating']
            }
          ]
        }
      ],
      order: [[orderColumn, orderDirection]]
    });

    const formattedUsers = users.map((u) => {
      const userJson = u.toJSON();
      if (userJson.store) {
        const ratings = userJson.store.ratings || [];
        const total = ratings.length;
        const sum = ratings.reduce((acc, curr) => acc + curr.rating, 0);
        userJson.store.avgRating = total > 0 ? Number((sum / total).toFixed(1)) : 0;
        userJson.store.totalRatings = total;
        delete userJson.store.ratings;
      }
      return userJson;
    });

    return res.json({ users: formattedUsers });
  } catch (err) {
    return res.status(500).json({ message: 'Error fetching users', error: err.message });
  }
};

const getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findByPk(id, {
      attributes: { exclude: ['password'] },
      include: [
        {
          model: Store,
          as: 'store',
          include: [
            {
              model: Rating,
              as: 'ratings',
              attributes: ['rating']
            }
          ]
        }
      ]
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const userJson = user.toJSON();
    if (userJson.store) {
      const ratings = userJson.store.ratings || [];
      const total = ratings.length;
      const sum = ratings.reduce((acc, curr) => acc + curr.rating, 0);
      userJson.store.avgRating = total > 0 ? Number((sum / total).toFixed(1)) : 0;
      userJson.store.totalRatings = total;
      delete userJson.store.ratings;
    }

    return res.json({ user: userJson });
  } catch (err) {
    return res.status(500).json({ message: 'Error fetching user details', error: err.message });
  }
};

const createUser = async (req, res) => {
  try {
    const { name, email, password, address, role } = req.body;

    const existing = await User.findOne({ where: { email } });
    if (existing) {
      return res.status(400).json({ message: 'A user with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      address,
      role: role || 'USER'
    });

    const userJson = user.toJSON();
    delete userJson.password;

    return res.status(201).json({
      message: 'User created successfully',
      user: userJson
    });
  } catch (err) {
    return res.status(500).json({ message: 'Error creating user', error: err.message });
  }
};

module.exports = {
  getUsers,
  getUserById,
  createUser
};
