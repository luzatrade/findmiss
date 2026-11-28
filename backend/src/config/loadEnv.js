const path = require('path');
const dotenv = require('dotenv');

const backendRoot = path.join(__dirname, '..', '..');

/** .env poi .env.local (override) — stesso schema di Next.js. */
function loadEnvFiles() {
  dotenv.config({ path: path.join(backendRoot, '.env') });
  dotenv.config({
    path: path.join(backendRoot, '.env.local'),
    override: true,
  });
}

module.exports = { loadEnvFiles };