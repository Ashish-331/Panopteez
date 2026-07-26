import Icon from "./Icon";

const eventStyle = {
  CRIT: "bg-error text-error",
  WARN: "bg-tertiary text-tertiary",
  INFO: "bg-primary text-primary",
  SYS: "bg-on-surface-variant text-on-surface-variant",
};

export default function EventStream({ events }) {
  return (
    <section id="telemetry-stream" className="min-h-[320px] rounded bg-surface">
      <div className="flex items-center justify-between border-b border-outline-variant px-4 py-3">
        <h2 className="font-mono text-[12px] font-bold uppercase tracking-wide">Event stream</h2>
        <button
          type="button"
          aria-label="Filter event stream"
          className="text-on-surface-variant transition hover:text-on-surface"
        >
          <Icon name="filter_alt" size={16} />
        </button>
      </div>
      <div className="relative p-4">
        {events.length > 0 && (
          <span className="absolute bottom-4 left-[23px] top-4 w-px bg-outline-variant/60" />
        )}
        <div className="space-y-5 font-mono">
          {events.map((event, index) => {
            const [dot, text] = eventStyle[event.level] || eventStyle.SYS;
            return (
              <article
                key={`${event.host}-${event.time}-${index}`}
                className={`relative pl-7 ${event.level === "SYS" ? "opacity-60" : ""}`}
              >
                <span
                  className={`absolute left-0 top-1 z-10 h-2.5 w-2.5 rounded-full ring-4 ring-surface ${dot}`}
                />
                <div className="mb-1 flex justify-between text-[10px] text-on-surface-variant">
                  <time>{event.time}</time>
                  <span className={`font-bold ${text}`}>{event.level}</span>
                </div>
                <p className="text-[12px] font-bold text-on-surface">{event.host}</p>
                <p className="mt-1 text-[11px] leading-snug text-on-surface-variant">
                  {event.message}
                </p>
              </article>
            );
          })}
        </div>
        {events.length === 0 && (
          <p className="py-12 text-center font-mono text-[11px] text-on-surface-variant">
            No live events yet.
          </p>
        )}
      </div>
    </section>
  );
}
