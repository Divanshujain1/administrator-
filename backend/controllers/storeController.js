const { Op } = require('sequelize');
const { Store, Rating, User } = require('../models');

const getStores = async (req, res) => {
  try {
    const { search, name, address, email, sortField = 'name', sortOrder = 'ASC' } = req.query;
    const userId = req.user?.id;

    const where = {};

    if (name) {
      where.name = { [Op.like]: `%${name}%` };
    }

    if (address) {
      where.address = { [Op.like]: `%${address}%` };
    }

    if (email) {
      where.email = { [Op.like]: `%${email}%` };
    }

    if (search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
        { address: { [Op.like]: `%${search}%` } }
      ];
    }

    const stores = await Store.findAll({
      where,
      include: [
        {
          model: Rating,
          as: 'ratings',
          attributes: ['id', 'rating', 'userId', 'createdAt']
        },
        {
          model: User,
          as: 'owner',
          attributes: ['id', 'name', 'email']
        }
      ]
    });

    let formattedStores = stores.map((s) => {
      const storeJson = s.toJSON();
      const ratings = storeJson.ratings || [];
      const totalRatings = ratings.length;
      const sum = ratings.reduce((acc, curr) => acc + curr.rating, 0);
      const avgRating = totalRatings > 0 ? Number((sum / totalRatings).toFixed(1)) : 0;

      let userRating = null;
      if (userId) {
        const found = ratings.find((r) => r.userId === userId);
        if (found) {
          userRating = found.rating;
        }
      }

      return {
        id: storeJson.id,
        name: storeJson.name,
        email: storeJson.email,
        address: storeJson.address,
        ownerId: storeJson.ownerId,
        owner: storeJson.owner,
        avgRating,
        totalRatings,
        userRating,
        createdAt: storeJson.createdAt
      };
    });

    const isDesc = sortOrder.toUpperCase() === 'DESC';
    formattedStores.sort((a, b) => {
      let valA = a[sortField] ?? '';
      let valB = b[sortField] ?? '';

      if (sortField === 'avgRating' || sortField === 'totalRatings' || sortField === 'userRating') {
        valA = Number(valA) || 0;
        valB = Number(valB) || 0;
      } else {
        valA = String(valA).toLowerCase();
        valB = String(valB).toLowerCase();
      }

      if (valA < valB) return isDesc ? 1 : -1;
      if (valA > valB) return isDesc ? -1 : 1;
      return 0;
    });

    return res.json({ stores: formattedStores });
  } catch (err) {
    return res.status(500).json({ message: 'Error fetching stores', error: err.message });
  }
};

const createStore = async (req, res) => {
  try {
    const { name, email, address, ownerId } = req.body;

    const existing = await Store.findOne({ where: { email } });
    if (existing) {
      return res.status(400).json({ message: 'A store with this email address already exists' });
    }

    if (ownerId) {
      const owner = await User.findByPk(ownerId);
      if (!owner) {
        return res.status(404).json({ message: 'Designated owner does not exist' });
      }
    }

    const store = await Store.create({
      name,
      email,
      address,
      ownerId: ownerId || null
    });

    return res.status(201).json({
      message: 'Store registered successfully',
      store
    });
  } catch (err) {
    return res.status(500).json({ message: 'Error registering store', error: err.message });
  }
};

module.exports = {
  getStores,
  createStore
};
