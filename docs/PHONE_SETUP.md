# Phone sign-in
1. Supabase > Authentication > Sign In / Providers > Phone: enable it and set an SMS provider. For testing only, placeholder provider details work with test numbers.
2. Under Test Phone Numbers and OTPs add, for example, `251900000000=123456` and set an expiry date.
3. In `.env.local` set `PHONE_OTP_ENABLED=true` and restart the app.
4. Always type numbers with the country code, such as +251900000000.

Before launch: remove test numbers and choose a real provider that delivers in Ethiopia.
