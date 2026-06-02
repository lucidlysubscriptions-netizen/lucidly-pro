import { useApp } from "../state/AppContext";
import { useModals } from "../state/ModalContext";
import { CopyButton } from "../components/ui";

const RUNBOOK = `cd lucidly-sdk && npm run build
RPC_URL=https://mainnet.base.org LUCIDLY_PK=0xYOURKEY \\
  PARAMS=../lucidly-deploy/config/live-vault.sdk.json \\
  OWNER_ADDRESS=0xYourOwner \\
  node scripts/deploy-live.mjs`;

export function Deploy() {
  const { go } = useApp();
  const { openCreate } = useModals();
  return (
    <>
      <h1>Self-deploy via CLI</h1>
      <p className="lede">For power users who want to run the deployer themselves with their own keys.</p>
      <div className="interp" style={{ marginTop: 14 }}>
        Most users should use the managed flow. Click{" "}
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            go("vaults");
            openCreate();
          }}
        >
          Create vault
        </a>
        , where Lucidly's x402 agent triggers the local Lucidly MCP to deploy the vault stack on
        payment of the $200 USDC creation fee. The OWNER is set to the <b>Lucidly Treasury address</b>{" "}
        and you become the STRATEGIST (the wallet you paid from).
      </div>
      <h2 className="sec">CLI runbook</h2>
      <div className="card">
        <div className="codeblock">
          <CopyButton text={RUNBOOK} />
          {RUNBOOK}
        </div>
      </div>
    </>
  );
}
