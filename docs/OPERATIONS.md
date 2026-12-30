# Environment, testing, backup and maintenance
| Variable | Purpose |
|---|---|
| NEXT_PUBLIC_SUPABASE_URL | Project address |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Public key (never the secret key) |
| ALLOW_DEV_REGISTRATION | `true` only for test registration |
| SITE_URL | Address used in password reset links |

## Testing
`npm run typecheck`, `npm run build`, and the database command in README.md. The automated tests cover database access rules only, not screens, forms or login.

## Backup and recovery
Check what backups your Supabase plan includes and practise a restore before using real data. Database backups do not include uploaded files; back those up separately.

## Maintenance
Never edit a migration that has been run; add a new one. Test updates on a separate project. Review staff roles and the activity log regularly. An owner for maintenance is still to be agreed.
