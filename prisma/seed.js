const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function upsertDemoStaff({ email, legacyEmail, name, institutionId, passwordHash, role = 'STAFF' }) {
  const [existing, legacy] = await Promise.all([
    prisma.staffUser.findUnique({ where: { email } }),
    prisma.staffUser.findUnique({ where: { email: legacyEmail } }),
  ]);
  const data = { name, institutionId, passwordHash, role, active: true };

  if (legacy && !existing) {
    await prisma.staffUser.update({
      where: { id: legacy.id },
      data: { ...data, email },
    });
    return;
  }

  await prisma.staffUser.upsert({
    where: { email },
    update: data,
    create: { ...data, email },
  });
  if (legacy && existing && legacy.id !== existing.id) {
    await prisma.staffUser.update({
      where: { id: legacy.id },
      data: { active: false },
    });
  }
}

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

  await upsertDemoStaff({
    email: 'osc.staff@safeher.demo',
    legacyEmail: 'osc.staff@yenederash.demo',
    name: 'Hanna Bekele (Demo OSC Staff)',
    institutionId: osc.id,
    passwordHash,
  });
  await upsertDemoStaff({
    email: 'police.staff@safeher.demo',
    legacyEmail: 'police.staff@yenederash.demo',
    name: 'Samuel Tadesse (Demo Police Staff)',
    institutionId: police.id,
    passwordHash,
  });

  await upsertDemoStaff({
    email: 'admin@safeher.demo',
    legacyEmail: 'admin@yenederash.demo',
    name: 'Selamawit Girma (Demo Admin)',
    institutionId: osc.id,
    passwordHash,
    role: 'ADMIN',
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

  await prisma.educationalResource.upsert({
    where: { id: 'edu-ethiopia-rights-overview' },
    update: { status: 'PUBLISHED' },
    create: {
      id: 'edu-ethiopia-rights-overview',
      category: 'ETHIOPIA_RESOURCES',
      resourceType: 'ARTICLE',
      status: 'PUBLISHED',
      titleEn: 'Accessing Support Services in Ethiopia: What to Expect',
      titleAm: 'በኢትዮጵያ የድጋፍ አገልግሎቶችን ማግኘት፡ ምን መጠበቅ እንዳለብዎ',
      summaryEn: 'An overview of how One-Stop Centers, hospitals, police stations, and legal aid services work together to support survivors.',
      summaryAm: 'የአንድ ማዕከል አገልግሎቶች፣ ሆስፒታሎች፣ ፖሊስ ጣቢያዎች እና የህግ ድጋፍ አገልግሎቶች ለተጎጂዎች ድጋፍ ለመስጠት እንዴት አብረው እንደሚሰሩ አጠቃላይ መግለጫ።',
      contentEn: 'In Ethiopia, survivors can seek medical care, psychological support, and legal guidance without being required to bring evidence first. One-Stop Centers and hospitals prioritize health and safety. Always verify local service hours and procedures against current Ethiopian laws and official regional directories.',
      contentAm: 'በኢትዮጵያ ተጎጂዎች መጀመሪያ ማስረጃ እንዲያቀርቡ ሳይገደዱ የህክምና እንክብካቤ፣ የስነ-ልቦና ድጋፍ እና የህግ ምክር ማግኘት ይችላሉ። የአንድ ማዕከል አገልግሎቶች እና ሆስፒታሎች ለጤና እና ለደህንነት ቅድሚያ ይሰጣሉ። ሁልጊዜ የአካባቢውን የአገልግሎት ሰዓት እና አሰራር ከወቅታዊ የኢትዮጵያ ህጎች እና ይፋዊ መመሪያዎች ጋር ያረጋግጡ።',
      isMedicalOrLegalDisclaimer: true,
      publishedAt: new Date(),
    },
  });

  console.log('Seed complete (invented demo data only).');
  console.log('Demo staff logins:');
  console.log('  osc.staff@safeher.demo / SafeHerDemo123!');
  console.log('  police.staff@safeher.demo / SafeHerDemo123!');
  console.log('  admin@safeher.demo / SafeHerDemo123! (ADMIN)');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
