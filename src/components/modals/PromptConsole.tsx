import { useEffect, useRef, useState, type ReactNode } from "react";
import { useApp } from "../../state/AppContext";
import { useModals } from "../../state/ModalContext";
import { fmtUnits } from "../../lib/format";
import { parseIntent, INTENT_LABEL, type Intent } from "../../lib/intent";
import { CopyButton } from "../ui";

const EXAMPLES = [
  "create a USDC vault",
  "list all vaults",
  "what's the total TVL?",
  "supply 50,000 USDC into Aave",
  "how do holders redeem?",
];

function ParsedHeader({ label }: { label: string }) {
  return (
    <div style={{ display: "flex", gap: 10, padding: "9px 0", borderBottom: "1px solid var(--line)" }}>
      <span style={{ width: 20, color: "var(--accent)" }}>◆</span>
      <div>
        <b>Parsed intent</b>
        <div className="muted small">{label}</div>
      </div>
    </div>
  );
}

export function PromptConsole() {
  const { live, activeVault, go } = useApp();
  const { consoleOpen, consolePrefill, closeConsole, openCreate } = useModals();
  const [text, setText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (consoleOpen) {
      setText(consolePrefill);
      const id = window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => window.clearTimeout(id);
    }
  }, [consoleOpen, consolePrefill]);

  function body(): ReactNode {
    if (!text.trim()) {
      return (
        <>
          <div className="muted small" style={{ marginBottom: 8 }}>
            Examples
          </div>
          {EXAMPLES.map((e) => (
            <span
              key={e}
              className="pill"
              style={{ cursor: "pointer", marginRight: 6, marginBottom: 6, display: "inline-block" }}
              onClick={() => setText(e)}
            >
              {e}
            </span>
          ))}
        </>
      );
    }
    return steps(parseIntent(text));
  }

  function runButton(label: string, run: () => void) {
    return (
      <div style={{ marginTop: 12 }}>
        <button className="btn" onClick={run}>
          {label}
        </button>
      </div>
    );
  }

  function steps(intent: Intent): ReactNode {
    const d = live.data;
    const labelText =
      intent.kind === "supply"
        ? `Supply ${("amt" in intent && intent.amt) || "…"} ${intent.asset}`
        : intent.kind === "swap"
          ? `Swap ${("amt" in intent && intent.amt) || "…"} ${intent.asset}`
          : INTENT_LABEL[intent.kind];
    const header = <ParsedHeader label={labelText} />;

    if (intent.kind === "unknown")
      return (
        <>
          {header}
          <div className="muted small" style={{ marginTop: 8 }}>
            Try: "create a USDC vault", "what's the TVL?", "how do holders redeem?", "supply 50,000
            USDC into Aave".
          </div>
        </>
      );
    if (intent.kind === "create")
      return (
        <>
          {header}
          {runButton("Open Create Vault", () => {
            closeConsole();
            go("vaults");
            openCreate();
          })}
        </>
      );
    if (intent.kind === "deploy")
      return (
        <>
          {header}
          {runButton("Open Self-deploy", () => {
            closeConsole();
            go("deploy");
          })}
        </>
      );
    if (intent.kind === "list")
      return (
        <>
          {header}
          {runButton("Open Vaults", () => {
            closeConsole();
            go("vaults");
          })}
        </>
      );
    if (intent.kind === "redeem")
      return (
        <>
          {header}
          {runButton("Open Queue", () => {
            closeConsole();
            go("queue");
          })}
        </>
      );
    if (intent.kind === "view") {
      if (!live.loaded || !d || !activeVault)
        return (
          <>
            {header}
            <div className="muted small" style={{ marginTop: 8 }}>
              Loading live state…
            </div>
          </>
        );
      const anyPaused = d.acc.paused || d.tellerPaused || d.queuePaused;
      return (
        <>
          {header}
          <div style={{ display: "flex", gap: 10, padding: "9px 0" }}>
            <span style={{ width: 20, color: "var(--green)" }}>✓</span>
            <div>
              <b>
                {d.name} ({d.symbol}) · live
              </b>
              <div className="muted small">
                NAV {fmtUnits(d.rate, d.decimals, 6)} · AUM {fmtUnits(d.aum, d.decimals, 2)}{" "}
                {activeVault.baseAsset} · supply {fmtUnits(d.supply, d.decimals, 2)} ·
                Accountant/Teller/Queue {anyPaused ? "PAUSED" : "live"}.
              </div>
            </div>
          </div>
        </>
      );
    }

    // supply / swap
    if (!live.loaded || !d)
      return (
        <>
          {header}
          <div className="muted small" style={{ marginTop: 8 }}>
            Loading live state…
          </div>
        </>
      );
    const guardOK = d.rootSeeded;
    const guardLine = (
      <div style={{ display: "flex", gap: 10, padding: "9px 0" }}>
        <span style={{ width: 20, color: guardOK ? "var(--green)" : "var(--red)" }}>
          {guardOK ? "✓" : "✕"}
        </span>
        <div>
          <b>Policy guard (live root)</b>
          <div className="muted small">
            {guardOK ? (
              `This vault's root is seeded, so the SDK will verify a matching ${intent.asset} policy + proof before broadcasting.`
            ) : (
              <>
                This vault's root is <span className="mono">0x000…000</span> (no policies whitelisted).
                Action <b>blocked</b>, exactly what the SDK/CLI guard does.{" "}
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    closeConsole();
                    go("library");
                  }}
                >
                  Pick a policy from the Library →
                </a>
              </>
            )}
          </div>
        </div>
      </div>
    );
    if (!guardOK)
      return (
        <>
          {header}
          {guardLine}
        </>
      );
    const cmd = `lucidly-cli aave supply ${intent.asset} ${(intent.amt || "100000").replace(/,/g, "")}`;
    return (
      <>
        {header}
        {guardLine}
        <div className="codeblock">
          <CopyButton text={cmd} />
          {cmd}
        </div>
      </>
    );
  }

  return (
    <div
      className={`modal-bg ${consoleOpen ? "open" : ""}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeConsole();
      }}
    >
      <div className="console">
        <div className="bar">
          <span className="k">⌘</span>
          <input
            ref={inputRef}
            placeholder="Ask or command…"
            autoComplete="off"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>
        <div className="body">{body()}</div>
      </div>
    </div>
  );
}
