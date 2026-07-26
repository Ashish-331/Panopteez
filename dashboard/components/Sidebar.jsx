import Image from "next/image";
import Link from "next/link";
import Icon from "./Icon";

const navItems = [
  { label: "Dashboard", icon: "space_dashboard", href: "#dashboard", active: true },
  { label: "Hosts", icon: "dns", href: "#host-infrastructure" },
  { label: "Alerts", icon: "notifications_active", href: "/alerts", badgeKey: "alerts" },
  { label: "Metrics", icon: "monitoring", href: "#metrics" },
  { label: "Events", icon: "list_alt", href: "#events" },
  { label: "Settings", icon: "settings", href: "#settings" },
];

export default function Sidebar({ apiOnline, alertCount = 0 }) {
  const items = navItems.map((item) =>
    item.badgeKey === "alerts" && alertCount > 0
      ? { ...item, badge: String(alertCount) }
      : item,
  );

  return (
    <aside className="fixed inset-y-0 left-0 z-50 hidden w-52 shrink-0 flex-col border-r border-outline-variant bg-surface-container-low md:flex md:flex-col">
      <div className="flex items-center gap-2.5 border-b border-outline-variant/60 px-4 py-4">
        <Image
          src="/brand/panopteez-mark.png"
          alt=""
          width={28}
          height={28}
          priority
          className="h-7 w-7 shrink-0 rounded-sm object-cover"
        />
        <span className="truncate text-[15px] font-semibold text-on-surface">
          Panopteez
        </span>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 py-3">
        {items.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] transition-colors ${
              item.active
                ? "bg-surface-container-high font-medium text-on-surface"
                : "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
            }`}
          >
            <Icon
              name={item.icon}
              size={17}
              className={item.active ? "text-primary" : "text-on-surface-variant"}
            />
            <span className="truncate">{item.label}</span>
            {item.badge && (
              <span className="ml-auto rounded bg-error/15 px-1.5 py-0.5 text-[10px] font-medium text-error">
                {item.badge}
              </span>
            )}
          </Link>
        ))}
      </nav>

      <div className="border-t border-outline-variant/60 px-4 py-3">
        <div className="flex items-center gap-2 text-[11px] text-on-surface-variant">
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${apiOnline ? "bg-status-ok status-pulse" : "bg-status-warn"}`}
          />
          <span>{apiOnline ? "Connected" : "Offline"}</span>
        </div>
      </div>
    </aside>
  );
}
