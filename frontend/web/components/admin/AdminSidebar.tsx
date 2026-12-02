import Image from "next/image";
import { AdminNavigation } from "./AdminNavigation";

export function AdminSidebar({
  schoolName = "School workspace",
  accountName = "Account",
  open = false,
  onOpen,
  onClose,
}: {
  schoolName?: string;
  accountName?: string;
  open?: boolean;
  onOpen?: () => void;
  onClose?: () => void;
}) {
  return (
    <>
      <button
        type="button"
        aria-label="Close navigation"
        onClick={onClose}
        tabIndex={open ? 0 : -1}
        aria-hidden={!open}
        className={`fixed inset-0 z-40 bg-ink/35 lg:hidden ${open ? "block" : "hidden"}`}
      />
      <aside
        data-admin-mobile-sidebar
        role={open ? "dialog" : undefined}
        aria-modal={open ? true : undefined}
        aria-label="School navigation"
        onMouseEnter={onOpen}
        onMouseLeave={onClose}
        className={`fixed inset-y-0 left-0 z-50 flex flex-col overflow-y-auto border-r border-line bg-surface py-5 transition-[width,transform] duration-200 ease-out motion-reduce:transition-none lg:translate-x-0 ${open ? "w-[264px] px-5" : "w-[76px] px-3"} ${open ? "translate-x-0" : "max-lg:-translate-x-full"}`}
      >
        <div
          className={`mb-6 flex h-[76px] shrink-0 items-center gap-3 border-b border-line pb-4 ${open ? "justify-start" : "justify-center"}`}
        >
          <Image
            src="/pre-logo.png"
            alt="preDrive"
            width={44}
            height={44}
            priority
            className="h-11 w-11 shrink-0 object-contain"
          />
          {open ? (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">
                {schoolName}
              </p>
              <p className="mt-1 truncate text-xs font-medium text-ink/55">
                School administration
              </p>
            </div>
          ) : null}
        </div>
        <AdminNavigation
          onNavigate={onClose}
          expanded={open}
          accountName={accountName}
        />
      </aside>
    </>
  );
}
