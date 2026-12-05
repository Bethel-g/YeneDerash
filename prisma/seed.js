const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('SafeHerDemo123!', 10);

  const osc = await prisma.institution.upsert({
    where: { id: 'inst_osc_adama_demo' },
    update: { name: 'Adama One-Stop Center (Demo)', type: 'ONE_STOP_CENTER', verified: true, active: true },
    create: { id: 'inst_osc_adama_demo', name: 'Adama One-Stop Center (Demo)', type: 'ONE_STOP_CENTER', verified: true, active: true },
  });

  const police = await prisma.institution.upsert({
    where: { id: 'inst_police_adama_demo' },
    update: { name: 'Adama Police Station (Demo)', type: 'POLICE', verified: true, active: true },
    create: { id: 'inst_police_adama_demo', name: 'Adama Police Station (Demo)', type: 'POLICE', verified: true, active: true },
  });

  await prisma.staffUser.upsert({
    where: { email: 'osc.staff@safeher.demo' },
    update: { name: 'Hanna Bekele (Demo OSC Staff)', institutionId: osc.id, passwordHash, role: 'STAFF', active: true },
    create: { name: 'Hanna Bekele (Demo OSC Staff)', email: 'osc.staff@safeher.demo', institutionId: osc.id, passwordHash, role: 'STAFF', active: true },
  });

  await prisma.staffUser.upsert({
    where: { email: 'police.staff@safeher.demo' },
    update: { name: 'Samuel Tadesse (Demo Police Staff)', institutionId: police.id, passwordHash, role: 'STAFF', active: true },
    create: { name: 'Samuel Tadesse (Demo Police Staff)', email: 'police.staff@safeher.demo', institutionId: police.id, passwordHash, role: 'STAFF', active: true },
  });

  console.log('Seed complete (invented demo data only).');
  console.log('Demo staff logins:');
  console.log('  osc.staff@safeher.demo / SafeHerDemo123!');
  console.log('  police.staff@safeher.demo / SafeHerDemo123!');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
