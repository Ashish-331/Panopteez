"use client";

import Link from "next/link";
import { motion } from "motion/react";
import Icon from "./Icon";
import ThemeToggle from "./ThemeToggle";
import { fadeIn, springSnappy, tapScale } from "@/lib/motion";

export default function Header({
  query,
  onQueryChange,
  onRefresh,
  isRefreshing,
  showSearch = true,
}) {
  return (
    <motion.header
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...springSnappy, delay: 0.08 }}
      className="fixed inset-x-0 top-0 z-40 border-b border-outline-variant bg-background/90 backdrop-blur-md md:left-52"
    >
      <div className="grid h-12 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 sm:px-4">
        {showSearch ? (
          <motion.label
            className="relative block min-w-0"
            variants={fadeIn}
            initial="hidden"
            animate="visible"
            transition={{ ...springSnappy, delay: 0.14 }}
          >
            <Icon
              name="search"
              size={16}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
            />
            <input
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder="Search hosts"
              aria-label="Search hosts"
              className="h-8 w-full rounded border border-outline-variant bg-surface-container pl-8 pr-3 text-[12px] text-on-surface outline-none transition-shadow focus:border-primary focus:ring-1 focus:ring-primary placeholder:text-on-surface-variant/60"
            />
          </motion.label>
        ) : (
          <div className="min-w-0" />
        )}

        <motion.div
          className="flex items-center gap-1"
          initial={{ opacity: 0, x: 8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ ...springSnappy, delay: 0.16 }}
        >
          <motion.button
            type="button"
            aria-label="Refresh"
            onClick={onRefresh}
            disabled={isRefreshing}
            whileHover={{ scale: 1.06 }}
            whileTap={tapScale}
            className="flex h-8 w-8 items-center justify-center rounded text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface disabled:opacity-50"
          >
            <Icon
              name={isRefreshing ? "progress_activity" : "refresh"}
              size={17}
              className={isRefreshing ? "animate-spin text-primary" : ""}
            />
          </motion.button>

          <motion.div whileHover={{ scale: 1.06 }} whileTap={tapScale}>
            <Link
              href="/alerts"
              aria-label="Alerts"
              className="relative flex h-8 w-8 items-center justify-center rounded text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
            >
              <Icon name="notifications" size={17} />
            </Link>
          </motion.div>

          <ThemeToggle className="flex h-8 w-8 items-center justify-center text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface" />

          <motion.div
            whileHover={{ scale: 1.05 }}
            className="ml-1 flex h-8 w-8 items-center justify-center rounded border border-outline-variant bg-surface-container text-[10px] font-semibold text-primary"
          >
            AU
          </motion.div>
        </motion.div>
      </div>
    </motion.header>
  );
}
