import {
  Vault,
  Library,
  BookOpen,
  LayoutDashboard,
  GitBranch,
  ArrowLeftRight,
  Activity,
  Settings,
  Terminal,
  PanelLeft,
  type LucideIcon,
} from "lucide-react";
import type { Route } from "../types";
import { useApp } from "../state/AppContext";
import { BrandMark } from "./BrandMark";

interface NavItem {
  route: Route;
  icon: LucideIcon;
  label: string;
}

const PLATFORM: NavItem[] = [
  { route: "vaults", icon: Vault, label: "Vaults" },
  { route: "library", icon: Library, label: "Strategy Library" },
];

const ACTIVE_VAULT: NavItem[] = [
  { route: "overview", icon: LayoutDashboard, label: "Overview" },
  { route: "strategies", icon: GitBranch, label: "Strategies" },
  { route: "queue", icon: ArrowLeftRight, label: "Queue" },
  { route: "monitor", icon: Activity, label: "Monitor" },
  { route: "settings", icon: Settings, label: "Settings" },
];

const ADVANCED: NavItem[] = [{ route: "deploy", icon: Terminal, label: "Self-deploy (CLI)" }];

const ICON_PROPS = { size: 16, strokeWidth: 1.75 } as const;

function NavButton({ item, collapsed }: { item: NavItem; collapsed: boolean }) {
  const { route, go } = useApp();
  const Icon = item.icon;
  return (
    <button
      className={route === item.route ? "active" : ""}
      onClick={() => go(item.route)}
      title={collapsed ? item.label : undefined}
    >
      <span className="ic">
        <Icon {...ICON_PROPS} />
      </span>
      <span className="lbl">{item.label}</span>
    </button>
  );
}

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  return (
    <aside className={`side ${collapsed ? "collapsed" : ""}`}>
      <div className="brand">
        <button
          className="logobtn"
          onClick={collapsed ? onToggle : undefined}
          title={collapsed ? "Expand sidebar" : undefined}
          aria-label={collapsed ? "Expand sidebar" : undefined}
        >
          <span className="logo">
            <BrandMark size={16} />
          </span>
          <span className="logo-hover">
            <PanelLeft size={18} strokeWidth={1.75} />
          </span>
        </button>
        <div className="brandtext">
          <b>
            Lucidly <span className="pro">Pro</span>
          </b>
          <span>vault execution engine</span>
        </div>
        <button
          className="toggle"
          onClick={onToggle}
          title="Collapse sidebar"
          aria-label="Collapse sidebar"
        >
          <PanelLeft size={18} strokeWidth={1.75} />
        </button>
      </div>
      <nav className="nav" id="nav">
        <div className="navgrp">Platform</div>
        {PLATFORM.map((i) => (
          <NavButton key={i.route} item={i} collapsed={collapsed} />
        ))}
        <a
          className="navlink"
          href="docs.html"
          target="_blank"
          rel="noopener"
          title={collapsed ? "Docs" : undefined}
        >
          <span className="ic">
            <BookOpen {...ICON_PROPS} />
          </span>
          <span className="lbl">Docs</span>
          <span className="ext">↗</span>
        </a>
        <div className="navgrp">Active vault</div>
        {ACTIVE_VAULT.map((i) => (
          <NavButton key={i.route} item={i} collapsed={collapsed} />
        ))}
        <div className="navgrp">Advanced</div>
        {ADVANCED.map((i) => (
          <NavButton key={i.route} item={i} collapsed={collapsed} />
        ))}
      </nav>
      <div className="spacer" />
      <div className="hint">
        Live, read-only data from chain. Press <kbd>⌘K</kbd> for the prompt console.
      </div>
    </aside>
  );
}
