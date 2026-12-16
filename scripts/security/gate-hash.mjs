import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const source = readFileSync(join(root, 'sondreogjohanne', 'auth.js'), 'utf8');
const salt = source.match(/const SALT = '([^']+)'/);
const password = process.env.GATE_PASSWORD || '';

if (!salt) {
  console.error('Could not read SALT from sondreogjohanne/auth.js.');
  process.exit(1);
}
if (password.length < 16) {
  console.error('Set GATE_PASSWORD to a new passphrase of at least 16 characters. Do not commit it, and do not reuse a password that was published in git history.');
  process.exit(1);
}

const hash = createHash('sha256').update(`${salt[1]}:${password}`).digest('hex');
console.log(hash);
