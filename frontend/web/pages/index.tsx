import type { GetServerSideProps } from "next";
import { isDevPreviewEnabled } from "../lib/dev-preview";

/**
 * In the isolated development preview, skip the marketing landing page and
 * send developers straight to the school dashboard. Production keeps the
 * public landing page.
 */
export const getServerSideProps: GetServerSideProps = async () => {
  if (isDevPreviewEnabled) {
    return {
      redirect: {
        destination: "/admin",
        permanent: false,
      },
    };
  }

  return { props: {} };
};

export default function HomePage() {
  return null;
}
