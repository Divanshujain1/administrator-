const path = require('path');
const fs = require('fs');
const { Sequelize } = require('sequelize');
require('dotenv').config();

let sequelize;

// Honor an explicit SQLite selection (used by the Render blueprint) even if
// the service still has a stale DATABASE_URL from an older Postgres database.
const useExplicitSqlite = process.env.DB_DIALECT === 'sqlite';

if (process.env.DATABASE_URL && !useExplicitSqlite) {
  // Cloud PostgreSQL (Render PostgreSQL, Neon.tech, Supabase, Railway)
  const isPostgres = process.env.DATABASE_URL.startsWith('postgres');
  const isInternalRender = process.env.DATABASE_URL.includes('dpg-') && !process.env.DATABASE_URL.includes('.render.com');

  sequelize = new Sequelize(process.env.DATABASE_URL, {
    dialect: isPostgres ? 'postgres' : 'sqlite',
    dialectOptions: (isPostgres && !isInternalRender) ? {
      ssl: {
        require: true,
        rejectUnauthorized: false
      }
    } : {},
    logging: false
  });
} else {
  const dialect = process.env.DB_DIALECT || 'sqlite';

  if (dialect === 'postgres') {
    sequelize = new Sequelize(
      process.env.DB_NAME || 'roxillar',
      process.env.DB_USER || 'postgres',
      process.env.DB_PASSWORD || 'postgres',
      {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 5432,
        dialect: 'postgres',
        dialectOptions: process.env.DB_SSL === 'true' ? {
          ssl: {
            require: true,
            rejectUnauthorized: false
          }
        } : {},
        logging: false
      }
    );
  } else if (dialect === 'mysql') {
    sequelize = new Sequelize(
      process.env.DB_NAME || 'roxillar',
      process.env.DB_USER || 'root',
      process.env.DB_PASSWORD || '',
      {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 3306,
        dialect: 'mysql',
        logging: false
      }
    );
  } else {
    // Local SQLite fallback
    const storagePath = process.env.DB_STORAGE 
      ? path.resolve(__dirname, '..', process.env.DB_STORAGE)
      : path.resolve(__dirname, '..', 'data', 'roxillar.sqlite');

    // Render and other clean deployments do not preserve empty directories
    // from Git, so ensure SQLite's parent directory exists before connecting.
    fs.mkdirSync(path.dirname(storagePath), { recursive: true });

    sequelize = new Sequelize({
      dialect: 'sqlite',
      storage: storagePath,
      logging: false
    });
  }
}

module.exports = sequelize;
