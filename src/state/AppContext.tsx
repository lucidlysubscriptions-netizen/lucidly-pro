import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Chain, Flows, Route, Vault, VaultLiveData } from "../types";
import { SUPPORTED_CHAINS } from "../data/chains";
import { INITIAL_VAULTS } from "../data/vaults";
import { readVault, readFlows, readVaultMetrics } from "../lib/rpc";
import { fmtUnits, short } from "../lib/format";

interface LiveState {
  loaded: boolean;
  error: string | null;
  block: number | null;
  data: VaultLiveData | null;
  flows: Flows | null;
  rpcUrl: string;
  lastRefresh: Date | null;
  liveText: string;
}

const EMPTY_LIVE: LiveState = {
  loaded: false,
  error: null,
  block: null,
  data: null,
  flows: null,
  rpcUrl: "",
  lastRefresh: null,
  liveText: "Lucidly Pro · no active vault",
};

interface AppContextValue {
  vaults: Vault[];
  activeVault: Vault | undefined;
  activeVaultId: string | undefined;
  wallet: string | null;
  route: Route;
  live: LiveState;
  customChains: Chain[];
  allChains: Chain[];
  vaultsLoaded: boolean;
  toastMsg: string | null;

  go: (r: Route) => void;
  enterVault: (id: string) => void;
  connectWallet: () => Promise<void>;
  refresh: () => void;
  loadAllVaults: () => void;
  setRpcUrl: (url: string) => void;
  addCustomChain: (chain: Chain) => void;
  toast: (msg: string) => void;
  totalTvlString: () => string;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [vaults, setVaults] = useState<Vault[]>(INITIAL_VAULTS);
  const [activeVaultId, setActiveVaultId] = useState<string | undefined>(INITIAL_VAULTS[0]?.id);
  const [wallet, setWallet] = useState<string | null>(null);
  const [route, setRoute] = useState<Route>("vaults");
  const [live, setLive] = useState<LiveState>(EMPTY_LIVE);
  const [customChains, setCustomChains] = useState<Chain[]>([]);
  const [vaultsLoaded, setVaultsLoaded] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<number>();

  const activeVault = useMemo(
    () => vaults.find((v) => v.id === activeVaultId),
    [vaults, activeVaultId],
  );
  const allChains = useMemo(() => [...SUPPORTED_CHAINS, ...customChains], [customChains]);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 2800);
  }, []);

  const totalTvlString = useCallback(() => {
    let total = 0n;
    let decRef = 6;
    for (const v of vaults) {
      if (v.metrics?.ok) {
        total += v.metrics.aum;
        decRef = v.metrics.decimals;
      }
    }
    return fmtUnits(total, decRef, 2);
  }, [vaults]);

  const loadAllVaults = useCallback(() => {
    if (vaultsLoaded) return;
    setVaultsLoaded(true);
    let cancelled = false;
    (async () => {
      const updated = await Promise.all(
        vaults.map(async (v) => {
          if (v.metrics) return v;
          const metrics = await readVaultMetrics(v, wallet);
          return { ...v, metrics };
        }),
      );
      if (!cancelled) setVaults(updated);
    })();
    return () => {
      cancelled = true;
    };
  }, [vaults, wallet, vaultsLoaded]);

  const loadVault = useCallback(
    async (vault: Vault) => {
      setLive((s) => ({ ...s, loaded: false, error: null, liveText: "connecting…", rpcUrl: vault.rpc }));
      try {
        const { data, block } = await readVault(vault);
        setLive((s) => ({
          ...s,
          data,
          block,
          loaded: true,
          error: null,
          lastRefresh: new Date(),
          liveText: "LIVE · block " + block.toLocaleString(),
        }));
        const flows = await readFlows(vault);
        setLive((s) => ({ ...s, flows }));
      } catch (e) {
        setLive((s) => ({ ...s, error: (e as Error).message, liveText: "RPC error" }));
      }
    },
    [],
  );

  const go = useCallback((r: Route) => setRoute(r), []);

  const enterVault = useCallback(
    (id: string) => {
      const v = vaults.find((x) => x.id === id);
      if (!v) return;
      setActiveVaultId(id);
      setLive({ ...EMPTY_LIVE, rpcUrl: v.rpc });
      setRoute("overview");
      void loadVault(v);
    },
    [vaults, loadVault],
  );

  const refresh = useCallback(() => {
    setVaults((vs) => vs.map((v) => ({ ...v, metrics: undefined })));
    setVaultsLoaded(false);
    const perVaultRoutes: Route[] = ["overview", "strategies", "queue", "monitor", "settings"];
    if (activeVault && perVaultRoutes.includes(route)) {
      void loadVault(activeVault);
    }
  }, [activeVault, route, loadVault]);

  const setRpcUrl = useCallback(
    (url: string) => {
      if (!url || !activeVault) return;
      const updated = { ...activeVault, rpc: url };
      setVaults((vs) => vs.map((v) => (v.id === updated.id ? updated : v)));
      setLive((s) => ({ ...s, rpcUrl: url, loaded: false, error: null }));
      void loadVault(updated);
    },
    [activeVault, loadVault],
  );

  const addCustomChain = useCallback((chain: Chain) => {
    setCustomChains((cs) => [...cs, chain]);
  }, []);

  const connectWallet = useCallback(async () => {
    const reset = () => {
      setVaults((vs) => vs.map((v) => ({ ...v, metrics: undefined })));
      setVaultsLoaded(false);
    };
    if (!window.ethereum) {
      const mock = "0x" + Math.random().toString(16).slice(2, 42).padEnd(40, "0");
      setWallet(mock);
      toast("Connected mock wallet (no injected provider). Use a wallet-connected build to see real positions.");
      reset();
      return;
    }
    try {
      const acc = await window.ethereum.request({ method: "eth_requestAccounts" });
      setWallet(acc[0]);
      toast("Connected " + short(acc[0]));
      reset();
    } catch {
      toast("Wallet connection rejected.");
    }
  }, [toast]);

  const value: AppContextValue = {
    vaults,
    activeVault,
    activeVaultId,
    wallet,
    route,
    live,
    customChains,
    allChains,
    vaultsLoaded,
    toastMsg,
    go,
    enterVault,
    connectWallet,
    refresh,
    loadAllVaults,
    setRpcUrl,
    addCustomChain,
    toast,
    totalTvlString,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
