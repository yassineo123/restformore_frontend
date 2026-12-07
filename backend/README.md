# Supabase Auth

De login en registratie gebruiken Supabase Auth. Wachtwoorden, sessies en e-mailbevestiging worden niet zelf door de app of een eigen API beheerd.

## Eenmalige Supabase-instelling

1. Open in Supabase de SQL Editor.
2. Voer [001_profiles.sql](./Data/Migrations/001_profiles.sql) volledig uit.
3. Zet bij Authentication → Providers → Email de optie voor e-mailbevestiging aan.
4. Voeg `restformore://auth/callback` toe aan Authentication → URL Configuration → Redirect URLs.
5. Configureer custom SMTP als e-mails naar andere adressen dan project-teamleden moeten kunnen worden verstuurd.

De app gebruikt deze environment variables:

```env
EXPO_PUBLIC_SUPABASE_URL=https://nlbzbhjrtdwoipwppfsy.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<publishable-key>
EXPO_PUBLIC_AUTH_REDIRECT_URL=restformore://auth/callback
```
