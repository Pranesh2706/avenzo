// Creates apps/api/.env from .env.example on first install, with fresh random JWT secrets.
// Runs automatically after `npm install`; never overwrites an existing .env.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const example = join(root, 'apps/api/.env.example');
const target = join(root, 'apps/api/.env');

if (existsSync(target)) {
  console.log('apps/api/.env already exists, leaving it unchanged.');
} else {
  const secret = () => randomBytes(48).toString('base64url');
  const content = readFileSync(example, 'utf8').replace(
    /^((?:ADMIN_)?JWT_(?:ACCESS|REFRESH)_SECRET)=.*$/gm,
    (_, key) => `${key}=${secret()}`,
  );
  writeFileSync(target, content);
  console.log('Created apps/api/.env with new random JWT secrets.');
  console.log(
    'Next: set SEED_OWNER_PASSWORD in apps/api/.env, then create the database (see README).',
  );
}
