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

Het welkomstscherm biedt ‘Begin’ voor registratie en ‘Ik heb al een account’ voor inloggen. De knop ‘Doorgaan zonder inloggen’ is verwijderd. Tijdens het opstarten blijft een splashscreen met het RFM-logo zichtbaar tot sessieherstel en, bij een geldige sessie, het laden van de plannen klaar zijn. Een eventuele e-mailbevestigingslink wordt eerst verwerkt. Daarna opent Welkom of direct Plannen. Er is geen vaste wachttijd. De Android-terugknop op Plannen brengt je terug naar het welkomstscherm.

Voor eigen Android- en iOS-builds is hetzelfde logo op een witte achtergrond ingesteld via `expo-splash-screen`. Wijzigingen aan dit native opstartscherm vereisen een nieuwe app-build. Expo Go toont bij het native opstarten zijn eigen weergave; het splashscreen tijdens sessieherstel werkt wel binnen de app. De native weergave is nog niet op een telefoon geverifieerd.

## Aanmeldformulier

Inloggen en registreren gebruiken een smalle landschapsstrook met terugpijl rechtsboven en titel. De rechthoekige invoervelden hebben kleine hoekafrondingen, duidelijke labels en een rand die bij focus donkerder wordt. Een compactere indeling op kleine schermen houdt de velden en accountacties bij standaardtekstgrootte binnen één gangbaar telefoonscherm.

Alleen de meldingen onder de invoervelden hebben gereserveerde ruimte. Deze veldmeldingen wijzigen de veldhoogtes en tussenruimtes niet. De sluitbare algemene melding boven het formulier verschijnt zodra er een melding is en schuift het formulier dan naar beneden; bij sluiten verdwijnt ook die ruimte. De landschapskop heeft iets meer ruimte rond de titel. Bij grote tekst of een geopend toetsenbord kan het formulier scrollen. Een afgedekt veld schuift boven het toetsenbord in beeld, ook bij het wisselen van veld met ‘Volgende’.

Registratie en inloggen roepen de backend-authcontrollers aan. [AuthScreen](./src/features/auth/screens/AuthScreen.tsx) ontvangt via `onAuthenticate` de invoer en toont veilige, algemene foutmeldingen. Bij ingeschakelde e-mailbevestiging opent na registratie het aparte [EmailConfirmationScreen](./src/features/auth/screens/EmailConfirmationScreen.tsx) met een korte succesanimatie en instructie om de inbox te controleren. De backend bepaalt hoe de bevestigingsmail wordt verstuurd; de deep-link `restformore://auth/callback` wordt naar de bevestigingscontroller gestuurd. Bearer-tokens worden met SecureStore bewaard en automatisch aan beveiligde controller-aanvragen toegevoegd.

Voer voor de profielbasis de SQL-migratie uit via de Supabase SQL Editor: [001_profiles.sql](./backend/Data/Migrations/001_profiles.sql). Zie ook [backend/README.md](./backend/README.md) voor de controllercontracten en backendinstellingen.

## Schermen bekijken

Log in via **Ik heb al een account** op het welkomstscherm, of maak een account via **Begin**. Hiervoor moet de backend bereikbaar zijn. Een bestaande geldige sessie opent Plannen automatisch. De onderste navigatie verbindt **Plannen** (voorheen Thuis), Routine, Notificaties en Profiel. De plusknop bij **Mijn plannen** opent het planformulier. Via **Profiel** zijn de introvragen, instellingen, gegevens aanpassen, Over RFM en feedback bereikbaar. Kies **Nacht** in de instellingen voor de donkere weergave, of laat de app de apparaatinstelling volgen.

Op Plannen en in Routine kun je plannen openen om ze te bewerken. Voor ingelogde gebruikers worden plannen geladen, aangemaakt, gewijzigd en verwijderd via de Plans-controller; voor gasten blijven ze tijdelijk lokaal beschikbaar. Het formulier wordt gevuld met de bestaande gegevens. De Routine-intro gebruikt de onderste navigatie en heeft geen aparte terugpijl.

De schermen zijn uitgewerkt als React Native-componenten op basis van de ontwerpen in [src/assets](./src/assets). Profielwijzigingen, antwoorden en voorkeuren blijven alleen tijdens de huidige app-sessie bewaard. Registratie, inloggen, sessieherstel, uitloggen en e-mailbevestiging gebruiken de Auth-controller; appblokkering, NFC, systeemherinneringen en feedback versturen zijn nog niet gekoppeld.

## Uitleg van de app

Na de eerste succesvolle accountlogin op dit apparaat begint de korte uitleg automatisch, zonder uitnodiging op Plannen. De eerste dia verwelkomt je bij RestForMore en kondigt de uitleg aan; het echte Plannen-scherm blijft verduisterd zichtbaar op de achtergrond, net als bij de tweede dia. ‘Laten we beginnen’ opent daarna vier stappen langs **Plannen, Routine, Notificaties en Profiel**. De echte schermen zijn zichtbaar, met een uitgelichte menuknop en een korte uitlegkaart. Gebruik ‘Vorige’, ‘Volgende’ of ‘Overslaan’; ‘Aan de slag’ op de laatste dia brengt je naar Plannen. De onboarding gebruikt weer de eenvoudige afgeronde kaarten met een aanwijzer boven de menuknop. De voortgang met vijf zonpunten op een horizon is behouden; de kaarten volgen de dag- en nachtkleuren van de app.

De derde dia heet **Start jouw routine** en beschrijft dat je begint met een korte vragenlijst over jouw gewoontes en rust. Een persoonlijk 14-daags plan op basis van de antwoorden wordt als toekomstige functie genoemd: de automatische verwerking is nog niet geïmplementeerd. De vierde dia heet **Blijf op de hoogte.** In de appteksten en de herstartknop wordt ‘uitleg’ gebruikt in plaats van ‘onboarding’.

De actieve stap in de voortgangsbalk is een groter bolletje zonder ring eromheen. Onderaan wordt het bijbehorende menu-icoon uitgelicht met een ronde uitsparing zonder gele rand. De uitsparing volgt de gemeten positie van het icoon.

De app bewaart de voortgang lokaal en afzonderlijk per account via SecureStore, met de gebruikers-ID of anders het genormaliseerde e-mailadres. Een begonnen rondleiding wordt hervat; een afgeronde of overgeslagen uitleg start niet opnieuw bij de volgende login. Er is nog geen synchronisatie tussen apparaten of met de backend. Open **Profiel → Instellingen → Wegwijs in RFM → Uitleg opnieuw starten** voor de volledige uitleg vanaf de introductie. Gasten krijgen geen automatische uitleg, maar kunnen deze knop wel gebruiken; dat wijzigt geen accountstatus. Dit staat los van de introvragen en maakt geen plannen aan. Het oorspronkelijke interactiepatroon is geïnspireerd op de [PAVE-onboarding](https://github.com/iqrafarah/PAVE/blob/dev/docs/onboarding.md); de vormgeving sluit aan op RFM. De weergave en schermlezerbediening moeten nog op een telefoon worden nagekeken.

## Vragen uit de backend

De introvragen via Routine en Profiel worden geladen met de Question-controller, standaard `GET /api/question`. Het pad is instelbaar met `EXPO_PUBLIC_QUESTION_PATH`. De vaste voorbeeldvragen zijn verwijderd. Vraagtekst, antwoordopties en hun ID's komen uit de backend; de voortgang volgt het werkelijke aantal vragen. Bij een verbindingsfout of een lege vragenlijst kun je opnieuw proberen. Keuzes blijven tijdens de app-sessie bewaard, maar worden nog niet naar de backend verstuurd. Het resultaatalgoritme is nog niet aanwezig.

De frontend gebruikt voor de overige controllers standaard `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/session`, `POST /api/auth/confirm-email` en `GET/POST/PUT/DELETE /api/plans`. De paden kunnen afzonderlijk worden overschreven in [.env.example](./.env.example). Zie [backend/README.md](./backend/README.md) voor het verwachte JSON-contract.

Zorg dat de PostgreSQL-database van het backendproject draait, de migratie voor vragen en antwoordopties is toegepast en de echte vragen in die database staan. Start daarna vanuit het backendproject:

```sh
dotnet run --launch-profile http --urls http://0.0.0.0:5062
```

Tijdens lokale ontwikkeling gebruikt de app automatisch het adres van de Expo-computer met backendpoort `5062`. Telefoon en computer moeten op hetzelfde netwerk zitten; de backend moet vanaf de telefoon bereikbaar zijn. Op een Android-emulator wordt een lokaal computeradres vertaald naar `10.0.2.2`.

Voor een andere backend, een Expo-tunnel of een eigen app-build kopieer je [.env.example](./.env.example) naar `.env.local` en stel je het basisadres in, zonder `/api/question`:

```dotenv
EXPO_PUBLIC_API_URL=http://192.168.1.100:5062
```

Vervang dit voorbeeldadres door het bereikbare adres van jouw backend. Gebruik op een fysieke telefoon het LAN-adres van de computer, niet `localhost`. Voor een gepubliceerde app stel je het HTTPS-adres van de backend in tijdens de build. Herstart Expo na het wijzigen van de instelling. De frontend bevat geen vervangende testvragen wanneer de backend onbereikbaar is of geen vragen teruggeeft.

## Apps van de telefoon kiezen

In **Nieuw plan → Apps blokkeren** en bij de appvoorkeur in **Instellingen** opent de appkiezer. Expo Go bevat de lokale native module niet en toont daarom duidelijk gemarkeerde voorbeeldapps. Voor de echte telefoonapps is een eigen app-build nodig:

```sh
npx expo run:android
# Op macOS, met een aangesloten iPhone en ingestelde signing:
npx expo run:ios --device
```

Expo vraagt bij de eerste build om een Android-package of iOS-bundle-ID. De lokale module in [modules/restformore-device-apps](./modules/restformore-device-apps) wordt automatisch gekoppeld. Je hebt voor Android de Android SDK nodig en voor iOS Xcode en een geschikte signingconfiguratie.

Android toont de startbare apps in het huidige telefoonprofiel, met zoeken en selectie. Optionele **Gebruikstoegang** maakt sorteren op gebruik gedurende de afgelopen zeven kalenderdagen mogelijk; zonder deze toegang is de lijst alfabetisch. De app leest geen apps in andere werk- of gebruikersprofielen uit.

iOS opent de Family Activity Picker na toestemming voor Schermtijd. Het Family Controls-entitlement staat in [app.json](./app.json); Apple bepaalt welke apps, categorieën en websites in de systeemkiezer verschijnen en in welke volgorde. Voor distributie moet Apple het entitlement goedkeuren. Zie [Apples entitlementdocumentatie](https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.developer.family-controls) en [Expo over eigen native code](https://docs.expo.dev/workflow/customizing/).

De native koppeling is nog niet op een fysieke telefoon getest. Appselecties blijven binnen de huidige sessie bewaard; daadwerkelijk apps blokkeren is nog niet gekoppeld.

## Controleren

Gebruik Node.js 24 voor de controles:

```sh
npm run typecheck
npm test
```

De tests controleren opstarten en sessieherstel, navigatie na aanmelden, de aanmeldvalidatie en meldingen, toetsenbordscrollen, planinvoer en de toewijzing van plannen aan routinedagen, inclusief plannen die over middernacht lopen. Voor de rondleiding worden ook automatisch starten na de eerste login, gescheiden accountstatus, de introductie en vier schermstappen, overslaan, afronden, hervatten, opnieuw starten via de instellingenknop, opslagfouten en de plaatsing bij verschillende schermformaten gecontroleerd.
