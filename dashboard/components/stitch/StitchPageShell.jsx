import Link from "next/link";
import Image from "next/image";
import Icon from "../Icon";
import ThemeToggle from "../ThemeToggle";

const NAV = [
  { label: "Dashboard", icon: "space_dashboard", href: "/", key: "dashboard" },
  { label: "Hosts", icon: "dns", href: "/#host-infrastructure", key: "hosts" },
  { label: "Metrics", icon: "analytics", href: "/#metrics", key: "metrics" },
  { label: "Alerts", icon: "notifications_active", href: "/alerts", key: "alerts" },
  { label: "Logs", icon: "terminal", href: "/#events", key: "logs" },
];

export default function StitchPageShell({
  children,
  active = "dashboard",
  subtitle,
  statusLabel = "Healthy",
  statusTone = "ok",
}) {
  const statusColor = statusTone === "ok" ? "bg-[#22c55e]" : statusTone === "warn" ? "bg-[#fbbf24]" : "bg-[#ffb4ab]";

  return (
    <div className="stitch-page flex min-h-screen flex-col overflow-hidden bg-[var(--sp-bg)] text-[var(--sp-text)] md:flex-row">
      <aside className="hidden h-screen w-64 shrink-0 flex-col border-r border-[var(--sp-border)] bg-[var(--sp-surface)] px-2 py-6 md:flex">
        <div className="mb-8 flex items-center gap-3 px-3">
          <Image src="/brand/panopteez-mark.png" alt="" width={32} height={32} priority className="h-8 w-8 rounded" />
          <h1 className="text-[20px] font-bold tracking-tight">Panopteez</h1>
        </div>

        <nav className="flex-1 space-y-2 px-1">
          {NAV.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-[12px] font-medium transition-colors ${
                active === item.key
                  ? "bg-[#45464e]/30 text-[#b4c5ff]"
                  : "text-[var(--sp-muted)] hover:bg-[var(--sp-hover)] hover:text-[var(--sp-text)]"
              }`}
            >
              <Icon name={item.icon} size={18} className={active === item.key ? "text-[#b4c5ff]" : ""} />
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="mt-auto space-y-2 border-t border-[var(--sp-border)] pt-6">
          <Link href="/#settings" className="flex items-center gap-3 rounded-lg px-3 py-2 text-[12px] font-medium text-[var(--sp-muted)] hover:bg-[var(--sp-hover)] hover:text-[var(--sp-text)]">
            <Icon name="settings" size={18} />
            Settings
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-[var(--sp-border)] bg-[var(--sp-bg)]/80 px-4 backdrop-blur-sm md:px-6">
          <span className="text-[20px] font-bold md:hidden">Panopteez</span>
          {subtitle ? (
            <p className="hidden truncate text-sm text-[var(--sp-muted)] md:block">
              {subtitle}
              <span className="ml-3 inline-flex items-center gap-1.5 text-xs">
                <span className={`h-1.5 w-1.5 rounded-full ${statusColor}`} />
                {statusLabel}
              </span>
            </p>
          ) : (
            <span className="hidden md:block" />
          )}
          <div className="flex items-center gap-2">
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 overflow-y-auto pb-16">{children}</main>
      </div>
    </div>
  );
}
