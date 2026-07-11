import clsx from "clsx";
import { CrmStatus } from "@/lib/types";

const STYLES: Record<string, string> = {
  GOOD_LEAD_FOLLOW_UP: "bg-signal-amber/15 text-signal-amber border-signal-amber/30",
  DID_NOT_CONNECT: "bg-signal-blue/15 text-signal-blue border-signal-blue/30",
  BAD_LEAD: "bg-signal-red/15 text-signal-red border-signal-red/30",
  SALE_DONE: "bg-signal-green/15 text-signal-green border-signal-green/30",
};

const LABELS: Record<string, string> = {
  GOOD_LEAD_FOLLOW_UP: "Follow up",
  DID_NOT_CONNECT: "Did not connect",
  BAD_LEAD: "Bad lead",
  SALE_DONE: "Sale done",
};

export function StatusBadge({ status }: { status: CrmStatus | "" }) {
  if (!status) {
    return <span className="text-xs text-ink/40">— unset —</span>;
  }
  return (
    <span
      className={clsx(
        "inline-block rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        STYLES[status]
      )}
    >
      {LABELS[status] ?? status}
    </span>
  );
}