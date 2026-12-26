import Head from "next/head";
import { AuthPanel } from "../components/auth/AuthPanel";
import { PasswordResetForm } from "../components/auth/PasswordResetForm";
import { getAuthCopy } from "../components/auth/auth-copy";
export default function ForgotPasswordPage() {
  const copy = getAuthCopy("en");
  return (
    <>
      <Head>
        <title>Reset password | preDrive</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <AuthPanel>
        <PasswordResetForm copy={copy} />
      </AuthPanel>
    </>
  );
}
