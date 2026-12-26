import Head from "next/head";
import { AuthPanel } from "../components/auth/AuthPanel";
import { SignInForm } from "../components/auth/SignInForm";
import { getAuthCopy } from "../components/auth/auth-copy";
export default function SignInPage() {
  const copy = getAuthCopy("en");
  return (
    <>
      <Head>
        <title>Sign in | preDrive</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <AuthPanel>
        <SignInForm copy={copy} />
      </AuthPanel>
    </>
  );
}
