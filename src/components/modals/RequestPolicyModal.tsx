import { useState } from "react";
import { useApp } from "../../state/AppContext";
import { useModals } from "../../state/ModalContext";
import { ModalBackdrop } from "./ModalBackdrop";

export function RequestPolicyModal() {
  const { toast } = useApp();
  const { requestOpen, closeRequest } = useModals();
  const [proto, setProto] = useState("");
  const [ticket, setTicket] = useState<string | null>(null);

  function submit() {
    if (!proto.trim()) {
      toast("Protocol is required.");
      return;
    }
    const id = "LR-" + Math.random().toString(36).slice(2, 6).toUpperCase();
    setTicket(id);
    toast("Request #" + id + " submitted.");
  }

  function close() {
    closeRequest();
    // reset for next open
    setTimeout(() => {
      setProto("");
      setTicket(null);
    }, 200);
  }

  return (
    <ModalBackdrop open={requestOpen} onClose={close}>
      <div className="bigmodal" style={{ width: 600 }}>
        <header>
          <h3>Request a new strategy policy</h3>
          <span className="x" onClick={close}>
            ×
          </span>
        </header>
        <div className="modalbody">
          {ticket ? (
            <div className="card" style={{ borderColor: "var(--green)" }}>
              <div style={{ fontWeight: 700, marginBottom: 6 }}>
                Request received · <span className="mono">#{ticket}</span>
              </div>
              <div className="muted small">
                Lucidly Strategies will review <b>{proto}</b> and respond within 24 hours. You can
                track status on the Library page once review begins.
              </div>
              <div className="demo-note" style={{ marginTop: 12 }}>
                <b>Preview build.</b> The request is recorded in-memory in this demo. In production it
                routes to the strategies team's queue (Linear/Notion) and appears in your inbox + the
                Library "In review" tab.
              </div>
            </div>
          ) : (
            <>
              <div className="muted small" style={{ marginBottom: 12 }}>
                Tell Lucidly Strategies what you want to enable. We write the decoder/sanitizer (forces
                recipients to your vault, bounds critical args), audit it, and add the policy to the
                catalog. <b>Standard requests are reviewed within 24 hours.</b>
              </div>
              <div className="row">
                <div className="field">
                  <label>Protocol</label>
                  <input
                    placeholder="e.g. Aerodrome"
                    value={proto}
                    onChange={(e) => setProto(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Target contract</label>
                  <input placeholder="0x… (or 'official Router')" />
                </div>
              </div>
              <div className="field">
                <label>Function / call you want to enable</label>
                <input placeholder="e.g. exactInputSingle(...) on the Router, or 'auto-roll PT-USDC matured positions'" />
              </div>
              <div className="field">
                <label>Use case</label>
                <textarea placeholder="What strategy does this enable? Who benefits? (Sentence is fine.)" />
              </div>
              <div className="row">
                <div className="field">
                  <label>Expected weekly volume (USD)</label>
                  <input placeholder="e.g. 250000" />
                </div>
                <div className="field">
                  <label>Your contact (optional)</label>
                  <input placeholder="email / TG / X handle" />
                </div>
              </div>
              <div className="interp">
                <b>What you'll get back:</b> a policy name + selectors + decoder address + the{" "}
                <code>lucidly-cli integration enable</code> command to whitelist it on your vault. We
                will email you when it's live.
              </div>
            </>
          )}
        </div>
        <div className="modalfoot">
          <button className="btn ghost" onClick={close}>
            {ticket ? "Close" : "Cancel"}
          </button>
          <div className="grow" />
          {!ticket && (
            <button className="btn" onClick={submit}>
              Submit request
            </button>
          )}
        </div>
      </div>
    </ModalBackdrop>
  );
}
