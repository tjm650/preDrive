import type { AppProps } from "next/app";
import {
  PreDriveI18nProvider,
  createBrowserLanguageStorage,
} from "@predrive/shared/i18n";
import "../styles/globals.css";

const languageStorage = createBrowserLanguageStorage();

export default function App({ Component, pageProps }: AppProps) {
  return (
    <PreDriveI18nProvider storage={languageStorage}>
      <Component {...pageProps} />
    </PreDriveI18nProvider>
  );
}