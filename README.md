# RestForMore frontend

Een React Native-app met Expo en TypeScript voor Android en iOS.

## Starten

Installeer Node.js en de Expo Go-app op je telefoon. Open een terminal in de projectmap `code` en ga eerst naar de frontendmap:

```sh
cd restformore_frontend
npm install
npm start
```

De npm-commando's moeten vanuit `restformore_frontend` worden uitgevoerd: daar staat het `package.json` met de scripts. Zit je al in die map, dan kun je de `cd`-stap overslaan.

Scan de QR-code met Expo Go op Android of met de camera op iOS. Zorg dat je telefoon en computer op hetzelfde netwerk zitten. Je kunt ook `npm run android` gebruiken voor een Android-emulator of `npm run ios` voor een iOS-simulator (op macOS).

Pas `App.tsx` aan om het startscherm te wijzigen. Controleer de TypeScript-code met `npm run typecheck`.

Een actueel overzicht van de aanwezige functionaliteiten staat in [FEATURES.md](./FEATURES.md).

## Accounts

Registratie en inloggen werken voorlopig met accounts op het eigen Android- of iOS-apparaat. Maak een account aan met je eigen e-mailadres en een wachtwoord van minimaal acht tekens. Na registratie opent het accountscherm. Je kunt uitloggen en opnieuw inloggen; de actieve sessie wordt ook na een herstart hersteld.

Accounts en sessies worden in Expo SecureStore opgeslagen. Alleen een gezouten PBKDF2-SHA256-hash van het wachtwoord wordt bewaard (600.000 iteraties). Er zijn geen testaccounts of vaste inloggegevens. Accounts worden niet gesynchroniseerd met andere apparaten. E-mailverificatie en wachtwoordherstel zijn niet geïmplementeerd; er wordt geen herstelknop aangeboden.

De accountlaag staat in [authService.ts](./src/features/auth/services/authService.ts). Voor een backendkoppeling vervang je daar de lokale implementatie door een adapter voor de [AuthService-interface](./src/features/auth/services/types.ts). De adapter levert registratie, inloggen, sessieherstel en uitloggen. Er zijn nog geen backend-endpoints of API-contracten afgesproken. Bestaande apparaataccounts worden niet automatisch backendaccounts.

De losse webpagina bevat alleen algemene informatie; de accountfunctionaliteit is onderdeel van de mobiele Expo-app.

## Controle

```sh
npm run typecheck
npm test
```
