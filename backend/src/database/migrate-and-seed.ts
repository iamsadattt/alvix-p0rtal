import 'dotenv/config';
import * as argon2 from 'argon2';
import dataSource from '../config/data-source';

const MAJORS = [
  'COMPUTER SCIENCE',
  'BUSINESS ADMINISTRATION',
  'MECHANICAL ENGINEERING',
  'ELECTRICAL ENGINEERING',
  'KOREAN LANGUAGE',
  'INTERNATIONAL BUSINESS',
];

async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) {
    console.log('Skipping migrations/seed: no DATABASE_URL configured.');
    return;
  }

  await dataSource.initialize();
  try {
    const applied = await dataSource.runMigrations({ transaction: 'all' });
    console.log(`Applied ${applied.length} pending migration(s).`);

    const password = process.env.SEED_ADMIN_PASSWORD;
    if (password && password.length >= 10) {
      const email = (process.env.SEED_ADMIN_EMAIL ?? 'admin@example.com').toLowerCase();
      await dataSource.query(
        `INSERT INTO users (name, email, password_hash, role) VALUES ($1,$2,$3,'SUPER_ADMIN') ON CONFLICT (email) DO NOTHING`,
        ['SUPER ADMIN', email, await argon2.hash(password)],
      );
      for (const name of MAJORS) {
        await dataSource.query(
          `INSERT INTO majors (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`,
          [name],
        );
      }
      await dataSource.query(
        `INSERT INTO intakes (name) VALUES ('SEPTEMBER-2026') ON CONFLICT (name) DO NOTHING`,
      );
      console.log(`Ensured seed super admin (${email}), ${MAJORS.length} majors, and SEPTEMBER-2026 intake.`);
    } else {
      console.log('Skipping seed: SEED_ADMIN_PASSWORD not set for this environment.');
    }
  } finally {
    await dataSource.destroy();
  }
}

main().catch((err) => {
  console.error('Database migration/seed failed:', err);
  process.exit(1);
});
