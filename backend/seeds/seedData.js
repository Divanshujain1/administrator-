const bcrypt = require('bcryptjs');
const { sequelize, User, Store, Rating } = require('../models');

const seedDatabase = async () => {
  try {
    await sequelize.sync({ force: true });

    const adminPassword = await bcrypt.hash('Admin@1234', 10);
    const ownerPassword = await bcrypt.hash('Owner@1234', 10);
    const userPassword = await bcrypt.hash('User@1234', 10);

    const admin1 = await User.create({
      name: 'Roxiler Systems System Administrator',
      email: 'admin@roxiler.com',
      password: adminPassword,
      address: 'Roxiler Systems HQ, Suite 500, Enterprise Tower, Technology Way',
      role: 'ADMIN'
    });

    const admin2 = await User.create({
      name: 'Victoria Elizabeth Sterling-Cross',
      email: 'victoria.admin@roxiler.com',
      password: adminPassword,
      address: 'Operations Center West, 750 Boulevard of the Americas, Suite 12',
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

    const owner3 = await User.create({
      name: 'Jonathan Marcus Abernathy',
      email: 'owner@greenharvest.com',
      password: ownerPassword,
      address: '1280 Agricultural Parkway, Organic Farming Sector, Suite 2B',
      role: 'STORE_OWNER'
    });

    const owner4 = await User.create({
      name: 'Charlotte Olivia Kensington',
      email: 'owner@velocityfit.com',
      password: ownerPassword,
      address: '900 Athletic Stadium Road, Sports Complex Center, Building A',
      role: 'STORE_OWNER'
    });

    const owner5 = await User.create({
      name: 'Sebastian Christopher Drake',
      email: 'owner@beaconhill.com',
      password: ownerPassword,
      address: '44 Heritage Square, Historic District Historic Row, Suite 1',
      role: 'STORE_OWNER'
    });

    const owner6 = await User.create({
      name: 'Madeline Sophia Weatherford',
      email: 'owner@serenityspa.com',
      password: ownerPassword,
      address: '610 Tranquil Waters Boulevard, Wellness Oasis Resort, Suite 3',
      role: 'STORE_OWNER'
    });

    const user1 = await User.create({
      name: 'Alexander James Thornton',
      email: 'user@community.com',
      password: userPassword,
      address: '158 Residential Meadow Lane, Suburbia Heights, CA 94025',
      role: 'USER'
    });

    const user2 = await User.create({
      name: 'Samantha Jane Miller-Smith',
      email: 'samantha@community.com',
      password: userPassword,
      address: '889 Evergreen Crescent, West End Garden District, NY 10023',
      role: 'USER'
    });

    const user3 = await User.create({
      name: 'Marcus Aurelius Pendelton',
      email: 'marcus@community.com',
      password: userPassword,
      address: '312 Oceanview Drive, Seaside Coastline Boulevard, FL 33139',
      role: 'USER'
    });

    const user4 = await User.create({
      name: 'Isabella Grace Harrington',
      email: 'isabella@community.com',
      password: userPassword,
      address: '450 North Michigan Avenue, Magnificent Mile, IL 60611',
      role: 'USER'
    });

    const user5 = await User.create({
      name: 'Dominic Anthony Cavallaro',
      email: 'dominic@community.com',
      password: userPassword,
      address: '725 Chestnut Street, Center City Historic District, PA 19106',
      role: 'USER'
    });

    const user6 = await User.create({
      name: 'Genevieve Marie Davenport',
      email: 'genevieve@community.com',
      password: userPassword,
      address: '1840 Westheimer Road, Montrose Cultural District, TX 77098',
      role: 'USER'
    });

    const user7 = await User.create({
      name: 'Theodore William Gallagher',
      email: 'theodore@community.com',
      password: userPassword,
      address: '2200 Alaskan Way, Waterfront Piers Promenade, WA 98121',
      role: 'USER'
    });

    const user8 = await User.create({
      name: 'Penelope Catherine Sinclair',
      email: 'penelope@community.com',
      password: userPassword,
      address: '1100 Peachtree Street Northeast, Midtown Corridor, GA 30309',
      role: 'USER'
    });

    const user9 = await User.create({
      name: 'Nathaniel Robert Blackwood',
      email: 'nathaniel@community.com',
      password: userPassword,
      address: '500 Boylston Street, Back Bay Neighborhood, MA 02116',
      role: 'USER'
    });

    const user10 = await User.create({
      name: 'Julianna Rose Fitzpatrick',
      email: 'julianna@community.com',
      password: userPassword,
      address: '6800 Sunset Boulevard, Hollywood Media District, CA 90028',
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

    const store4 = await Store.create({
      name: 'GreenHarvest Organic Marketplace Outlet',
      email: 'fresh@greenharvest.com',
      address: '830 Meadow Farm Lane, Organic Valley Commerce Center, OR 97201',
      ownerId: owner3.id
    });

    const store5 = await Store.create({
      name: 'Velocity Performance Fitness & Athletic Club',
      email: 'info@velocityfit.com',
      address: '150 Olympic Way, High Performance Center, TX 75201',
      ownerId: owner4.id
    });

    const store6 = await Store.create({
      name: 'Beacon Hill Heritage Bookstore & Cafe',
      email: 'books@beaconhill.com',
      address: '38 Charles Street, Historic Beacon Hill District, MA 02114',
      ownerId: owner5.id
    });

    const store7 = await Store.create({
      name: 'Nordic Minimalist Furniture & Home Decor',
      email: 'design@nordichome.com',
      address: '770 Scandinavian Avenue, Design District, CO 80202',
      ownerId: null
    });

    const store8 = await Store.create({
      name: 'Precision Automotive Care & Tuning Center',
      email: 'service@precisionauto.com',
      address: '920 Motor Speedway Expressway, Industrial Zone, MI 48226',
      ownerId: null
    });

    const store9 = await Store.create({
      name: 'Serenity Botanical Wellness & Day Spa',
      email: 'relax@serenityspa.com',
      address: '310 Lotus Blossom Way, Zen Sanctuary Gardens, AZ 85251',
      ownerId: owner6.id
    });

    const store10 = await Store.create({
      name: 'Apex Summit Mountaineering & Outdoor Gear',
      email: 'adventures@apexsummit.com',
      address: '1420 Mountain Pass Ridge, Alpine Trailhead Hub, UT 84101',
      ownerId: null
    });

    await Rating.bulkCreate([
      { userId: user1.id, storeId: store1.id, rating: 5 },
      { userId: user2.id, storeId: store1.id, rating: 5 },
      { userId: user3.id, storeId: store1.id, rating: 4 },
      { userId: user4.id, storeId: store1.id, rating: 5 },
      { userId: user5.id, storeId: store1.id, rating: 5 },
      { userId: user6.id, storeId: store1.id, rating: 4 },
      { userId: user7.id, storeId: store1.id, rating: 5 },

      { userId: user1.id, storeId: store2.id, rating: 5 },
      { userId: user2.id, storeId: store2.id, rating: 4 },
      { userId: user3.id, storeId: store2.id, rating: 4 },
      { userId: user8.id, storeId: store2.id, rating: 5 },
      { userId: user9.id, storeId: store2.id, rating: 4 },

      { userId: user3.id, storeId: store3.id, rating: 4 },
      { userId: user4.id, storeId: store3.id, rating: 3 },
      { userId: user5.id, storeId: store3.id, rating: 4 },
      { userId: user6.id, storeId: store3.id, rating: 5 },

      { userId: user1.id, storeId: store4.id, rating: 5 },
      { userId: user2.id, storeId: store4.id, rating: 5 },
      { userId: user7.id, storeId: store4.id, rating: 5 },
      { userId: user8.id, storeId: store4.id, rating: 4 },
      { userId: user10.id, storeId: store4.id, rating: 5 },

      { userId: user2.id, storeId: store5.id, rating: 4 },
      { userId: user3.id, storeId: store5.id, rating: 5 },
      { userId: user4.id, storeId: store5.id, rating: 4 },
      { userId: user9.id, storeId: store5.id, rating: 5 },

      { userId: user1.id, storeId: store6.id, rating: 5 },
      { userId: user5.id, storeId: store6.id, rating: 5 },
      { userId: user6.id, storeId: store6.id, rating: 4 },
      { userId: user7.id, storeId: store6.id, rating: 5 },

      { userId: user2.id, storeId: store7.id, rating: 4 },
      { userId: user8.id, storeId: store7.id, rating: 4 },
      { userId: user10.id, storeId: store7.id, rating: 3 },

      { userId: user3.id, storeId: store8.id, rating: 4 },
      { userId: user5.id, storeId: store8.id, rating: 3 },
      { userId: user9.id, storeId: store8.id, rating: 4 },

      { userId: user4.id, storeId: store9.id, rating: 5 },
      { userId: user6.id, storeId: store9.id, rating: 5 },
      { userId: user7.id, storeId: store9.id, rating: 5 },
      { userId: user8.id, storeId: store9.id, rating: 5 },
      { userId: user10.id, storeId: store9.id, rating: 4 },

      { userId: user1.id, storeId: store10.id, rating: 5 },
      { userId: user2.id, storeId: store10.id, rating: 4 },
      { userId: user9.id, storeId: store10.id, rating: 5 }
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
