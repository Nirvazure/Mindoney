/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  /** Authing OIDC 应用 ID（控制台） */
  readonly VITE_AUTHING_APP_ID?: string;
  /** 与 AUTHING_ISSUER 一致，如 https://xxx.authing.cn/oidc */
  readonly VITE_AUTHING_ISSUER?: string;
  /** 可选；默认 origin + /#/pages/login/callback（H5）；须与 Authing 回调配置逐字相同 */
  readonly VITE_OIDC_REDIRECT_URI?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module '*.vue' {
  import { DefineComponent } from 'vue'
  // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/ban-types
  const component: DefineComponent<{}, {}, any>
  export default component
}
