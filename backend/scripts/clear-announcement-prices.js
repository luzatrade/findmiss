/**
 * Azzera le tariffe inserzionista nel DB (una tantum).
 * Uso: dalla cartella backend, `node scripts/clear-announcement-prices.js`
 */
const { PrismaClient } = require('@prisma/client')
const { loadEnvFiles } = require('../src/config/loadEnv')
const { resolveDatabaseUrl } = require('../src/config/resolveDatabaseUrl')

loadEnvFiles()
resolveDatabaseUrl()

async function main() {
  const prisma = new PrismaClient()
  try {
    const result = await prisma.announcement.updateMany({
      data: {
        price_30min: null,
        price_1hour: null,
        price_2hour: null,
        price_night: null,
        price_videochat: null,
      },
    })
    console.log(`Tariffe azzerate su ${result.count} annunci.`)
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})