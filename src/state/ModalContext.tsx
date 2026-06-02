import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

interface ModalContextValue {
  createOpen: boolean;
  /** Strategy ids to preselect when the wizard opens (null = leave as-is). */
  createPreselect: string[] | null;
  requestOpen: boolean;
  consoleOpen: boolean;
  consolePrefill: string;

  openCreate: (preselectIds?: string[]) => void;
  closeCreate: () => void;
  openRequest: () => void;
  closeRequest: () => void;
  openConsole: (prefill?: string) => void;
  closeConsole: () => void;
}

const ModalContext = createContext<ModalContextValue | null>(null);

export function ModalProvider({ children }: { children: ReactNode }) {
  const [createOpen, setCreateOpen] = useState(false);
  const [createPreselect, setCreatePreselect] = useState<string[] | null>(null);
  const [requestOpen, setRequestOpen] = useState(false);
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [consolePrefill, setConsolePrefill] = useState("");

  const openCreate = useCallback((preselectIds?: string[]) => {
    setCreatePreselect(preselectIds ?? null);
    setCreateOpen(true);
  }, []);
  const closeCreate = useCallback(() => setCreateOpen(false), []);
  const openRequest = useCallback(() => setRequestOpen(true), []);
  const closeRequest = useCallback(() => setRequestOpen(false), []);
  const openConsole = useCallback((prefill?: string) => {
    setConsolePrefill(prefill ?? "");
    setConsoleOpen(true);
  }, []);
  const closeConsole = useCallback(() => setConsoleOpen(false), []);

  const value: ModalContextValue = {
    createOpen,
    createPreselect,
    requestOpen,
    consoleOpen,
    consolePrefill,
    openCreate,
    closeCreate,
    openRequest,
    closeRequest,
    openConsole,
    closeConsole,
  };

  return <ModalContext.Provider value={value}>{children}</ModalContext.Provider>;
}

export function useModals(): ModalContextValue {
  const ctx = useContext(ModalContext);
  if (!ctx) throw new Error("useModals must be used within ModalProvider");
  return ctx;
}
