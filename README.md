# የኔ ደራሽ (Prototype)

A working prototype for the የኔ ደራሽ GBV reporting and referral demo path:

**report → receive → acknowledge → track**

> **Prototype only.** Uses invented data. Does not contact real services, responders, or institutions.

## Stack

- Next.js 14 (App Router, TypeScript)
- Tailwind CSS
- PostgreSQL
- Prisma
- Node.js (Next.js route handlers)

## What the demo covers

- Survivor home page with language switch (English, አማርኛ, Afaan Oromo, ትግርኛ)
- Quick exit button
- Emergency Help short form (urgent, optional GPS/text location)
- 3-step anonymous report flow (What happened → Where → Review & send)
- Random reference + private verification code (shown once)
- Tracking by reference + private code (reference alone does not open the report)
- Staff sign-in (seeded demo accounts)
- Staff referral dashboard (institution-only view)
- Referral acknowledgment (records who and when)
- Admin-managed safety education resources

## Prerequisites

- Node.js 20+ (tested with Node 24)
- Docker Desktop (for local PostgreSQL)

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create `.env` (or keep the provided one):

```bash
copy .env.example .env
```

3. Start PostgreSQL:

```bash
docker compose up -d
```

4. Push schema and seed demo data:

```bash
npx prisma db push
npm run prisma:seed
```

5. Start the app:

```bash
npm run dev
```

Open http://localhost:3000

## Demo accounts (invented data)

- One-Stop Center: `osc.staff@safeher.demo` / `SafeHerDemo123!`
- Police: `police.staff@safeher.demo` / `SafeHerDemo123!`
- Education admin: `admin@safeher.demo` / `SafeHerDemo123!`

## Demo script

1. Open the home page and pick **English** or **አማርኛ**.
2. Click **Report Violence** (or **Emergency Help**) and submit without an account.
3. Save the reference and private code shown on the confirmation screen.
4. Sign in as staff (`osc.staff@safeher.demo`) and open the dashboard.
5. Acknowledge the referral.
6. Go to **Track my report** and enter the reference + private code to see the updated status.

## Safety/design notes

- No account required for survivors.
- No name, phone number, exact address, evidence, or perpetrator details are required.
- GPS is optional; users can type a place instead.
- Quick exit is available on survivor screens; browser history may remain.
- The app never claims responders are dispatched.
- Reference numbers are random (not sequential).
- Verification codes are hashed in the database and shown only once.
- Tracking requires both reference and private code.
- Staff can only see referrals for their own institution.
- Audit log records report creation, tracking lookups, and acknowledgments.

## Known prototype limits

- Audio uses browser speech synthesis (tap-to-play), not recorded human audio files.
- Amharic, Afaan Oromo, and Tigrinya UI translations are included for the survivor demo flow; native-speaker review is recommended before any public pilot.
- No real SMS/email/dispatch integrations.
- Staff auth is a minimal prototype session (seeded accounts), not a production IAM setup.
- Retention/deletion policy is not enforced automatically (must be scheduled before any pilot).