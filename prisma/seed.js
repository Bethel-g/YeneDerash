const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('YeneDerashDemo123!', 10);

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
    where: { email: 'osc.staff@yenederash.demo' },
    update: { name: 'Hanna Bekele (Demo OSC Staff)', institutionId: osc.id, passwordHash, role: 'STAFF', active: true },
    create: { name: 'Hanna Bekele (Demo OSC Staff)', email: 'osc.staff@yenederash.demo', institutionId: osc.id, passwordHash, role: 'STAFF', active: true },
  });

  await prisma.staffUser.upsert({
    where: { email: 'police.staff@yenederash.demo' },
    update: { name: 'Samuel Tadesse (Demo Police Staff)', institutionId: police.id, passwordHash, role: 'STAFF', active: true },
    create: { name: 'Samuel Tadesse (Demo Police Staff)', email: 'police.staff@yenederash.demo', institutionId: police.id, passwordHash, role: 'STAFF', active: true },
  });

  const proposedHospitals = [
    ['support_gandhi_demo', 'Gandhi Memorial Hospital', 'ጋንዲ መታሰቢያ ሆስፒታል'],
    ['support_menelik_demo', 'Menelik II Hospital', 'ዳግማዊ ምኒልክ ሆስፒታል'],
    ['support_tirunesh_demo', 'Tirunesh Beijing Hospital', 'ጥሩነሽ ቤጂንግ ሆስፒታል'],
    ['support_stpaul_demo', "St. Paul's Hospital", 'ቅዱስ ጳውሎስ ሆስፒታል'],
    ['support_abebech_demo', 'Abebech Gobena Hospital', 'አበበች ጎበና ሆስፒታል'],
  ];
  for (const [id, name, nameAm] of proposedHospitals) {
    await prisma.supportFacility.upsert({
      where: { id },
      update: { name, nameAm, active: true },
      create: {
        id, name, nameAm, category: 'HOSPITAL', city: 'Addis Ababa', region: 'Addis Ababa',
        address: 'Address pending verification', verificationStatus: 'PENDING_VERIFICATION',
        verificationSource: 'User-provided proposed directory entry', isDemo: true,
        active: true, services: [],
      },
    });
  }

  await prisma.supportContact.upsert({
    where: { id: 'support-ewla-7711-demo' },
    update: { name: 'Ethiopian Women Lawyers Association', number: '7711', active: true },
    create: { id: 'support-ewla-7711-demo', name: 'Ethiopian Women Lawyers Association', number: '7711', category: 'LEGAL', contactType: 'OTHER', description: 'Service type and callable status pending verification.', verificationStatus: 'PENDING_VERIFICATION', isDemo: true, active: true },
  });
  await prisma.supportContact.upsert({
    where: { id: 'support-marie-8044-demo' },
    update: { name: 'Marie Stopes Ethiopia', number: '8044', active: true },
    create: { id: 'support-marie-8044-demo', name: 'Marie Stopes Ethiopia', number: '8044', category: 'MEDICAL', contactType: 'OTHER', description: 'Service type and callable status pending verification.', verificationStatus: 'PENDING_VERIFICATION', isDemo: true, active: true },
  });
  await prisma.supportContact.upsert({
    where: { id: 'support-police-991-demo' },
    update: { name: 'Addis Ababa Police', number: '991', active: true },
    create: { id: 'support-police-991-demo', name: 'Addis Ababa Police', number: '991', category: 'EMERGENCY', contactType: 'OTHER', description: 'Emergency availability and service type pending verification.', verificationStatus: 'PENDING_VERIFICATION', isDemo: true, active: true },
  });

  console.log('Seed complete (invented demo data only).');
  console.log('Demo staff logins:');
  console.log('  osc.staff@yenederash.demo / YeneDerashDemo123!');
  console.log('  police.staff@yenederash.demo / YeneDerashDemo123!');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
