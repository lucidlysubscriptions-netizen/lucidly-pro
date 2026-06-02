// Pure formatting + hex-decode helpers ported from the original SPA.

export const uint = (h: string): bigint => BigInt(h);

export const word = (hex: string, i: number): string => {
  const h = hex.replace(/^0x/, "");
  return "0x" + h.slice(i * 64, i * 64 + 64);
};

export const addrOf = (h: string): string => "0x" + h.replace(/^0x/, "").slice(24);

export const padAddr = (a: string): string =>
  a.toLowerCase().replace(/^0x/, "").padStart(64, "0");

export const padUint = (n: number | bigint): string =>
  BigInt(n).toString(16).padStart(64, "0");

/** Decode an ABI-encoded string return value. */
export function decStr(hex: string): string {
  const h = hex.replace(/^0x/, "");
  if (h.length < 128) return "";
  const len = parseInt(h.slice(64, 128), 16);
  const d = h.slice(128, 128 + len * 2);
  try {
    return decodeURIComponent((d.match(/.{1,2}/g) || []).map((b) => "%" + b).join(""));
  } catch {
    return "";
  }
}

/** Format a bigint with `dec` decimals into a grouped, trimmed string. */
export function fmtUnits(value: bigint | string | number, dec: number, maxFrac = 4): string {
  let v = BigInt(value);
  const neg = v < 0n;
  if (neg) v = -v;
  const base = 10n ** BigInt(dec);
  const w = v / base;
  const f = (v % base)
    .toString()
    .padStart(dec, "0")
    .slice(0, maxFrac)
    .replace(/0+$/, "");
  return (
    (neg ? "-" : "") +
    w.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",") +
    (f ? "." + f : "")
  );
}

export const short = (a?: string): string => (a ? a.slice(0, 6) + "…" + a.slice(-4) : "");

export const isZeroHex = (h: string): boolean => /^0x0*$/.test(h);
