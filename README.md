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

Krijg je na het installeren van een afhankelijkheid een HTTP 500 of een melding dat Metro een module niet kan vinden? Stop de draaiende Expo-server met `Ctrl+C` en start hem opnieuw met een schone cache:

```sh
npx expo start --clear
```

Open daarna de app opnieuw via de nieuwe QR-code.

Pas `App.tsx` aan om het startscherm te wijzigen. Controleer de TypeScript-code met `npm run typecheck`.

Een actueel overzicht van de aanwezige functionaliteiten staat in [FEATURES.md](./FEATURES.md).

Met ‘Doorgaan zonder inloggen’ op het welkomstscherm kun je direct het hoofdscherm bekijken. Hiervoor is geen backend nodig. De terugknop op Thuis brengt je terug naar het welkomstscherm. De volledige appnavigatie uit dev is aangesloten; plannen blijven tijdens het navigeren bewaard voor de huidige sessie.

## Aanmeldformulier

Inloggen en registreren gebruiken een smalle landschapsstrook met terugknop en titel. De rechthoekige invoervelden hebben kleine hoekafrondingen, duidelijke labels en een rand die bij focus donkerder wordt. Een compactere indeling op kleine schermen houdt de velden en accountacties bij standaardtekstgrootte binnen één gangbaar telefoonscherm.

Alleen de meldingen onder de invoervelden hebben gereserveerde ruimte. Deze veldmeldingen wijzigen de veldhoogtes en tussenruimtes niet. De sluitbare algemene melding boven het formulier verschijnt zodra er een melding is en schuift het formulier dan naar beneden; bij sluiten verdwijnt ook die ruimte. De landschapskop heeft iets meer ruimte rond de titel. Bij grote tekst of een geopend toetsenbord kan het formulier scrollen. Een afgedekt veld schuift boven het toetsenbord in beeld, ook bij het wisselen van veld met ‘Volgende’.

Er is nog geen accountdienst gekoppeld. [AuthScreen](./src/features/auth/screens/AuthScreen.tsx) accepteert voor een toekomstige koppeling een optionele `onAuthenticate`-callback. Deze ontvangt `{ mode, email, password }` en retourneert een promise met `{ ok: true }` of `{ ok: false }`. Een afwijzing toont bij inloggen de melding ‘E-mailadres of wachtwoord is onjuist’; een mislukte aanvraag toont een algemene verbindingsmelding. De aanroepende code handelt succesvolle authenticatie af. Zonder callback blijft het scherm aangeven dat inloggen of registreren nog niet beschikbaar is.

## Schermen bekijken

Open op het welkomstscherm **Doorgaan zonder inloggen**. De onderste navigatie verbindt Thuis, Routine, Notificaties en Profiel. De plusknop bij **Mijn plannen** opent het planformulier. Via **Profiel** zijn de introvragen, instellingen, gegevens aanpassen, Over RFM en feedback bereikbaar. Kies **Nacht** in de instellingen voor de donkere weergave, of laat de app de apparaatinstelling volgen.

De schermen zijn uitgewerkt als React Native-componenten op basis van de ontwerpen in [src/assets](./src/assets). Plannen, profielwijzigingen, antwoorden en voorkeuren blijven alleen tijdens de huidige app-sessie bewaard. Accountdiensten, appblokkering, NFC, systeemherinneringen en feedback versturen zijn nog niet gekoppeld.

## Controleren

Gebruik Node.js 24 voor de controles:

```sh
npm run typecheck
npm test
```

De tests controleren gasttoegang en navigatie, de aanmeldvalidatie en meldingen, toetsenbordscrollen, planinvoer en de toewijzing van plannen aan routinedagen, inclusief plannen die over middernacht lopen.
