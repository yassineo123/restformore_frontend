# Backendcontroller-contract

De mobiele frontend praat via HTTP met de controllers in dit backendgedeelte. De frontend gebruikt geen Supabase-client meer en bevat geen database- of service-role-key. Supabase mag door de backend worden gebruikt voor opslag, authenticatie en e-mailverzending.

## Controllerpaden

De standaardroutes zijn:

| Methode | Route | Functie |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Account registreren en eventueel bevestigingsmail versturen |
| `POST` | `/api/auth/login` | Inloggen en een sessie/token teruggeven |
| `POST` | `/api/auth/logout` | Huidige sessie beëindigen |
| `GET` | `/api/auth/session` | Huidige bearer-sessie herstellen |
| `POST` | `/api/auth/confirm-email` | Bevestigingscode uit de deep-link verwerken |
| `GET` | `/api/question` | Vragen en antwoordopties ophalen |
| `GET` | `/api/plans` | Plannen van de ingelogde gebruiker ophalen |
| `POST` | `/api/plans` | Een plan opslaan |
| `PUT` | `/api/plans/{id}` | Een plan wijzigen |
| `DELETE` | `/api/plans/{id}` | Een plan verwijderen |

De frontend stuurt voor beveiligde aanvragen `Authorization: Bearer <access-token>` mee. De login- en registratieaanvraag zijn publiek. De backend kan daarnaast cookies gebruiken; de frontend stuurt cookies mee met `credentials: include`.

## Verwachte JSON

Registratie en login ontvangen:

```json
{
  "email": "naam@example.com",
  "password": "een-wachtwoord"
}
```

Een succesvolle login of bevestiging geeft bij voorkeur terug:

```json
{
  "authenticated": true,
  "accessToken": "backend-access-token",
  "refreshToken": "optioneel-refresh-token",
  "user": {
    "id": "user-id",
    "email": "naam@example.com",
    "name": "Naam"
  }
}
```

Bij registratie met e-mailbevestiging kan de response zijn:

```json
{
  "authenticated": false,
  "confirmationRequired": true
}
```

De confirm-controller ontvangt:

```json
{
  "code": "code-uit-de-bevestigingslink"
}
```

Een plan gebruikt in de response dezelfde velden als de frontend:

```json
{
  "id": "plan-id",
  "name": "Avondrust",
  "days": [1, 2, 3, 4, 5],
  "start": "22:00",
  "end": "06:00",
  "apps": ["Instagram"],
  "reminder": true,
  "createdAt": "2026-12-09T20:00:00Z"
}
```

`GET /api/plans` geeft een array van plannen terug. De create- en update-controller geven het opgeslagen plan terug. `DELETE /api/plans/{id}` mag `204 No Content` teruggeven.

## Frontendconfiguratie

Kopieer [.env.example](../.env.example) naar `.env.local`. Het basisadres staat in `EXPO_PUBLIC_API_URL`. Elk controllerpad kan afzonderlijk worden overschreven met de `EXPO_PUBLIC_*_PATH`-variabelen uit dat bestand.

## Supabase

Als Supabase voor de backend wordt gebruikt, voer dan [001_profiles.sql](./Data/Migrations/001_profiles.sql) uit in de SQL Editor. Gebruik een service-role-key uitsluitend server-side; zet die nooit in de mobiele app of in `.env.local` van de frontend.
