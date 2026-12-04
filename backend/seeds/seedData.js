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
      address: 'Roxiler Systems HQ, Suite 500, Enterprise Tower, Technology Way, CA 94025',
      role: 'ADMIN'
    });

    const admin2 = await User.create({
      name: 'Victoria Elizabeth Sterling-Cross',
      email: 'victoria.admin@roxiler.com',
      password: adminPassword,
      address: 'Operations Center West, 750 Boulevard of the Americas, Suite 12, NY 10018',
      role: 'ADMIN'
    });

    const admin3 = await User.create({
      name: 'Harrison Nathaniel Montgomery',
      email: 'harrison.admin@roxiler.com',
      password: adminPassword,
      address: 'Security & Compliance Center, 420 North Michigan Avenue, Suite 800, IL 60611',
      role: 'ADMIN'
    });

    const owner1 = await User.create({
      name: 'David Jonathan Sterling',
      email: 'owner@techhaven.com',
      password: ownerPassword,
      address: '402 Silicon Boulevard, Tech Innovation Park, Suite 101, San Jose, CA 95134',
      role: 'STORE_OWNER'
    });

    const owner2 = await User.create({
      name: 'Eleanor Beatrice Vance',
      email: 'owner@gourmetartisan.com',
      password: ownerPassword,
      address: '782 Culinary Avenue, Downtown Food District, Suite 4, New York, NY 10012',
      role: 'STORE_OWNER'
    });

    const owner3 = await User.create({
      name: 'Jonathan Marcus Abernathy',
      email: 'owner@greenharvest.com',
      password: ownerPassword,
      address: '1280 Agricultural Parkway, Organic Farming Sector, Suite 2B, Portland, OR 97201',
      role: 'STORE_OWNER'
    });

    const owner4 = await User.create({
      name: 'Charlotte Olivia Kensington',
      email: 'owner@velocityfit.com',
      password: ownerPassword,
      address: '900 Athletic Stadium Road, Sports Complex Center, Building A, Dallas, TX 75201',
      role: 'STORE_OWNER'
    });

    const owner5 = await User.create({
      name: 'Sebastian Christopher Drake',
      email: 'owner@beaconhill.com',
      password: ownerPassword,
      address: '44 Heritage Square, Historic Beacon Hill Row, Suite 1, Boston, MA 02114',
      role: 'STORE_OWNER'
    });

    const owner6 = await User.create({
      name: 'Madeline Sophia Weatherford',
      email: 'owner@serenityspa.com',
      password: ownerPassword,
      address: '610 Tranquil Waters Boulevard, Zen Sanctuary Gardens, Suite 3, Scottsdale, AZ 85251',
      role: 'STORE_OWNER'
    });

    const owner7 = await User.create({
      name: 'Vincent Roderick Sterling',
      email: 'owner@artisancraft.com',
      password: ownerPassword,
      address: '325 Leatherworks Boulevard, Heritage District Workshop, Chicago, IL 60607',
      role: 'STORE_OWNER'
    });

    const owner8 = await User.create({
      name: 'Genevieve Rosalie Sinclair',
      email: 'owner@luminaryjewels.com',
      password: ownerPassword,
      address: '580 Fifth Avenue, Luxury Jewelry Concourse, New York, NY 10036',
      role: 'STORE_OWNER'
    });

    const user1 = await User.create({
      name: 'Alexander James Thornton',
      email: 'user@community.com',
      password: userPassword,
      address: '158 Residential Meadow Lane, Suburbia Heights, Palo Alto, CA 94301',
      role: 'USER'
    });

    const user2 = await User.create({
      name: 'Samantha Jane Miller-Smith',
      email: 'samantha@community.com',
      password: userPassword,
      address: '889 Evergreen Crescent, West End Garden District, New York, NY 10023',
      role: 'USER'
    });

    const user3 = await User.create({
      name: 'Marcus Aurelius Pendelton',
      email: 'marcus@community.com',
      password: userPassword,
      address: '312 Oceanview Drive, Seaside Coastline Boulevard, Miami Beach, FL 33139',
      role: 'USER'
    });

    const user4 = await User.create({
      name: 'Isabella Grace Harrington',
      email: 'isabella@community.com',
      password: userPassword,
      address: '450 North Michigan Avenue, Magnificent Mile, Chicago, IL 60611',
      role: 'USER'
    });

    const user5 = await User.create({
      name: 'Dominic Anthony Cavallaro',
      email: 'dominic@community.com',
      password: userPassword,
      address: '725 Chestnut Street, Center City Historic District, Philadelphia, PA 19106',
      role: 'USER'
    });

    const user6 = await User.create({
      name: 'Genevieve Marie Davenport',
      email: 'genevieve@community.com',
      password: userPassword,
      address: '1840 Westheimer Road, Montrose Cultural District, Houston, TX 77098',
      role: 'USER'
    });

    const user7 = await User.create({
      name: 'Theodore William Gallagher',
      email: 'theodore@community.com',
      password: userPassword,
      address: '2200 Alaskan Way, Waterfront Piers Promenade, Seattle, WA 98121',
      role: 'USER'
    });

    const user8 = await User.create({
      name: 'Penelope Catherine Sinclair',
      email: 'penelope@community.com',
      password: userPassword,
      address: '1100 Peachtree Street Northeast, Midtown Corridor, Atlanta, GA 30309',
      role: 'USER'
    });

    const user9 = await User.create({
      name: 'Nathaniel Robert Blackwood',
      email: 'nathaniel@community.com',
      password: userPassword,
      address: '500 Boylston Street, Back Bay Neighborhood, Boston, MA 02116',
      role: 'USER'
    });

    const user10 = await User.create({
      name: 'Julianna Rose Fitzpatrick',
      email: 'julianna@community.com',
      password: userPassword,
      address: '6800 Sunset Boulevard, Hollywood Media District, Los Angeles, CA 90028',
      role: 'USER'
    });

    const user11 = await User.create({
      name: 'Christopher Daniel Bennett',
      email: 'christopher@community.com',
      password: userPassword,
      address: '350 South Grand Avenue, Financial Core, Los Angeles, CA 90071',
      role: 'USER'
    });

    const user12 = await User.create({
      name: 'Jessica Lauren Montgomery',
      email: 'jessica@community.com',
      password: userPassword,
      address: '1000 Main Street, Downtown Commercial District, Houston, TX 77002',
      role: 'USER'
    });

    const user13 = await User.create({
      name: 'Benjamin Thomas Gallagher',
      email: 'benjamin@community.com',
      password: userPassword,
      address: '401 South Boston Avenue, Deco District, Tulsa, OK 74103',
      role: 'USER'
    });

    const user14 = await User.create({
      name: 'Hannah Christine Lawrence',
      email: 'hannah@community.com',
      password: userPassword,
      address: '200 South Biscayne Boulevard, Downtown Center, Miami, FL 33131',
      role: 'USER'
    });

    const user15 = await User.create({
      name: 'Daniel Edward Washington',
      email: 'daniel@community.com',
      password: userPassword,
      address: '1201 3rd Avenue, Central Business District, Seattle, WA 98101',
      role: 'USER'
    });

    const user16 = await User.create({
      name: 'Rebecca Danielle Crawford',
      email: 'rebecca@community.com',
      password: userPassword,
      address: '600 Congress Avenue, Innovation Technology Center, Austin, TX 78701',
      role: 'USER'
    });

    const store1 = await Store.create({
      name: 'TechHaven Electronics & Computing Hub',
      email: 'support@techhaven.com',
      address: '100 Innovation Parkway, Cyber District, San Jose, CA 94016',
      ownerId: owner1.id
    });

    const store2 = await Store.create({
      name: 'Gourmet Artisan Coffee & Bistro Lounge',
      email: 'contact@gourmetartisan.com',
      address: '245 Roastmaster Street, Coffee Row, New York, NY 10012',
      ownerId: owner2.id
    });

    const store3 = await Store.create({
      name: 'Urban Modern Apparel & Lifestyle Studio',
      email: 'hello@urbanlifestyle.com',
      address: '550 Fashion Avenue, Metro Galleria Level 2, Chicago, IL 60601',
      ownerId: null
    });

    const store4 = await Store.create({
      name: 'GreenHarvest Organic Marketplace Outlet',
      email: 'fresh@greenharvest.com',
      address: '830 Meadow Farm Lane, Organic Valley Center, Portland, OR 97201',
      ownerId: owner3.id
    });

    const store5 = await Store.create({
      name: 'Velocity Performance Fitness & Athletic Club',
      email: 'info@velocityfit.com',
      address: '150 Olympic Way, High Performance Center, Dallas, TX 75201',
      ownerId: owner4.id
    });

    const store6 = await Store.create({
      name: 'Beacon Hill Heritage Bookstore & Cafe',
      email: 'books@beaconhill.com',
      address: '38 Charles Street, Historic Beacon Hill District, Boston, MA 02114',
      ownerId: owner5.id
    });

    const store7 = await Store.create({
      name: 'Nordic Minimalist Furniture & Home Decor',
      email: 'design@nordichome.com',
      address: '770 Scandinavian Avenue, Design District, Denver, CO 80202',
      ownerId: null
    });

    const store8 = await Store.create({
      name: 'Precision Automotive Care & Tuning Center',
      email: 'service@precisionauto.com',
      address: '920 Motor Speedway Expressway, Industrial Zone, Detroit, MI 48226',
      ownerId: null
    });

    const store9 = await Store.create({
      name: 'Serenity Botanical Wellness & Day Spa',
      email: 'relax@serenityspa.com',
      address: '310 Lotus Blossom Way, Zen Sanctuary Gardens, Scottsdale, AZ 85251',
      ownerId: owner6.id
    });

    const store10 = await Store.create({
      name: 'Apex Summit Mountaineering & Outdoor Gear',
      email: 'adventures@apexsummit.com',
      address: '1420 Mountain Pass Ridge, Alpine Trailhead Hub, Salt Lake City, UT 84101',
      ownerId: null
    });

    const store11 = await Store.create({
      name: 'Artisan Heritage Leather & Bespoke Goods',
      email: 'bespoke@artisancraft.com',
      address: '325 Leatherworks Boulevard, Heritage District Workshop, Chicago, IL 60607',
      ownerId: owner7.id
    });

    const store12 = await Store.create({
      name: 'Luminary Fine Jewelry & Diamond Atelier',
      email: 'concierge@luminaryjewels.com',
      address: '580 Fifth Avenue, Luxury Jewelry Concourse, New York, NY 10036',
      ownerId: owner8.id
    });

    await Rating.bulkCreate([
      { userId: user1.id, storeId: store1.id, rating: 5 },
      { userId: user2.id, storeId: store1.id, rating: 5 },
      { userId: user3.id, storeId: store1.id, rating: 4 },
      { userId: user4.id, storeId: store1.id, rating: 5 },
      { userId: user5.id, storeId: store1.id, rating: 5 },
      { userId: user6.id, storeId: store1.id, rating: 4 },
      { userId: user7.id, storeId: store1.id, rating: 5 },
      { userId: user11.id, storeId: store1.id, rating: 5 },

      { userId: user1.id, storeId: store2.id, rating: 5 },
      { userId: user2.id, storeId: store2.id, rating: 4 },
      { userId: user3.id, storeId: store2.id, rating: 4 },
      { userId: user8.id, storeId: store2.id, rating: 5 },
      { userId: user9.id, storeId: store2.id, rating: 4 },
      { userId: user12.id, storeId: store2.id, rating: 5 },

      { userId: user3.id, storeId: store3.id, rating: 4 },
      { userId: user4.id, storeId: store3.id, rating: 3 },
      { userId: user5.id, storeId: store3.id, rating: 4 },
      { userId: user6.id, storeId: store3.id, rating: 5 },
      { userId: user13.id, storeId: store3.id, rating: 4 },

      { userId: user1.id, storeId: store4.id, rating: 5 },
      { userId: user2.id, storeId: store4.id, rating: 5 },
      { userId: user7.id, storeId: store4.id, rating: 5 },
      { userId: user8.id, storeId: store4.id, rating: 4 },
      { userId: user10.id, storeId: store4.id, rating: 5 },
      { userId: user14.id, storeId: store4.id, rating: 5 },

      { userId: user2.id, storeId: store5.id, rating: 4 },
      { userId: user3.id, storeId: store5.id, rating: 5 },
      { userId: user4.id, storeId: store5.id, rating: 4 },
      { userId: user9.id, storeId: store5.id, rating: 5 },
      { userId: user15.id, storeId: store5.id, rating: 4 },

      { userId: user1.id, storeId: store6.id, rating: 5 },
      { userId: user5.id, storeId: store6.id, rating: 5 },
      { userId: user6.id, storeId: store6.id, rating: 4 },
      { userId: user7.id, storeId: store6.id, rating: 5 },
      { userId: user16.id, storeId: store6.id, rating: 5 },

      { userId: user2.id, storeId: store7.id, rating: 4 },
      { userId: user8.id, storeId: store7.id, rating: 4 },
      { userId: user10.id, storeId: store7.id, rating: 3 },
      { userId: user11.id, storeId: store7.id, rating: 4 },

      { userId: user3.id, storeId: store8.id, rating: 4 },
      { userId: user5.id, storeId: store8.id, rating: 3 },
      { userId: user9.id, storeId: store8.id, rating: 4 },
      { userId: user12.id, storeId: store8.id, rating: 4 },

      { userId: user4.id, storeId: store9.id, rating: 5 },
      { userId: user6.id, storeId: store9.id, rating: 5 },
      { userId: user7.id, storeId: store9.id, rating: 5 },
      { userId: user8.id, storeId: store9.id, rating: 5 },
      { userId: user10.id, storeId: store9.id, rating: 4 },
      { userId: user13.id, storeId: store9.id, rating: 5 },

      { userId: user1.id, storeId: store10.id, rating: 5 },
      { userId: user2.id, storeId: store10.id, rating: 4 },
      { userId: user9.id, storeId: store10.id, rating: 5 },
      { userId: user14.id, storeId: store10.id, rating: 4 },

      { userId: user3.id, storeId: store11.id, rating: 5 },
      { userId: user7.id, storeId: store11.id, rating: 5 },
      { userId: user11.id, storeId: store11.id, rating: 4 },
      { userId: user15.id, storeId: store11.id, rating: 5 },

      { userId: user2.id, storeId: store12.id, rating: 5 },
      { userId: user6.id, storeId: store12.id, rating: 5 },
      { userId: user12.id, storeId: store12.id, rating: 5 },
      { userId: user16.id, storeId: store12.id, rating: 4 }
    ]);

    return true;
  } catch (err) {
    throw err;
  }
};

if (require.main === module) {
  seedDatabase()
    .then(() => console.log('Database seeded successfully.'))
    .catch((err) => {
      console.error('Database seeding failed:', err.message);
      process.exitCode = 1;
    })
    .finally(() => sequelize.close());
}

module.exports = seedDatabase;
