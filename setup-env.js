// Creates backend/.env with a random secret and admin password (never overwrites).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const target = path.join(__dirname, 'backend', '.env');
if (fs.existsSync(target)) {
  console.log('backend/.env already exists, left unchanged');
} else {
  const password = crypto.randomBytes(9).toString('base64url');
  const text = fs.readFileSync(`${target}.example`, 'utf8')
    .replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${crypto.randomBytes(48).toString('hex')}`)
    .replace(/^ADMIN_PASSWORD=.*$/m, `ADMIN_PASSWORD=${password}`);
  fs.writeFileSync(target, text);
  console.log('\nCreated backend/.env');
  console.log('Admin email:    admin@queuebook.local');
  console.log(`Admin password: ${password}   (also saved in backend/.env)\n`);
}
