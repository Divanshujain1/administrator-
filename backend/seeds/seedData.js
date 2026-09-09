const bcrypt = require('bcryptjs');
const { sequelize, User, Store, Rating } = require('../models');

const seedDatabase = async () => {
  try {
    await sequelize.sync({ force: true });

    const adminPassword = await bcrypt.hash('Admin@1234', 10);
    const ownerPassword = await bcrypt.hash('Owner@1234', 10);
    const userPassword = await bcrypt.hash('User@1234', 10);

    const admin = await User.create({
      name: 'Roxiler Systems System Administrator',
      email: 'admin@roxiler.com',
      password: adminPassword,
      address: 'Roxiler Systems HQ, Suite 500, Enterprise Tower, Technology Way',
      role: 'ADMIN'
    });

    const owner1 = await User.create({
      name: 'David Jonathan Sterling',
      email: 'owner@techhaven.com',
      password: ownerPassword,
      address: '402 Silicon Boulevard, Tech Innovation Park, Suite 101',
      role: 'STORE_OWNER'
    });

    const owner2 = await User.create({
      name: 'Eleanor Beatrice Vance',
      email: 'owner@gourmetartisan.com',
      password: ownerPassword,
      address: '782 Culinary Avenue, Downtown Food District, Suite 4',
      role: 'STORE_OWNER'
    });

    const user1 = await User.create({
      name: 'Alexander James Thornton',
      email: 'user@community.com',
      password: userPassword,
      address: '158 Residential Meadow Lane, Suburbia Heights',
      role: 'USER'
    });

    const user2 = await User.create({
      name: 'Samantha Jane Miller-Smith',
      email: 'samantha@community.com',
      password: userPassword,
      address: '889 Evergreen Crescent, West End Garden District',
      role: 'USER'
    });

    const user3 = await User.create({
      name: 'Marcus Aurelius Pendelton',
      email: 'marcus@community.com',
      password: userPassword,
      address: '312 Oceanview Drive, Seaside Coastline Boulevard',
      role: 'USER'
    });

    const store1 = await Store.create({
      name: 'TechHaven Electronics & Computing Hub',
      email: 'support@techhaven.com',
      address: '100 Innovation Parkway, Cyber District, CA 94016',
      ownerId: owner1.id
    });

    const store2 = await Store.create({
      name: 'Gourmet Artisan Coffee & Bistro Lounge',
      email: 'contact@gourmetartisan.com',
      address: '245 Roastmaster Street, Coffee Row, NY 10012',
      ownerId: owner2.id
    });

    const store3 = await Store.create({
      name: 'Urban Modern Apparel & Lifestyle Studio',
      email: 'hello@urbanlifestyle.com',
      address: '550 Fashion Avenue, Metro Galleria Level 2, IL 60601',
      ownerId: null
    });

    await Rating.bulkCreate([
      { userId: user1.id, storeId: store1.id, rating: 5 },
      { userId: user2.id, storeId: store1.id, rating: 4 },
      { userId: user3.id, storeId: store1.id, rating: 5 },
      { userId: user1.id, storeId: store2.id, rating: 4 },
      { userId: user2.id, storeId: store2.id, rating: 5 },
      { userId: user3.id, storeId: store3.id, rating: 3 }
    ]);

    process.exit(0);
  } catch (err) {
    process.exit(1);
  }
};

if (require.main === module) {
  seedDatabase();
}

module.exports = seedDatabase;
