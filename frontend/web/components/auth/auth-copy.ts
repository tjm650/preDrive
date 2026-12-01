import type { LanguageCode } from "@predrive/shared/types";

export interface AuthCopy {
  brandDescription: string;
  signInTitle: string;
  signInDescription: string;
  emailLabel: string;
  emailPlaceholder: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  showPassword: string;
  hidePassword: string;
  forgotPassword: string;
  keepMeSignedIn: string;
  keepMeSignedInDescription: string;
  signInAction: string;
  noAccount: string;
  contactSchool: string;
  resetTitle: string;
  resetDescription: string;
  sendResetLink: string;
  backToSignIn: string;
  requiredEmail: string;
  invalidEmail: string;
  requiredPassword: string;
  authenticationUnavailable: string;
  emailSentTitle: string;
  emailSentDescription: string;
  resetSentDescription: string;
  languageEnglish: string;
  languageShona: string;
  languageNdebele: string;
}

const en: AuthCopy = {
  brandDescription: "School transport safety",
  signInTitle: "Welcome back",
  signInDescription: "Sign in to your school workspace.",
  emailLabel: "Email address",
  emailPlaceholder: "you@example.com",
  passwordLabel: "Password",
  passwordPlaceholder: "Enter your password",
  showPassword: "Show password",
  hidePassword: "Hide password",
  forgotPassword: "Forgot password?",
  keepMeSignedIn: "Keep me signed in",
  keepMeSignedInDescription:
    "Keep this browser signed in across restarts. The cookie is renewed for up to 30 days while you use it. Only enable this on a trusted device.",
  signInAction: "Sign in",
  noAccount: "Need access?",
  contactSchool: "Contact your school",
  resetTitle: "Reset your password",
  resetDescription: "Enter the email address associated with your account.",
  sendResetLink: "Send reset instructions",
  backToSignIn: "Back to sign in",
  requiredEmail: "Enter your email address.",
  invalidEmail: "Enter a valid email address.",
  requiredPassword: "Enter your password.",
  authenticationUnavailable:
    "Secure sign-in is temporarily unavailable. Your details have not been sent.",
  emailSentTitle: "Password recovery unavailable",
  emailSentDescription:
    "No reset email has been sent. Password recovery will be enabled when authentication is connected.",
  resetSentDescription:
    "If the address is registered, password reset instructions will be sent.",
  languageEnglish: "English",
  languageShona: "Shona",
  languageNdebele: "Ndebele",
};

const sn: AuthCopy = {
  ...en,
  brandDescription: "Kuchengetedzwa kwevana parwendo rwechikoro",
  signInTitle: "Tinokugamuchirai zvakare",
  signInDescription: "Pinda muakaundi yechikoro chako.",
  emailLabel: "Kero yeemail",
  passwordLabel: "Pasiwedhi",
  passwordPlaceholder: "Nyora pasiwedhi yako",
  showPassword: "Ratidza pasiwedhi",
  hidePassword: "Viga pasiwedhi",
  forgotPassword: "Wakanganwa pasiwedhi?",
  keepMeSignedIn: "Ramba wakapinda",
  keepMeSignedInDescription:
    "Ramba wakapinda mubrowser iyi kunyange wavhara woivhura zvakare. Cookie inovandudzwa kwemazuva anosvika 30 paunoramba uchiishandisa. Shandisa izvi pamudziyo waunovimba nawo chete.",
  signInAction: "Pinda",
  noAccount: "Unoda kupinda here?",
  contactSchool: "Bata chikoro chako",
  resetTitle: "Chinja pasiwedhi yako",
  resetDescription: "Nyora kero yeemail yakanyoreswa muakaundi yako.",
  sendResetLink: "Tumira mirayiridzo yekuchinja",
  backToSignIn: "Dzokera pakupinda",
  requiredEmail: "Nyora kero yeemail yako.",
  invalidEmail: "Nyora kero yeemail yakarurama.",
  requiredPassword: "Nyora pasiwedhi yako.",
  authenticationUnavailable:
    "Kupinda kwakachengeteka hakusi kuwanikwa parizvino. Mashoko ako haana kutumirwa.",
  emailSentTitle: "Kuchinja pasiwedhi hakusati kwavapo",
  emailSentDescription: "Hapana email yekuchinja pasiwedhi yatumirwa.",
  resetSentDescription:
    "Kana kero iyi yakanyoreswa, mirayiridzo yekuchinja pasiwedhi ichatumirwa.",
  languageEnglish: "Chirungu",
  languageShona: "Shona",
  languageNdebele: "Ndebele",
};

const nd: AuthCopy = {
  ...en,
  brandDescription: "Ukuphepha kwabantwana ohambweni lwesikolo",
  signInTitle: "Siyakwamukela futhi",
  signInDescription: "Ngena ku-akhawunti yesikolo sakho.",
  emailLabel: "Ikheli le-imeyili",
  passwordLabel: "Iphasiwedi",
  passwordPlaceholder: "Faka iphasiwedi yakho",
  showPassword: "Veza iphasiwedi",
  hidePassword: "Fihla iphasiwedi",
  forgotPassword: "Ukhohlwe iphasiwedi?",
  keepMeSignedIn: "Ngigcine ngingenile",
  keepMeSignedInDescription:
    "Hlala ungenile kule browser lanxa uyivala uphinde uyivule. I-cookie ivuselelwa okungafika ezinsukwini ezingu-30 nxa uyisebenzisa. Sebenzisa lokhu kuphela kudivayisi oyithembayo.",
  signInAction: "Ngena",
  noAccount: "Udinga imvumo yokungena?",
  contactSchool: "Xhumana lesikolo sakho",
  resetTitle: "Lungisa kabusha iphasiwedi yakho",
  resetDescription: "Faka ikheli le-imeyili elixhunywe ku-akhawunti yakho.",
  sendResetLink: "Thumela imiyalelo yokulungisa",
  backToSignIn: "Buyela ekungeneni",
  requiredEmail: "Faka ikheli lakho le-imeyili.",
  invalidEmail: "Faka ikheli le-imeyili elisebenzayo.",
  requiredPassword: "Faka iphasiwedi yakho.",
  authenticationUnavailable:
    "Ukungena okuphephile akutholakali okwamanje. Imininingwane yakho ayithunyelwanga.",
  emailSentTitle: "Ukulungisa iphasiwedi akukatholakali",
  emailSentDescription: "Akukho imeyili yokulungisa iphasiwedi ethunyelweyo.",
  resetSentDescription:
    "Nxa ikheli leli libhalisiwe, imilayezo yokulungisa iphasiwedi izathunyelwa.",
  languageEnglish: "IsiNgisi",
  languageShona: "IsiShona",
  languageNdebele: "IsiNdebele",
};

export function getAuthCopy(language: LanguageCode): AuthCopy {
  return language === "sn" ? sn : language === "nd" ? nd : en;
}
