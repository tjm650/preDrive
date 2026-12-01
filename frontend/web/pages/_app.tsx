import type { AppProps } from "next/app";
import { Roboto } from "next/font/google";
import {
  PreDriveI18nProvider,
  createBrowserLanguageStorage,
} from "@predrive/shared/i18n";
import "../styles/globals.css";

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-roboto",
  display: "swap",
});

const languageStorage = createBrowserLanguageStorage();

export default function App({ Component, pageProps }: AppProps) {
  return (
    <div className={roboto.variable}>
      <PreDriveI18nProvider storage={languageStorage}>
        <Component {...pageProps} />
      </PreDriveI18nProvider>
    </div>
  );
}
