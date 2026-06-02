import { useApp } from "../state/AppContext";
import { fmtUnits, short } from "../lib/format";
import { LUCIDLY_TREASURY, PLATFORM_MGMT_FEE_BPS } from "../data/constants";
import { ErrorBanner, LiveNote, Loading } from "../components/ui";

function RoleRow({ addr, role, ok, note }: { addr: string; role: string; ok: boolean; note: string }) {
  return (
    <tr>
      <td className="mono">{short(addr)}</td>
      <td>
        <span className={`pill ${ok ? "green" : "amber"}`}>
          {role} {ok ? "✓" : "-"}
        </span>
      </td>
      <td className="muted small">{note}</td>
    </tr>
  );
}

export function Settings() {
  const { activeVault, live } = useApp();
  if (live.error) return <ErrorBanner />;
  if (!live.loaded || !live.data || !activeVault) return <Loading />;
  const v = activeVault;
  const d = live.data;
  const c = v.contracts;
  return (
    <>
      <LiveNote />
      <h2 className="sec">Roles · live</h2>
      <div className="card">
        <table>
          <tbody>
            <RoleRow addr={v.owner} role="OWNER" ok={d.roles.ownerOwns} note="vault governance, Lucidly Treasury address" />
            <RoleRow addr={v.strategist} role="STRATEGIST" ok={d.roles.stratStrat} note="executes the manage root (vault creator)" />
            <RoleRow addr={v.strategist} role="SOLVER" ok={d.roles.stratSolver} note="operator key for redemptions" />
            <RoleRow addr={c.redeemSolver} role="SOLVER" ok={d.roles.solverSolver} note="redeem-solver contract" />
          </tbody>
        </table>
      </div>
      <h2 className="sec">Accountant · live</h2>
      <div className="card grid g3">
        <div>
          <div className="muted small">NAV</div>
          <div style={{ fontWeight: 700 }}>{fmtUnits(d.rate, d.decimals, 6)}</div>
        </div>
        <div>
          <div className="muted small">Bounds / min delay</div>
          <div style={{ fontWeight: 700 }}>
            +{(d.acc.upper - 10000) / 100}% / -{(10000 - d.acc.lower) / 100}% · {d.acc.minDelay}s
          </div>
        </div>
        <div>
          <div className="muted small">Fees</div>
          <div style={{ fontWeight: 700 }}>
            {d.acc.platformFee / 100}% mgmt · {d.acc.perfFee / 100}% perf
          </div>
          <div className="muted small" style={{ marginTop: 4 }}>
            Lucidly platform mgmt fee: <b>{(PLATFORM_MGMT_FEE_BPS / 100).toFixed(2)}%</b> →{" "}
            <span className="addr">{short(LUCIDLY_TREASURY)}</span>
          </div>
        </div>
      </div>
      <h2 className="sec">Contracts</h2>
      <div className="card">
        <table>
          <tbody>
            {Object.entries(c).map(([k, a]) => (
              <tr key={k}>
                <td className="muted">{k}</td>
                <td>
                  <a className="addr" href={`${v.explorer}/address/${a}`} target="_blank" rel="noopener">
                    {a} ↗
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
