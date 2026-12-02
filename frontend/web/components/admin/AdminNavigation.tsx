import Link from "next/link";
import { useRouter } from "next/router";
import {
  Bus,
  ChartNoAxesCombined,
  CircleUserRound,
  ClipboardList,
  FileText,
  LayoutDashboard,
  MapPinned,
  ShieldAlert,
  Users,
  Settings,
} from "lucide-react";

const items = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/journeys", label: "Live journeys", icon: MapPinned },
  { href: "/admin/children", label: "Children", icon: Users },
  { href: "/admin/fleet", label: "Fleet", icon: Bus },
  { href: "/admin/staff", label: "Staff", icon: ClipboardList },
  { href: "/admin/safety", label: "Safety and incidents", icon: ShieldAlert },
  { href: "/admin/finance", label: "Fees and payments", icon: FileText },
  { href: "/admin/reports", label: "Reports", icon: ChartNoAxesCombined },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminNavigation({
  onNavigate,
  expanded = false,
  accountName = "Account",
}: {
  onNavigate?: () => void;
  expanded?: boolean;
  accountName?: string;
}) {
  const router = useRouter();

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <nav aria-label="Main navigation" className="grid gap-1">
        {items.map((item) => {
          const active =
            router.pathname === item.href ||
            (item.href !== "/admin" && router.pathname.startsWith(item.href));
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
              title={expanded ? undefined : item.label}
              className={`flex min-h-11 items-center rounded-lg text-sm font-semibold transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-info ${expanded ? "justify-start gap-3 px-3" : "justify-center px-0"} ${active ? "bg-ink text-white" : "text-ink hover:bg-[#EDEAE2]"}`}
            >
              <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
              <span className={expanded ? "truncate" : "sr-only"}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-3 border-t border-line pt-3">
        <div
          aria-label={`Signed in as ${accountName}`}
          title={expanded ? undefined : accountName}
          className={`flex min-h-11 items-center rounded-lg text-ink ${expanded ? "gap-3 px-3" : "justify-center px-0"}`}
        >
          <CircleUserRound
            size={19}
            strokeWidth={1.8}
            aria-hidden="true"
            className="shrink-0"
          />
          {expanded ? (
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-ink/50">
                Account
              </p>
              <p className="truncate text-sm font-semibold text-ink">
                {accountName}
              </p>
            </div>
          ) : (
            <span className="sr-only">{accountName}</span>
          )}
        </div>
      </div>
    </div>
  );
}
