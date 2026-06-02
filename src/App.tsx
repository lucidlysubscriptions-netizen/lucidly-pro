import { useEffect, useState } from "react";
import { useApp } from "./state/AppContext";
import { useModals } from "./state/ModalContext";
import { Sidebar } from "./components/Sidebar";
import { Topbar } from "./components/Topbar";
import { Toast } from "./components/Toast";
import { CreateVaultWizard } from "./components/modals/CreateVaultWizard";
import { RequestPolicyModal } from "./components/modals/RequestPolicyModal";
import { PromptConsole } from "./components/modals/PromptConsole";
import { Vaults } from "./routes/Vaults";
import { Library } from "./routes/Library";
import { Overview } from "./routes/Overview";
import { Strategies } from "./routes/Strategies";
import { Queue } from "./routes/Queue";
import { Monitor } from "./routes/Monitor";
import { Settings } from "./routes/Settings";
import { Deploy } from "./routes/Deploy";

function Content() {
  const { route } = useApp();
  switch (route) {
    case "vaults":
      return <Vaults />;
    case "library":
      return <Library />;
    case "overview":
      return <Overview />;
    case "strategies":
      return <Strategies />;
    case "queue":
      return <Queue />;
    case "monitor":
      return <Monitor />;
    case "settings":
      return <Settings />;
    case "deploy":
      return <Deploy />;
  }
}

export function App() {
  const { consoleOpen, openConsole, closeConsole, closeCreate, closeRequest } = useModals();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (consoleOpen) closeConsole();
        else openConsole();
      }
      if (e.key === "Escape") {
        closeConsole();
        closeCreate();
        closeRequest();
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [consoleOpen, openConsole, closeConsole, closeCreate, closeRequest]);

  return (
    <>
      <div className={`app ${collapsed ? "collapsed" : ""}`}>
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
        <div className="main">
          <Topbar />
          <div className="content">
            <Content />
          </div>
        </div>
      </div>
      <PromptConsole />
      <CreateVaultWizard />
      <RequestPolicyModal />
      <Toast />
    </>
  );
}
