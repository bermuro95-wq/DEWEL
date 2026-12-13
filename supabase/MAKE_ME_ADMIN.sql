-- Assign roles to the three DEWEL accounts (run AFTER REPAIR_AUTH_AND_ROLES.sql)
-- Accounts must already exist under Authentication → Users.

-- Super Admin
INSERT INTO public.user_roles (user_id, role_id)
SELECT p.id, r.id
FROM public.profiles p
CROSS JOIN public.roles r
WHERE lower(p.email) = lower('bermuro95@gmail.com')
  AND r.code = 'super_admin'
ON CONFLICT (user_id, role_id) DO NOTHING;

-- DEWEL Admin
INSERT INTO public.user_roles (user_id, role_id)
SELECT p.id, r.id
FROM public.profiles p
CROSS JOIN public.roles r
WHERE lower(p.email) = lower('jossyabebe92@gmail.com')
  AND r.code = 'dewel_admin'
ON CONFLICT (user_id, role_id) DO NOTHING;

-- Participant
INSERT INTO public.user_roles (user_id, role_id)
SELECT p.id, r.id
FROM public.profiles p
CROSS JOIN public.roles r
WHERE lower(p.email) = lower('btlhmfikadu@gmail.com')
  AND r.code = 'participant'
ON CONFLICT (user_id, role_id) DO NOTHING;

-- Verify
SELECT u.email, coalesce(r.code, '(no role)') AS role_code
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
LEFT JOIN public.user_roles ur ON ur.user_id = p.id
LEFT JOIN public.roles r ON r.id = ur.role_id
WHERE lower(u.email) IN (
  'bermuro95@gmail.com',
  'jossyabebe92@gmail.com',
  'btlhmfikadu@gmail.com'
)
ORDER BY u.email;
