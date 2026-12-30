# Run DEWEL in VS Code (test data only)
1. Install Node.js 22 and VS Code. Unzip, then File > Open Folder.
2. Create a new project at supabase.com. Open SQL Editor, paste all of `supabase/setup_all.sql`, press Run.
3. In Authentication settings, turn off Confirm email.
4. Copy `.env.example`, rename the copy to `.env.local`, fill in the project URL and publishable key, set `ALLOW_DEV_REGISTRATION=true`.
5. Terminal > New Terminal: `npm install`, then `npm run dev`.
6. Open http://localhost:3000.
7. Make yourself super administrator: Authentication > Add user, copy the user ID, then run in SQL Editor:
   `insert into user_roles values ('PASTE-ID','super_admin');`
8. Follow docs/USER_GUIDE.md.

Never use the service-role (secret) key.

Before testing registration: log in as super administrator and choose "Allow participant sign-up" at /system.
