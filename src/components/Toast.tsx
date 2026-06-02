import { useApp } from "../state/AppContext";

export function Toast() {
  const { toastMsg } = useApp();
  return <div className={`toast ${toastMsg ? "show" : ""}`}>{toastMsg}</div>;
}
