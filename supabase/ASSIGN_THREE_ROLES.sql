-- Run after users exist in Authentication → Users
INSERT INTO public.profiles (id, email, full_name)
SELECT u.id, u.email, COALESCE(u.raw_user_meta_data->>'full_name', u.email)
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.user_roles (user_id, role_id)
SELECT p.id, r.id FROM public.profiles p CROSS JOIN public.roles r
WHERE lower(p.email) = lower('bermuro95@gmail.com') AND r.code = 'super_admin'
ON CONFLICT (user_id, role_id) DO NOTHING;

INSERT INTO public.user_roles (user_id, role_id)
SELECT p.id, r.id FROM public.profiles p CROSS JOIN public.roles r
WHERE lower(p.email) = lower('jossyabebe92@gmail.com') AND r.code = 'dewel_admin'
ON CONFLICT (user_id, role_id) DO NOTHING;

INSERT INTO public.user_roles (user_id, role_id)
SELECT p.id, r.id FROM public.profiles p CROSS JOIN public.roles r
WHERE lower(p.email) = lower('btlhmfikadu@gmail.com') AND r.code = 'participant'
ON CONFLICT (user_id, role_id) DO NOTHING;

SELECT u.email, r.code AS role
FROM auth.users u
JOIN public.profiles p ON p.id = u.id
JOIN public.user_roles ur ON ur.user_id = p.id
JOIN public.roles r ON r.id = ur.role_id
WHERE lower(u.email) IN (
  'bermuro95@gmail.com',
  'jossyabebe92@gmail.com',
  'btlhmfikadu@gmail.com'
)
ORDER BY u.email;
