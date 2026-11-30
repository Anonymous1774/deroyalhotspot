/**
 * One-shot: reset Super Admin password.
 * Run from: backend/
 *   npx ts-node --project tsconfig.json prisma/seed/reset-super-admin-password.ts \
 *     --email adejiqoyum2@gmail.com --password "YourSecurePassword"
 */
import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient({ log: ['warn', 'error'] });

function parseArgs() {
  const args = process.argv.slice(2);
  const get = (flag: string) => {
    const i = args.indexOf(flag);
    return i !== -1 && args[i + 1] ? args[i + 1] : undefined;
  };
  return { email: get('--email'), password: get('--password') };
}

async function main() {
  const { email: EMAIL, password: PASSWORD } = parseArgs();

  if (!EMAIL || !PASSWORD) {
    console.error('[ERROR] Required: --email <email> --password <password>');
    process.exit(1);
  }

  const user = await prisma.user.findUnique({ where: { email: EMAIL } });
  if (!user) {
    console.error(`[ERROR] No user found with email ${EMAIL}`);
    process.exit(1);
  }

  const passwordHash = await argon2.hash(PASSWORD, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 4,
  });

  await prisma.user.update({
    where: { email: EMAIL },
    data: { passwordHash, isSuperAdmin: true, isActive: true },
  });

  console.log('\n[OK] Super Admin password updated.');
  console.log(`     Email:    ${EMAIL}`);
  console.log(`     isSuperAdmin: true | isActive: true`);
  console.log('\nLogin at: http://localhost:5173  (or platform.deroyalhotspot.name.ng/login)');
  console.log('Use mode: platform (visit from platform.* subdomain)\n');
}

main()
  .catch(e => { console.error('[ERROR]', e.message); process.exit(1); })
  .finally(() => prisma.$disconnect());
