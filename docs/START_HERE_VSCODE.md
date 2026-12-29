# Start DEWEL in VS Code

This guide starts the existing DEWEL Next.js project locally. It does not connect a Supabase
project or make authentication/database features live by itself.

## 1. Install the prerequisites

- Install Node.js 20 or newer (Node.js 22 LTS is recommended).
- Install Visual Studio Code.
- Extract the ZIP to a normal writable folder, for example `C:\\Projects\\dewel`.
- In VS Code, choose **File → Open Folder** and open the extracted `dewel` folder.

## 2. Open the terminal and install packages

In VS Code choose **Terminal → New Terminal**. Confirm the terminal is in the folder
containing `package.json`, then run:

```bash
npm install
```

Wait for npm to finish. The first installation needs an internet connection. If npm reports
an error, copy the complete terminal output and share it before trying random fixes.

## 3. Configure local environment (optional for the public website)

Copy `.env.example` to `.env.local`.

PowerShell:

```powershell
Copy-Item .env.example .env.local
```

Command Prompt:

```cmd
copy .env.example .env.local
```

The public pages can be explored without Supabase credentials. To use authentication and
database-backed features, create or use an authorized DEWEL Supabase project and set:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_DEV_MESSAGING_MODE=true
```

Use only the public anon/publishable key in these `NEXT_PUBLIC_` variables. Never put a
Supabase service-role key in browser-visible variables or share it in chat. Do not apply
database repair scripts or migrations to a production database without reviewing and
approving them first.

## 4. Start the development server

```bash
npm run dev
```

Open http://localhost:3000 in your browser. Keep the terminal running while you use the site.
Press `Ctrl+C` in the terminal to stop it.

If port 3000 is already in use:

```bash
npm run dev -- -p 3001
```

Then open http://localhost:3001.

## 5. Checks

After dependencies install, run:

```bash
npm run typecheck
npm run lint
npm run build
```

These commands are checks, not a substitute for testing role permissions, database RLS, or
clinical workflows against a properly configured Supabase test project.

## 6. What to send me after your first run

Tell me whether the homepage opens. If it does not, paste the full VS Code terminal error
and the browser error. Do not send passwords, private keys, service-role keys, or participant
medical information. We will fix the first issue together before moving to the next milestone.

## Important project status

This repository contains public pages and several role-based dashboard/workflow screens, plus
Supabase integration and SQL setup files. It is not yet verified as a production-ready clinical
system. External messaging, approved clinical status criteria, legal/governance decisions,
partner integrations, and real Supabase credentials remain dependent on DEWEL approvals and
configuration. Never use real patient data for local testing.
