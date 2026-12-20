[English](README.md) | **Español**

# Engram Decks Mobile

App de mazos y tarjetas. React Native, Expo SDK 58 y TypeScript.

Al abrirla, los datos están en el teléfono. El backend es opcional.

## Modo local

Es el modo por defecto. La primera vez, si el teléfono no tiene biblioteca, se crea Biblioteca Universidad, en el archivo `biblioteca-mazos-universidad.json`, con ocho mazos universitarios (filosofía, psicología, finanzas, salud, historia, microeconomía, biología celular y derecho constitucional), cada uno con al menos 30 tarjetas. Varios mazos llevan imagen de portada. Se puede estudiar, crear y borrar sin servidor.

En Configuración, pestaña Local, cada biblioteca es un archivo JSON. Crear, Importar y Exportar trabajan sobre esa copia. Lo que hagas en local no cambia el servidor, y al revés.

Estudiar un mazo guarda en el teléfono cuándo se abrió. Esa hora no se escribe en el JSON de la biblioteca. Al volver a Inicio, Recientes pone ese mazo el primero.

## APK para instalar a mano

El perfil `preview` genera un APK, no un paquete de Play Store.

```bat
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

La primera vez, EAS pide crear un proyecto de Expo y guarda la firma de Android en la cuenta de Expo. Ese paso escribe `extra.eas.projectId` en `app.json`. No pongas la IP de tu casa en `eas.json` ni en variables del build: quedaría dentro de todas las copias del APK. Cada amigo escribe la dirección en la app.

Cuando termine, descarga el APK, cópialo al teléfono y ábrelo. Android pedirá permiso para instalar aplicaciones de ese origen. Play Protect puede avisar porque no viene de la tienda.

## Conectar con un backend propio

Hace falta el API en el puerto 8080 (Java 21 y MongoDB; ver el README del backend). El teléfono y el ordenador tienen que estar en la misma Wi-Fi, y el firewall de Windows tiene que dejar pasar el 8080.

Al arrancar, la API escribe líneas `http://192.168.x.x:8080`. En la app: Configuración, pestaña Servidor, esa dirección, Conectar. Vale `192.168.1.20` o la URL completa. Si omites el puerto, se usa el 8080. La app rechaza `localhost`: en el teléfono esa palabra es el propio teléfono. `10.0.2.2` solo llega al ordenador desde el emulador de Android.

Conectar no copia los mazos. Descargar biblioteca guarda un JSON (hoja de compartir de Android). Para usarlo en el teléfono hay que volver a Local e Importar ese archivo.

Si el ordenador está apagado, la app sigue en modo servidor y las pantallas muestran error de conexión hasta que elijas la pestaña Local. Los mazos locales siguen en la otra copia.

La app llama al servidor por HTTP sin cifrado. No reenvíes el puerto 8080 en el router.

## Desarrollo en este ordenador

Hace falta Node.js LTS.

```bat
npm install
npx expo start
```

Expo Go, en la misma Wi-Fi, usa el host de Metro en el puerto 8080. El túnel de Expo (`--tunnel`) sirve para abrir el proyecto en Expo Go; la app no manda la API por ese túnel. Para fijar la API durante el desarrollo, `.env.local` puede definir `EXPO_PUBLIC_API_BASE_URL` (emulador Android: `http://10.0.2.2:8080`). Ese archivo no se versiona. No definas esa variable en el perfil `preview` de EAS.

`npx tsc --noEmit` hoy señala dos errores de tipos en `ThemedView` y en el campo de búsqueda. Metro y el APK no pasan por esa comprobación. `npm run lint` aplica las reglas de Expo y reporta avisos ya presentes en las pantallas; tampoco impide el build.

## Estructura

```text
engram-decks-mobile/
├── src/
│   ├── app/                     # Rutas de Expo Router
│   ├── components/              # UI reutilizable
│   ├── services/
│   │   ├── local/               # SQLite y archivos de biblioteca
│   │   ├── remote/              # Llamadas a /api/v1
│   │   ├── data-mode.ts         # Local o servidor
│   │   ├── server-url.ts        # Dirección guardada en el teléfono
│   │   └── library-download.ts  # GET /api/v1/library y compartir el archivo
│   ├── utils/
│   ├── types/                   # Tipos alineados con los DTO
│   └── constants/               # URL de desarrollo y tema
├── assets/
├── app.json
├── eas.json                     # perfil preview: APK interno
└── package.json
```

Las pantallas llaman a `src/services/`. No hacen `fetch` directo, salvo la prueba de salud al conectar y la descarga de la biblioteca.
