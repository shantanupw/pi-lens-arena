declare module "*.module.css" {
  const classes: { readonly [key: string]: string };
  export default classes;
}

declare module "*.css";

declare module "*.lottie" {
  const content: unknown;
  export default content;
}

declare module "*.json" {
  const content: any;
  export default content;
}

declare module "@lottie" {
  const celebration: any;
  const quizSubmitSuccess: any;
  const quizComplete: any;
  const onboarding1: any;
  const onboarding2: any;
  const onboarding3: any;
  export {
    celebration,
    quizSubmitSuccess,
    quizComplete,
    onboarding1,
    onboarding2,
    onboarding3,
  };
}

declare module "*.svg" {
  const content: string;
  export default content;
}

declare module "*.png" {
  const content: string;
  export default content;
}

declare module "*.jpg" {
  const content: string;
  export default content;
}

/// <reference types="@rsbuild/core/types" />
declare module "*";
declare global {
  namespace NodeJS {
    interface ProcessEnv {
      PUBLIC_BASE_URL: string;
      PUBLIC_API_URL: string;
      PUBLIC_CLIENT_SECRET: string;
      PUBLIC_ORGANISATION_ID: string;
      PUBLIC_MOBILE_APP_DOWNLOAD_REDIRECTION_LINK: string;
      PUBLIC_HOME_PAGE_URL: string;
      PUBLIC_HOST_URL: string;
      PUBLIC_U_WEB_SOCKET_URL: string;
      PUBLIC_CLIENT_TYPE: string;
      PUBLIC_UNLEASH_PROXY_URL?: string;
      PUBLIC_UNLEASH_CLIENT_KEY?: string;
    }
  }
}
