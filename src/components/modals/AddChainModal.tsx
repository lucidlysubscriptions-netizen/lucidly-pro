import { useState } from "react";
import type { Chain } from "../../types";
import { useApp } from "../../state/AppContext";
import { ModalBackdrop } from "./ModalBackdrop";

interface Props {
  open: boolean;
  onClose: () => void;
  /** Called with the new chain id after a successful add (wizard selects it). */
  onAdded: (chainId: string) => void;
}

const EMPTY = { name: "", chainId: "", eid: "", rpc: "", explorer: "" };

export function AddChainModal({ open, onClose, onAdded }: Props) {
  const { allChains, addCustomChain, toast } = useApp();
  const [form, setForm] = useState({ ...EMPTY });
  const set = (k: keyof typeof EMPTY, v: string) => setForm((f) => ({ ...f, [k]: v }));

  function submit() {
    const name = form.name.trim();
    const chainId = form.chainId.trim();
    const eid = form.eid.trim();
    const rpc = form.rpc.trim();
    const explorer = form.explorer.trim();
    if (!name) return toast("Chain name is required.");
    if (!/^[0-9]+$/.test(chainId)) return toast("Chain ID must be a decimal number.");
    if (!/^[0-9]+$/.test(eid)) return toast("LayerZero EID must be a decimal number.");
    if (!/^https?:\/\//.test(rpc)) return toast("RPC URL must start with http(s)://");
    const id = "custom-" + name.toLowerCase().replace(/\W+/g, "-");
    if (allChains.some((c) => c.id === id)) return toast("A chain with this name already exists.");
    const chain: Chain = {
      id,
      name,
      chainId: Number(chainId),
      eid: Number(eid),
      rpc,
      explorer,
      custom: true,
    };
    addCustomChain(chain);
    onAdded(id);
    setForm({ ...EMPTY });
    onClose();
    toast(`Added "${name}" (LZ EID ${eid}) and selected it.`);
  }

  function close() {
    setForm({ ...EMPTY });
    onClose();
  }

  return (
    <ModalBackdrop open={open} onClose={close}>
      <div className="bigmodal" style={{ width: 540 }}>
        <header>
          <h3>Add a custom chain</h3>
          <span className="x" onClick={close}>
            ×
          </span>
        </header>
        <div className="modalbody">
          <div className="muted small" style={{ marginBottom: 12 }}>
            Lucidly Pro can deploy onto any EVM chain that has a LayerZero V2 endpoint. Look up the
            chain ID and EID.
          </div>
          <div className="row">
            <div className="field">
              <label>Chain name</label>
              <input placeholder="e.g. Linea" value={form.name} onChange={(e) => set("name", e.target.value)} />
            </div>
            <div className="field">
              <label>Chain ID (decimal)</label>
              <input placeholder="e.g. 59144" value={form.chainId} onChange={(e) => set("chainId", e.target.value)} />
            </div>
          </div>
          <div className="row">
            <div className="field">
              <label>LayerZero V2 endpoint ID (EID)</label>
              <input placeholder="e.g. 30183" value={form.eid} onChange={(e) => set("eid", e.target.value)} />
            </div>
            <div className="field">
              <label>Explorer URL</label>
              <input
                placeholder="https://lineascan.build"
                value={form.explorer}
                onChange={(e) => set("explorer", e.target.value)}
              />
            </div>
          </div>
          <div className="field">
            <label>RPC URL</label>
            <input placeholder="https://rpc.linea.build" value={form.rpc} onChange={(e) => set("rpc", e.target.value)} />
          </div>
          <div className="interp">
            The chain is added in-memory to the wizard's selector. When you deploy, Lucidly's deployer
            service uses this RPC and the LayerZero endpoint.
          </div>
        </div>
        <div className="modalfoot">
          <button className="btn ghost" onClick={close}>
            Cancel
          </button>
          <div className="grow" />
          <button className="btn" onClick={submit}>
            Add chain
          </button>
        </div>
      </div>
    </ModalBackdrop>
  );
}
