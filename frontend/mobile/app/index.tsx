import SignInScreen from "../screens/auth/sign-in-screen";
import WelcomeScreen from "../screens/public/welcome-screen";
import { isDevPreviewEnabled } from "../src/config/dev-preview";

export default function IndexRoute() {
  return isDevPreviewEnabled ? <WelcomeScreen /> : <SignInScreen />;
}
