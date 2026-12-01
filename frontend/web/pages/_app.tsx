import type { AppProps } from "next/app";
import { Inter } from "next/font/google";
import {
  PreDriveI18nProvider,
  createBrowserLanguageStorage,
} from "@predrive/shared/i18n";
import "../styles/globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const languageStorage = createBrowserLanguageStorage();

export default function App({ Component, pageProps }: AppProps) {
  return (
    <div className={inter.variable}>
      <PreDriveI18nProvider storage={languageStorage}>
        <Component {...pageProps} />
      </PreDriveI18nProvider>
    </div>
  );
}
