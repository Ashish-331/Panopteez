"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import Reveal from "../motion/Reveal";
import Icon from "../Icon";
import { springSoft } from "@/lib/motion";
import { HISTORY_LIMIT, POLL_INTERVAL_MS } from "@/lib/telemetry";
import {
  NAV_GROUPS,
  buildFleetStats,
  buildRecentChanges,
  filterNavGroups,
  formatSettingsTime,
} from "@/utils/settings";
import { formatRelativeTime } from "@/utils/time";

function NavLink({ href, label, active }) {
  return (
    <a
      href={href}
      className={`flex items-center rounded px-4 py-1.5 text-sm transition-all ${
        active
          ? "font-semibold text-primary"
          : "text-on-surface-variant hover:text-on-surface"
      }`}
    >
      {label}
    </a>
  );
}

function TelemetryCard({ icon, title, sampling, aggregation, retention, live }) {
  return (
    <Reveal>
    <div className="rounded-xl border border-outline-variant/10 bg-surface-container-lowest p-6">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Icon name={icon} size={20} className="text-primary" />
          <span className="text-lg font-medium">{title}</span>
        </div>
        {live && (
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-status-ok" />
            <span className="text-xs font-medium uppercase tracking-wider text-status-ok">Live</span>
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 gap-y-6 gap-x-12 md:grid-cols-4">
        <div>
          <div className="mb-1 text-xs text-outline">Sampling</div>
          <div className="font-mono text-sm">{sampling}</div>
        </div>
        <div>
          <div className="mb-1 text-xs text-outline">Aggregation</div>
          <div className="font-mono text-sm">{aggregation}</div>
        </div>
        <div>
          <div className="mb-1 text-xs text-outline">Retention</div>
          <div className="font-mono text-sm">{retention}</div>
        </div>
        <div>
          <div className="mb-1 text-xs text-outline">Buffer</div>
          <div className="font-mono text-sm">{HISTORY_LIMIT} samples</div>
        </div>
      </div>
    </div>
    </Reveal>
  );
}

function IntegrationRow({ name, status, lastSync, latency, iconBg, iconLabel }) {
  const active = status === "Active";

  return (
    <tr className="transition-colors hover:bg-surface-container-low">
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-6 w-6 items-center justify-center rounded text-[10px] font-bold ${iconBg}`}
          >
            {iconLabel}
          </div>
          <span className="font-bold">{name}</span>
        </div>
      </td>
      <td className="px-6 py-4">
        <span
          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
            active
              ? "border-status-ok/20 bg-status-ok/10 text-status-ok"
              : "border-outline-variant/30 bg-surface-container-high text-outline"
          }`}
        >
          {status}
        </span>
      </td>
      <td className="px-6 py-4 font-mono text-xs">{lastSync}</td>
      <td className="px-6 py-4 font-mono text-xs text-outline">{latency}</td>
    </tr>
  );
}

export default function SettingsContent({
  hosts,
  history,
  lastUpdated,
  error,
  latencyMs,
}) {
  const [search, setSearch] = useState("");
  const [activeSection, setActiveSection] = useState("workspace");

  const fleet = useMemo(() => buildFleetStats(hosts), [hosts]);
  const recentChanges = useMemo(() => buildRecentChanges(history), [history]);
  const navGroups = useMemo(() => filterNavGroups(NAV_GROUPS, search), [search]);

  const telemetryHealthy = Boolean(lastUpdated && !error);
  const samplingLabel = `${POLL_INTERVAL_MS / 1000}s`;
  const configVersion = `v${Math.max(1, Math.floor(history.length / 10))}`;

  useEffect(() => {
    const sections = document.querySelectorAll("[data-settings-section]");
    if (!sections.length) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { threshold: 0.3, rootMargin: "-20% 0px -55% 0px" },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-24 pt-8 md:px-8">
      <Reveal>
      <div className="mb-8 flex flex-col gap-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h1 className="text-[30px] font-semibold tracking-tight text-on-surface">Settings</h1>
            <p className="mt-1 text-sm text-on-surface-variant">
              Infrastructure parameters and system policies.
            </p>
          </div>
          <div className="relative">
            <Icon
              name="search"
              size={18}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-outline"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search settings..."
              className="w-full rounded-none border-0 border-b border-outline-variant bg-transparent py-2 pl-10 pr-4 text-sm outline-none transition-all focus:border-primary lg:w-80"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-outline-variant/10 py-4">
          <div className="flex flex-wrap gap-8 md:gap-12">
            <div>
              <div className="mb-1 text-xs text-outline">Workspace</div>
              <div className="text-lg font-medium">Production</div>
            </div>
            <div>
              <div className="mb-1 text-xs text-outline">Configuration Version</div>
              <div className="font-mono text-lg font-medium">{configVersion}</div>
            </div>
            <div>
              <div className="mb-1 text-xs text-outline">Telemetry</div>
              <div
                className={`flex items-center gap-2 text-lg font-medium ${
                  telemetryHealthy ? "text-status-ok" : "text-error"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    telemetryHealthy ? "bg-status-ok" : "bg-error"
                  }`}
                />
                {telemetryHealthy ? "Healthy" : "Unavailable"}
              </div>
            </div>
            <div>
              <div className="mb-1 text-xs text-outline">Fleet</div>
              <div className="text-lg font-medium">
                {fleet.connected}/{fleet.total || 0} Connected
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="mb-1 text-xs text-outline">Last Sync</div>
            <div className="text-sm">
              {lastUpdated ? formatRelativeTime(lastUpdated) : "—"}
              {latencyMs !== null && (
                <span className="ml-2 font-mono text-xs text-outline">{latencyMs}ms</span>
              )}
            </div>
          </div>
        </div>
      </div>
      </Reveal>

      <div className="grid grid-cols-12 gap-8 lg:gap-12">
        <nav className="col-span-12 flex h-fit flex-col gap-6 lg:sticky lg:top-24 lg:col-span-3">
          {navGroups.map((group, groupIndex) => (
            <div key={group.label} className={groupIndex > 0 ? "border-t border-outline-variant/30 pt-4" : ""}>
              <div className="mb-2 px-4 text-[10px] font-bold uppercase tracking-widest text-outline">
                {group.label}
              </div>
              <div className="flex flex-col gap-1">
                {group.items.map((item) => (
                  <NavLink
                    key={item.id}
                    href={`#${item.id}`}
                    label={item.label}
                    active={activeSection === item.id}
                  />
                ))}
              </div>
            </div>
          ))}
          {!navGroups.length && (
            <p className="px-4 text-sm text-on-surface-variant">No settings match your search.</p>
          )}
        </nav>

        <div className="col-span-12 flex flex-col gap-16 pb-16 lg:col-span-9">
          <section
            id="workspace"
            data-settings-section
            className="scroll-mt-24 opacity-80 transition-opacity hover:opacity-100"
          >
            <Reveal>
            <h2 className="mb-8 text-lg font-medium text-on-surface">Workspace Identity</h2>
            <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-12">
              <div className="space-y-6">
                <div>
                  <div className="mb-2 text-xs text-outline">Display Name</div>
                  <div className="text-sm">Phoenix Infrastructure</div>
                </div>
                <div>
                  <div className="mb-2 text-xs text-outline">Workspace Slug</div>
                  <div className="font-mono text-sm">phoenix.local/production</div>
                </div>
              </div>
              <div className="flex items-center gap-6 rounded-xl border border-outline-variant/10 bg-surface-container-lowest p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                  <Icon name="image" size={24} className="text-primary" />
                </div>
                <div>
                  <div className="text-sm font-medium">Workspace Logo</div>
                  <p className="mt-1 text-xs text-outline">Default branding</p>
                </div>
              </div>
            </div>
            </Reveal>
          </section>

          <section id="telemetry" data-settings-section className="scroll-mt-24">
            <Reveal>
            <div className="mb-6 flex flex-col justify-between gap-4 border-b border-primary/20 pb-2 md:flex-row md:items-end">
              <div>
                <h2 className="text-lg font-medium text-on-surface">Telemetry Precision</h2>
                <p className="mt-1 text-sm text-outline">
                  Data collection granularity across the infrastructure.
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-outline-variant/20 bg-surface-container-low px-3 py-1.5 text-xs font-medium text-primary">
                Balanced
              </div>
            </div>
            <div className="space-y-4">
              <TelemetryCard
                icon="speed"
                title="CPU Utilization"
                sampling={samplingLabel}
                aggregation="Average, P99"
                retention={`${Math.round((HISTORY_LIMIT * POLL_INTERVAL_MS) / 60000)} min`}
                live={telemetryHealthy}
              />
              <TelemetryCard
                icon="memory"
                title="Memory & Swap"
                sampling={samplingLabel}
                aggregation="Current"
                retention={`${Math.round((HISTORY_LIMIT * POLL_INTERVAL_MS) / 60000)} min`}
                live={telemetryHealthy}
              />
            </div>
            </Reveal>
          </section>

          <section id="agents" data-settings-section className="scroll-mt-24">
            <Reveal>
            <h2 className="mb-6 border-b border-outline-variant/20 pb-2 text-sm font-bold uppercase tracking-widest text-outline">
              Fleet Management
            </h2>
            <div className="space-y-8">
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                <div className="rounded-lg border border-outline-variant/10 bg-surface-container-lowest p-4">
                  <div className="mb-1 text-xs text-outline">Connected</div>
                  <div className="text-2xl font-medium">{fleet.connected}</div>
                </div>
                <div className="rounded-lg border border-outline-variant/10 bg-surface-container-lowest p-4">
                  <div className="mb-1 text-xs text-outline text-primary">Updating</div>
                  <div className="text-2xl font-medium text-primary">{fleet.updating}</div>
                </div>
                <div className="rounded-lg border border-outline-variant/10 bg-surface-container-lowest p-4">
                  <div className="mb-1 text-xs text-outline text-tertiary">Outdated</div>
                  <div className="text-2xl font-medium text-tertiary">{fleet.outdated}</div>
                </div>
                <div className="rounded-lg border border-outline-variant/10 bg-surface-container-lowest p-4">
                  <div className="mb-1 text-xs text-outline text-error">Offline</div>
                  <div className="text-2xl font-medium text-error">{fleet.offline}</div>
                </div>
              </div>

              <div className="rounded-xl border border-outline-variant/10 bg-surface-container-lowest p-6">
                <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-start">
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 sm:gap-12">
                    <div>
                      <div className="mb-1 text-xs text-outline">Poll Interval</div>
                      <div className="font-mono text-sm">{samplingLabel}</div>
                    </div>
                    <div>
                      <div className="mb-1 text-xs text-outline">History Buffer</div>
                      <div className="font-mono text-sm text-primary">{HISTORY_LIMIT} samples</div>
                    </div>
                    <div>
                      <div className="mb-1 text-xs text-outline">Update Ring</div>
                      <div className="text-sm">Stable</div>
                    </div>
                  </div>
                  <div className="text-left md:text-right">
                    <div className="mb-1 text-xs text-outline">Coverage</div>
                    <div className="text-sm font-medium text-primary">
                      {fleet.total ? `${Math.round((fleet.connected / fleet.total) * 100)}% online` : "No agents"}
                    </div>
                  </div>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container">
                  <motion.div
                    className="h-full rounded-full bg-primary"
                    initial={{ width: 0 }}
                    animate={{
                      width: fleet.total ? `${(fleet.connected / fleet.total) * 100}%` : "0%",
                    }}
                    transition={{ ...springSoft, delay: 0.2 }}
                  />
                </div>
              </div>
            </div>
            </Reveal>
          </section>

          <section id="integrations" data-settings-section className="scroll-mt-24">
            <Reveal>
            <h2 className="mb-6 border-b border-outline-variant/20 pb-2 text-sm font-bold uppercase tracking-widest text-outline">
              Integrations
            </h2>
            <div className="overflow-hidden rounded-lg border border-outline-variant/20">
              <table className="w-full text-left text-sm">
                <thead className="bg-surface-container text-[10px] font-bold uppercase tracking-wider text-outline">
                  <tr>
                    <th className="px-6 py-3">Provider</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3">Last Sync</th>
                    <th className="px-6 py-3">Latency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/20">
                  <IntegrationRow
                    name="Spine API"
                    status={telemetryHealthy ? "Active" : "Disconnected"}
                    lastSync={lastUpdated ? formatRelativeTime(lastUpdated) : "—"}
                    latency={latencyMs !== null ? `${latencyMs}ms` : "—"}
                    iconBg="bg-primary/20 text-primary"
                    iconLabel="SP"
                  />
                  <IntegrationRow
                    name="Brain Agents"
                    status={fleet.connected > 0 ? "Active" : "Disconnected"}
                    lastSync={lastUpdated ? formatRelativeTime(lastUpdated) : "—"}
                    latency="—"
                    iconBg="bg-tertiary/20 text-tertiary"
                    iconLabel="BR"
                  />
                  <IntegrationRow
                    name="Prometheus"
                    status="Disconnected"
                    lastSync="—"
                    latency="—"
                    iconBg="bg-[#e6522c]/20 text-[#e6522c]"
                    iconLabel="PR"
                  />
                </tbody>
              </table>
            </div>
            </Reveal>
          </section>

          <section id="advanced" data-settings-section className="scroll-mt-24">
            <Reveal>
            <details className="group overflow-hidden rounded-lg border border-error/20 bg-error/5">
              <summary className="flex cursor-pointer list-none items-center justify-between p-4 transition-colors hover:bg-error/10">
                <div className="flex items-center gap-3">
                  <Icon name="warning" size={20} className="text-error" />
                  <span className="text-sm font-bold uppercase tracking-widest text-error">
                    Manage Destructive Actions
                  </span>
                </div>
                <Icon
                  name="expand_more"
                  size={20}
                  className="transition-transform group-open:rotate-180"
                />
              </summary>
              <div className="space-y-6 border-t border-error/20 p-6">
                <div>
                  <h3 className="mb-1 text-sm font-bold text-on-surface">Delete Workspace</h3>
                  <p className="text-xs text-outline">
                    Permanently remove all infrastructure telemetry, agent tokens, and team
                    configurations. This action cannot be undone.
                  </p>
                </div>
                <div className="border-t border-error/10 pt-6">
                  <h3 className="mb-1 text-sm font-bold text-on-surface">Transfer Ownership</h3>
                  <p className="text-xs text-outline">
                    Assign administrative control to another verified SRE user.
                  </p>
                </div>
              </div>
            </details>
            </Reveal>
          </section>

          <section id="audit" data-settings-section className="scroll-mt-24">
            <Reveal>
            <h2 className="mb-4 text-[10px] font-bold uppercase tracking-widest text-outline">
              Recent Changes
            </h2>
            <div className="space-y-2">
              {recentChanges.length ? (
                recentChanges.map((change) => (
                  <div
                    key={change.id}
                    className="flex items-center justify-between rounded-lg border border-outline-variant/10 bg-surface-container-lowest p-4"
                  >
                    <div className="min-w-0">
                      <div className="text-sm">
                        <span className="font-medium">{change.actor}</span> {change.action}
                      </div>
                      <div className="mt-0.5 text-xs text-outline">{change.detail}</div>
                    </div>
                    <span className="shrink-0 font-mono text-xs text-outline">
                      {formatSettingsTime(change.time)}
                    </span>
                  </div>
                ))
              ) : (
                <p className="rounded-lg border border-outline-variant/10 bg-surface-container-lowest p-4 text-sm text-on-surface-variant">
                  No configuration changes recorded yet.
                </p>
              )}
            </div>
            </Reveal>
          </section>
        </div>
      </div>
    </div>
  );
}
