import type { AppProps } from "next/app";
import Head from "next/head";
import { memoryLanguageStorage, PreDriveI18nProvider } from "@predrive/shared/i18n";
import "../styles/globals.css";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <PreDriveI18nProvider storage={memoryLanguageStorage}>
      <Head>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover"
        />
      </Head>
      <Component {...pageProps} />
    </PreDriveI18nProvider>
  );
}
