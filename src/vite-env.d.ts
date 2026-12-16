/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_STATION_URL?: string;
  readonly VITE_SKIN?: string;
  readonly VITE_SKIN_SWITCHER?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
