import Head from "next/head";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BusFront,
  Check,
  MapPin,
  ShieldCheck,
  WalletCards,
} from "lucide-react";
import { isDevPreviewEnabled } from "../lib/dev-preview";

const features = [
  {
    icon: MapPin,
    title: "See the school run",
    description:
      "Keep trip progress and bus location clear for the people who need it.",
    color: "bg-blue-50 text-brand-blue",
  },
  {
    icon: ShieldCheck,
    title: "Verified handovers",
    description:
      "Record when a child boards, arrives, and is safely handed to an approved adult.",
    color: "bg-orange-50 text-orange-700",
  },
  {
    icon: WalletCards,
    title: "Fees in one place",
    description: "Give families a simple view of school transport and fee information.",
    color: "bg-slate-100 text-ink",
  },
];

export default function HomePage() {
  return (
    <>
      <Head>
        <title>preDrive | A safer, clearer school run</title>
        <meta
          name="description"
          content="A school transport platform for safer journeys, verified handovers and clearer communication with families."
        />
        <meta name="theme-color" content="#F8FAFC" />
      </Head>
      <main className="min-h-screen overflow-hidden bg-canvas text-ink">
        <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
          <Link href="/" aria-label="preDrive home" className="inline-flex">
            <Image
              src="/pre-logo.png"
              alt="preDrive"
              width={122}
              height={78}
              priority
              className="h-[58px] w-[92px] object-contain sm:h-[68px] sm:w-[108px]"
            />
          </Link>
          <nav aria-label="Main navigation" className="flex items-center gap-3">
            <a
              href="#features"
              className="hidden min-h-11 items-center rounded-full px-4 text-sm font-semibold text-ink/75 hover:bg-white sm:inline-flex"
            >
              How it works
            </a>
            <Link
              href={isDevPreviewEnabled ? "/admin" : "/signin"}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-bold text-white transition-colors hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
            >
              {isDevPreviewEnabled ? "Preview dashboard" : "Sign in"}{" "}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </nav>
        </header>

        <section className="mx-auto grid w-full max-w-7xl items-center gap-12 px-5 pb-16 pt-8 sm:px-8 sm:pb-24 sm:pt-12 lg:grid-cols-[1.05fr_.95fr] lg:gap-16">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-orange-800">
              <span className="h-2 w-2 rounded-full bg-brand-orange" />
              Safer school journeys
            </p>
            <h1 className="mt-6 text-4xl font-black leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Every school run,{" "}
              <span className="text-brand-blue">clear and connected.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-ink/70">
              preDrive helps schools and families stay in sync with trip progress, child
              handovers and transport updates.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href={isDevPreviewEnabled ? "/admin" : "/signin"}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-brand-orange px-6 text-sm font-extrabold text-ink shadow-sm transition hover:bg-orange-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
              >
                {isDevPreviewEnabled ? "Explore the dashboard" : "Get started"}{" "}
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <a
                href="#features"
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-line bg-white px-6 text-sm font-bold text-ink transition hover:border-blue-200 hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
              >
                Explore the platform
              </a>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-ink/70">
              {["For schools", "For guardians", "Built for mobile"].map((item) => (
                <span key={item} className="inline-flex items-center gap-2">
                  <Check size={16} className="text-success" aria-hidden="true" />
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[540px]">
            <div
              aria-hidden="true"
              className="absolute -right-10 -top-8 h-40 w-40 rounded-full bg-orange-200/60 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="absolute -bottom-10 -left-8 h-44 w-44 rounded-full bg-blue-200/70 blur-3xl"
            />
            <div className="relative rounded-[30px] border border-white bg-white p-3 shadow-[0_24px_70px_rgba(17,24,39,.12)] sm:p-4">
              <div className="overflow-hidden rounded-[22px] bg-slate-50">
                <div className="flex items-center justify-between border-b border-line bg-white px-5 py-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-100 text-orange-800">
                      <BusFront size={21} aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-extrabold">School run</p>
                      <p className="mt-0.5 text-xs text-ink/55">
                        A calmer start to the day
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    In progress
                  </span>
                </div>
                <div className="relative h-[260px] overflow-hidden bg-[#EEF4FA] sm:h-[300px]">
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 opacity-60"
                    style={{
                      backgroundImage:
                        "linear-gradient(28deg, transparent 47%, white 48%, white 51%, transparent 52%), linear-gradient(118deg, transparent 46%, white 47%, white 50%, transparent 51%), linear-gradient(166deg, transparent 44%, #dbe7f2 45%, #dbe7f2 47%, transparent 48%)",
                      backgroundSize: "170px 130px, 210px 180px, 260px 160px",
                    }}
                  />
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 480 280"
                    className="absolute inset-0 h-full w-full"
                    fill="none"
                  >
                    <path
                      d="M56 228C110 214 110 174 163 174s43-54 101-54 52 35 89 18 42-61 72-76"
                      stroke="#2563EB"
                      strokeDasharray="7 7"
                      strokeLinecap="round"
                      strokeWidth="5"
                    />
                  </svg>
                  <div className="absolute left-[10%] top-[68%] flex h-9 w-9 items-center justify-center rounded-full border-4 border-white bg-brand-blue text-white shadow-md">
                    <MapPin size={16} aria-hidden="true" />
                  </div>
                  <div className="absolute left-[68%] top-[19%] flex h-11 w-11 items-center justify-center rounded-2xl border-4 border-white bg-brand-orange text-ink shadow-lg">
                    <BusFront size={20} aria-hidden="true" />
                  </div>
                  <div className="absolute bottom-4 left-4 rounded-xl border border-white/80 bg-white/95 px-3.5 py-2.5 shadow-sm backdrop-blur-sm">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-ink/50">
                      Route update
                    </p>
                    <p className="mt-1 text-sm font-bold">
                      Your school run at a glance
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 p-4 sm:p-5">
                  <div className="rounded-2xl border border-line bg-white p-3.5">
                    <p className="text-xs font-semibold text-ink/55">Child handovers</p>
                    <p className="mt-1.5 text-sm font-extrabold">Recorded with care</p>
                  </div>
                  <div className="rounded-2xl border border-line bg-white p-3.5">
                    <p className="text-xs font-semibold text-ink/55">Family updates</p>
                    <p className="mt-1.5 text-sm font-extrabold">In one place</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute -right-3 top-24 hidden items-center gap-2 rounded-2xl border border-line bg-white px-4 py-3 text-sm font-bold shadow-lg sm:flex">
              <ShieldCheck size={18} className="text-brand-blue" aria-hidden="true" />
              Safety comes first
            </div>
          </div>
        </section>

        <section
          id="features"
          className="border-y border-line bg-white px-5 py-16 sm:px-8 sm:py-20"
        >
          <div className="mx-auto max-w-7xl">
            <div className="max-w-2xl">
              <p className="text-sm font-extrabold uppercase tracking-[0.14em] text-brand-blue">
                One connected platform
              </p>
              <h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
                More peace of mind, from pickup to drop-off.
              </h2>
            </div>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {features.map(({ icon: Icon, title, description, color }) => (
                <article
                  key={title}
                  className="rounded-2xl border border-line bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <span
                    className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${color}`}
                  >
                    <Icon size={22} aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-lg font-extrabold">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-ink/65">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <footer className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-5 py-8 text-sm text-ink/55 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>© preDrive</p>
          <p>Safer journeys. Clearer school runs.</p>
        </footer>
      </main>
    </>
  );
}
