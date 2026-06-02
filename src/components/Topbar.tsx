import { useApp } from "../state/AppContext";
import { useModals } from "../state/ModalContext";
import { ROUTE_TITLES } from "../data/routeMeta";
import { short } from "../lib/format";

export function Topbar() {
  const { route, live, wallet, refresh, connectWallet } = useApp();
  const { openConsole } = useModals();
  const [title, sub] = ROUTE_TITLES[route];

  return (
    <div className="topbar">
      <div>
        <div className="title">{title}</div>
        <div className="sub">{sub}</div>
      </div>
      <div className="grow" />
      <div className="chip">
        <span className="dot live" />
        <span>{live.liveText}</span>
      </div>
      <button className="btn ghost sm" title="Refresh live data" onClick={refresh}>
        ↻
      </button>
      <button className="btn ghost sm" onClick={() => openConsole()}>
        ⌘K&nbsp; Prompt
      </button>
      <button className="btn sm" onClick={connectWallet}>
        {wallet ? short(wallet) : "Connect wallet"}
      </button>
    </div>
  );
}
