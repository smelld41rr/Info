// Reads a password from stdin and prints a scrypt hash for USERS_JSON.
import { randomBytes, scryptSync } from 'node:crypto';
import { createInterface } from 'node:readline';

const rl = createInterface({ input: process.stdin });
process.stderr.write('Password, then Enter: ');
rl.once('line', (password) => {
  rl.close();
  if (password.length < 12) {
    console.error('Use at least 12 characters.');
    process.exit(1);
  }
  const salt = randomBytes(16);
  console.log(`scrypt$${salt.toString('hex')}$${scryptSync(password, salt, 64).toString('hex')}`);
});
