import type { Alert, VaultLiveData } from "../types";
import { fmtUnits } from "./format";

/** Derive the live alert list from decoded vault state. */
export function computeAlerts(d: VaultLiveData, baseAsset: string): Alert[] {
  const a: Alert[] = [];
  const now = Math.floor(Date.now() / 1000);
  if (d.acc.paused)
    a.push({ level: "critical", code: "ACCOUNTANT_PAUSED", msg: "Accountant is paused. NAV updates halted." });
  if (d.tellerPaused)
    a.push({ level: "critical", code: "TELLER_PAUSED", msg: "Teller is paused. Deposits/withdrawals halted." });
  if (d.queuePaused) a.push({ level: "warn", code: "QUEUE_PAUSED", msg: "AtomicQueue is paused." });
  const age = now - d.acc.lastUpdate;
  if (d.acc.lastUpdate > 0 && age > 7 * 24 * 3600)
    a.push({ level: "warn", code: "RATE_STALE", msg: `NAV last updated ${Math.floor(age / 3600)}h ago (> 168h).` });
  if (!d.rootSeeded)
    a.push({ level: "info", code: "ROOT_EMPTY", msg: "No strategies whitelisted (manage root is empty)." });
  if (d.acc.feesOwed > 0n)
    a.push({
      level: "info",
      code: "FEES_OWED",
      msg: `Accrued fees owed: ${fmtUnits(d.acc.feesOwed, d.decimals, 2)} ${baseAsset}.`,
    });
  if (!a.length) a.push({ level: "info", code: "OK", msg: "No alerts. All systems live, NAV fresh." });
  return a;
}
