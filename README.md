**English** | [Español](README.es.md)

# Engram Decks Mobile

Flashcard deck app. React Native, Expo SDK 58, and TypeScript.

On open, the data is on the phone. The backend is optional.

## Local mode

This is the default. The first time, if the phone has no library, the app creates Biblioteca Universidad in `biblioteca-mazos-universidad.json`, with eight university-level decks (philosophy, psychology, personal finance, health, history, microeconomics, cell biology, and constitutional law), each with at least 30 cards. Several decks use a cover image. You can study, create, and delete without a server.

In Settings, on the Local tab, each library is a JSON file. Create, Import, and Export work on that copy. Changes you make locally do not change the server, and the reverse is also true.

Studying a deck stores on the phone when it was opened. That time is not written into the library JSON. Back on Home, Recents puts that deck first.

## APK for a manual install

The `preview` profile produces an APK, not a Play Store package.

```bat
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

The first time, EAS asks you to create an Expo project and stores the Android signing key on the Expo account. That step writes `extra.eas.projectId` into `app.json`. Do not put your home IP in `eas.json` or in build variables: it would end up inside every copy of the APK. Each friend types the address in the app.

When the build finishes, download the APK, copy it to the phone, and open it. Android will ask for permission to install apps from that source. Play Protect may warn because the file does not come from the store.

## Connect to your own backend

The API has to be running on port 8080 (Java 21 and MongoDB; see the backend README). The phone and the computer have to be on the same Wi-Fi, and the Windows firewall has to allow port 8080.

On startup, the API prints lines like `http://192.168.x.x:8080`. In the app: Settings, Server tab, that address, Connect. `192.168.1.20` or the full URL both work. If you omit the port, the app uses 8080. The app rejects `localhost`: on the phone that word is the phone itself. `10.0.2.2` reaches the computer only from the Android emulator.

Connect does not copy the decks. Download library saves a JSON file (the Android share sheet). To use it on the phone, go back to Local and Import that file.

If the computer is off, the app stays in server mode and the screens show a connection error until you choose the Local tab. The local decks remain in the other copy.

The app calls the server over plain HTTP. Do not forward port 8080 on the router.

## Development on this computer

Node.js LTS is required.

```bat
npm install
npx expo start
```

Expo Go, on the same Wi-Fi, uses the Metro host on port 8080. The Expo tunnel (`--tunnel`) is for opening the project in Expo Go; the app does not send API traffic through that tunnel. To pin the API during development, `.env.local` can set `EXPO_PUBLIC_API_BASE_URL` (Android emulator: `http://10.0.2.2:8080`). That file is not committed. Do not set that variable on the EAS `preview` profile.

`npx tsc --noEmit` currently reports two type errors, in `ThemedView` and in the search field. Metro and the APK do not run that check. `npm run lint` applies the Expo rules and reports warnings already present in the screens; it does not block the build either.

## Structure

```text
engram-decks-mobile/
├── src/
│   ├── app/                     # Expo Router routes
│   ├── components/              # Reusable UI
│   ├── services/
│   │   ├── local/               # SQLite and library files
│   │   ├── remote/              # Calls to /api/v1
│   │   ├── data-mode.ts         # Local or server
│   │   ├── server-url.ts        # Address stored on the phone
│   │   └── library-download.ts  # GET /api/v1/library and share the file
│   ├── utils/
│   ├── types/                   # Types aligned with the DTOs
│   └── constants/               # Development URL and theme
├── assets/
├── app.json
├── eas.json                     # preview profile: internal APK
└── package.json
```

Screens call `src/services/`. They do not call `fetch` directly, except the health check when connecting and the library download.
