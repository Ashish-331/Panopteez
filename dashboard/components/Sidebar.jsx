"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "./Icon";

export const NAV_ITEMS = [
  { label: "Dashboard", icon: "space_dashboard", href: "/", key: "dashboard", exact: true },
  { label: "Hosts", icon: "dns", href: "/#host-infrastructure", key: "hosts" },
  { label: "Alerts", icon: "notifications_active", href: "/alerts", key: "alerts", badgeKey: "alerts" },
  { label: "Metrics", icon: "monitoring", href: "/metrics", key: "metrics" },
  { label: "Activity", icon: "history", href: "/activity", key: "activity" },
  { label: "Settings", icon: "settings", href: "/settings", key: "settings" },
];

function resolveActiveKey(pathname, hash) {
  if (pathname.startsWith("/activity")) return "activity";
  if (pathname.startsWith("/hosts")) return "hosts";
  if (pathname.startsWith("/alerts")) return "alerts";
  if (pathname.startsWith("/metrics")) return "metrics";
  if (pathname.startsWith("/settings")) return "settings";

  if (pathname === "/") {
    if (hash === "#host-infrastructure") return "hosts";
    if (hash === "#activity") return "activity";
    if (hash === "#settings") return "settings";
    if (hash === "#metrics") return "metrics";
    return "dashboard";
  }

  return "dashboard";
}

function clearHash(setHash) {
  if (typeof window !== "undefined" && window.location.hash) {
    window.history.replaceState(null, "", window.location.pathname);
  }
  setHash("");
}

export default function Sidebar({ apiOnline, alertCount = 0 }) {
  const pathname = usePathname();
  const [hash, setHash] = useState("");

  const resetHash = useCallback(() => clearHash(setHash), []);

  useEffect(() => {
    const syncHash = () => setHash(window.location.hash);

    if (pathname !== "/") {
      setHash("");
    } else {
      syncHash();
    }

    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, [pathname]);

  const activeKey = resolveActiveKey(pathname, hash);

  const items = NAV_ITEMS.map((item) => {
    const withBadge =
      item.badgeKey === "alerts" && alertCount > 0
        ? { ...item, badge: String(alertCount) }
        : item;
    return { ...withBadge, active: item.key === activeKey };
  });

  return (
    <aside className="fixed inset-y-0 left-0 z-50 hidden w-52 shrink-0 flex-col border-r border-outline-variant bg-surface-container-low md:flex md:flex-col">
      <div className="flex items-center gap-2.5 border-b border-outline-variant/60 px-4 py-4">
        <Link href="/" onClick={resetHash} className="flex min-w-0 items-center gap-2.5">
          <Image
            src="/brand/panopteez-mark.png"
            alt=""
            width={28}
            height={28}
            priority
            className="h-7 w-7 shrink-0 rounded-sm object-cover"
          />
          <span className="truncate text-[15px] font-semibold text-on-surface">Panopteez</span>
        </Link>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 py-3">
        {items.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            onClick={item.key === "dashboard" ? resetHash : undefined}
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
