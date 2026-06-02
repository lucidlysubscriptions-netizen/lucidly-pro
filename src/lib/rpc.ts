// JSON-RPC transport + typed live-state loaders ported from the original SPA.

import type { Vault, VaultLiveData, Flows, VaultMetrics } from "../types";
import { SEL, TOPIC } from "../data/constants";
import { uint, word, addrOf, padAddr, padUint, decStr, isZeroHex } from "./format";

export async function rpc(
  url: string,
  method: string,
  params: unknown[] = [],
): Promise<string | { blockNumber: string }[] | any> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method, params }),
  });
  const j = await res.json();
  if (j.error) throw new Error(j.error.message || "rpc error");
  return j.result;
}

const call = (url: string, to: string, data: string): Promise<string> =>
  rpc(url, "eth_call", [{ to, data }, "latest"]) as Promise<string>;

export interface VaultReadResult {
  data: VaultLiveData;
  block: number;
}

/** Read the full live state for a single vault (overview/strategies/etc.). */
export async function readVault(v: Vault): Promise<VaultReadResult> {
  const c = v.contracts;
  const url = v.rpc;
  const blk = (await rpc(url, "eth_blockNumber")) as string;
  const [nameH, symH, decH, supH, rateH, asH, tPH, lockH, qPH, usdcH, rootH] = await Promise.all([
    call(url, c.vault, SEL.name),
    call(url, c.vault, SEL.symbol),
    call(url, c.vault, SEL.decimals),
    call(url, c.vault, SEL.totalSupply),
    call(url, c.accountant, SEL.getRate),
    call(url, c.accountant, SEL.accountantState),
    call(url, c.teller, SEL.isPaused),
    call(url, c.teller, SEL.shareLockPeriod),
    call(url, c.queue, SEL.isPaused),
    call(url, v.usdc, "0x70a08231" + padAddr(c.vault)),
    call(url, c.manager, "0x5ca58a99" + padAddr(v.strategist)),
  ]);
  const [ownerOwnsH, stratStratH, stratSolverH, solverSolverH] = await Promise.all([
    call(url, c.rolesAuthority, "0xea7ca276" + padAddr(v.owner) + padUint(8)),
    call(url, c.rolesAuthority, "0xea7ca276" + padAddr(v.strategist) + padUint(7)),
    call(url, c.rolesAuthority, "0xea7ca276" + padAddr(v.strategist) + padUint(12)),
    call(url, c.rolesAuthority, "0xea7ca276" + padAddr(c.redeemSolver) + padUint(12)),
  ]);
  const dec = Number(uint(decH));
  const supply = uint(supH);
  const rate = uint(rateH);
  const acc = {
    payout: addrOf(word(asH, 0)),
    highwater: uint(word(asH, 1)),
    feesOwed: uint(word(asH, 2)),
    exchangeRate: uint(word(asH, 4)),
    upper: Number(uint(word(asH, 5))),
    lower: Number(uint(word(asH, 6))),
    lastUpdate: Number(uint(word(asH, 7))),
    paused: uint(word(asH, 8)) !== 0n,
    minDelay: Number(uint(word(asH, 9))),
    platformFee: Number(uint(word(asH, 10))),
    perfFee: Number(uint(word(asH, 11))),
  };
  const data: VaultLiveData = {
    name: decStr(nameH),
    symbol: decStr(symH),
    decimals: dec,
    supply,
    rate,
    aum: (supply * rate) / 10n ** BigInt(dec),
    usdcBacking: uint(usdcH),
    acc,
    tellerPaused: uint(tPH) !== 0n,
    shareLock: Number(uint(lockH)),
    queuePaused: uint(qPH) !== 0n,
    root: rootH,
    rootSeeded: !isZeroHex(rootH),
    roles: {
      ownerOwns: uint(ownerOwnsH) !== 0n,
      stratStrat: uint(stratStratH) !== 0n,
      stratSolver: uint(stratSolverH) !== 0n,
      solverSolver: uint(solverSolverH) !== 0n,
    },
  };
  return { data, block: parseInt(blk, 16) };
}

/** Read event-flow counts since the vault's deploy block. */
export async function readFlows(v: Vault): Promise<Flows> {
  const c = v.contracts;
  const from = "0x" + v.deployBlock.toString(16);
  const url = v.rpc;
  try {
    const q = (addr: string, topic: string) =>
      rpc(url, "eth_getLogs", [
        { address: addr, topics: [topic], fromBlock: from, toBlock: "latest" },
      ]) as Promise<{ blockNumber: string }[]>;
    const [dep, wd, ru, rf] = await Promise.all([
      q(c.teller, TOPIC.deposit),
      q(c.teller, TOPIC.bulkWithdraw),
      q(c.queue, TOPIC.reqUpdated),
      q(c.queue, TOPIC.reqFulfilled),
    ]);
    return {
      ok: true,
      deposits: dep.length,
      withdrawals: wd.length,
      reqs: ru.length,
      fills: rf.length,
      recent: dep.slice(-5).reverse().map((l) => parseInt(l.blockNumber, 16)),
    };
  } catch (e) {
    return { ok: false, err: (e as Error).message };
  }
}

/** Read the compact per-vault summary for the Vaults home. */
export async function readVaultMetrics(v: Vault, wallet: string | null): Promise<VaultMetrics> {
  try {
    const url = v.rpc;
    const c = v.contracts;
    const [nameH, symH, decH, supH, rateH, asH, usdcH] = await Promise.all([
      call(url, c.vault, SEL.name),
      call(url, c.vault, SEL.symbol),
      call(url, c.vault, SEL.decimals),
      call(url, c.vault, SEL.totalSupply),
      call(url, c.accountant, SEL.getRate),
      call(url, c.accountant, SEL.accountantState),
      call(url, v.usdc, "0x70a08231" + padAddr(c.vault)),
    ]);
    const dec = Number(uint(decH));
    const supply = uint(supH);
    const rate = uint(rateH);
    const metrics: VaultMetrics = {
      ok: true,
      name: decStr(nameH),
      symbol: decStr(symH),
      decimals: dec,
      supply,
      rate,
      aum: (supply * rate) / 10n ** BigInt(dec),
      usdcBacking: uint(usdcH),
      paused: uint(word(asH, 8)) !== 0n,
    };
    if (wallet) {
      try {
        const bal = await call(url, c.vault, "0x70a08231" + padAddr(wallet));
        metrics.userShares = uint(bal);
      } catch {
        /* ignore per-wallet balance failure */
      }
    }
    return metrics;
  } catch (e) {
    return { ok: false, err: (e as Error).message };
  }
}

/** Look up a holder's open AtomicQueue request (Queue view). */
export async function readUserAtomicRequest(v: Vault, user: string) {
  const data = "0x433a8534" + padAddr(user) + padAddr(v.contracts.vault) + padAddr(v.usdc);
  const r = await call(v.rpc, v.contracts.queue, data);
  return {
    deadline: Number(uint(word(r, 0))),
    price: uint(word(r, 1)),
    amount: uint(word(r, 2)),
    inSolve: uint(word(r, 3)) !== 0n,
  };
}
