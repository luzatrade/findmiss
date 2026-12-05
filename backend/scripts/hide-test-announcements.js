/**
 * Imposta status "suspended" sugli annunci di test noti (titolo/nome d'arte).
 * Eseguire su Railway: node scripts/hide-test-announcements.js
 */
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const TEST_TITLE_PATTERNS = [
  /^ti$/i,
  /^asdf$/i,
  /^prove$/i,
  /^sadfghjk$/i,
  /^ciwqao$/i,
  /^non so cosa$/i,
  /^sexmoto$/i,
  /^lara flow test$/i,
];

const TEST_SUBSTRINGS = ['lara flow test', 'sexmoto', 'ciwqao', 'asdf'];

async function main() {
  const announcements = await prisma.announcement.findMany({
    select: { id: true, title: true, stage_name: true, status: true },
  });

  const toSuspend = announcements.filter((a) => {
    const label = `${a.title || ''} ${a.stage_name || ''}`.trim();
    const norm = label.toLowerCase();
    if (TEST_TITLE_PATTERNS.some((re) => re.test((a.title || '').trim()) || re.test((a.stage_name || '').trim()))) {
      return true;
    }
    return TEST_SUBSTRINGS.some((s) => norm.includes(s));
  });

  if (toSuspend.length === 0) {
    console.log('Nessun annuncio di test trovato.');
    return;
  }

  const ids = toSuspend.map((a) => a.id);
  const result = await prisma.announcement.updateMany({
    where: { id: { in: ids } },
    data: { status: 'suspended' },
  });

  console.log(`Sospesi ${result.count} annunci di test:`);
  for (const a of toSuspend) {
    console.log(`  - ${a.id} | ${a.title || a.stage_name} (era ${a.status})`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());