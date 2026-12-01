import { Head, Html, Main, NextScript } from "next/document";

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#F6F4EE" />
        <meta name="description" content="preDrive keeps school transport journeys and child handovers accountable." />
        <link rel="icon" type="image/png" href="/pre-logo.png" />
        <link rel="apple-touch-icon" href="/pre-logo.png" />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}