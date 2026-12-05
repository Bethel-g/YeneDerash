export function NotificationBell({ count, href, label }: { count: number; href: string; label: string }) {
  return (
    <a
      href={href}
      className="relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-border bg-white text-ink hover:bg-[#FAF8FC]"
      aria-label={count > 0 ? `${label}, ${count} unread` : label}
      title={count > 0 ? `${label}, ${count} unread` : label}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </svg>
      {count > 0 && (
        <span aria-hidden="true" className="absolute -right-1 -top-1 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-emergency px-1 text-[11px] font-bold leading-none text-white">
          {count > 9 ? "9+" : count}
        </span>
      )}
    </a>
  );
}
