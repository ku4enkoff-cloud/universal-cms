/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_CMS_API?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
