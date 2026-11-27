import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  Activity,
  AlertOctagon,
  Bot,
  Brain,
  Cpu,
  Crosshair,
  FileText,
  FlaskConical,
  FolderKanban,
  Globe,
  Link2,
  LogOut,
  MailWarning,
  Menu,
  Network,
  Radar,
  Settings,
  Share2,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { CyberGridBackground } from '../reactbits/CyberGridBackground';

const NAV_GROUPS = [
  {
    label: 'Cyber Intelligence Brain',
    items: [
      { to: '/', label: 'Command Center', icon: Activity },
      { to: '/brain', label: 'Cyber Intel Brain', icon: Brain },
      { to: '/threat-hunter', label: 'Threat Hunter', icon: Crosshair },
      { to: '/mitre-attack', label: 'MITRE ATT&CK', icon: Shield },
      { to: '/knowledge-graph', label: 'Knowledge Graph', icon: Share2 },
      { to: '/threat-intel', label: 'Threat Intelligence', icon: Radar },
      { to: '/threat-map', label: 'Global Threat Map', icon: Globe },
    ],
  },
  {
    label: 'Security Scanners',
    items: [
      { to: '/phishing', label: 'Phishing Intelligence', icon: MailWarning },
      { to: '/url-scanner', label: 'URL Scanner', icon: Link2 },
      { to: '/network', label: 'Network Intelligence', icon: Network },
      { to: '/vulnerabilities', label: 'Vulnerability Intel', icon: ShieldAlert },
    ],
  },
  {
    label: 'Operations & AI',
    items: [
      { to: '/ai-assistant', label: 'AI Assistant', icon: Bot },
      { to: '/training-engine', label: 'AI Training Engine', icon: Brain },
      { to: '/model-lab', label: 'Model Perf Lab', icon: FlaskConical },
      { to: '/improvements', label: 'Improvements', icon: Wrench },
      { to: '/investigations', label: 'Investigations', icon: FolderKanban },
      { to: '/incidents', label: 'Incident Management', icon: AlertOctagon },
      { to: '/reports', label: 'Reports', icon: FileText },
      { to: '/testing-center', label: 'Testing & Health', icon: ShieldCheck },
      { to: '/agent-ops', label: 'Agent Operations', icon: Cpu },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export function SidebarLayout() {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="overflow-y-auto pr-1">
        <div className="mb-5 flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#00D4FF]/40 bg-[#00D4FF]/10 text-[#00D4FF] shadow-[0_0_24px_rgba(0,212,255,0.18)]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <div className="font-display text-sm font-bold tracking-wider text-white">
              CYBER SENTINEL X
            </div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-[#00D4FF]">
              3D Intel Command
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <div className="mb-1.5 px-3 font-mono text-[10px] uppercase tracking-widest text-slate-500">
                {group.label}
              </div>
              <nav className="space-y-0.5">
                {group.items.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-all ${
                        isActive
                          ? 'border border-[#00D4FF]/35 bg-[#00D4FF]/12 text-[#00D4FF] shadow-[0_0_20px_rgba(0,212,255,0.12)]'
                          : 'border border-transparent text-slate-400 hover:bg-[#111C2E]/80 hover:text-slate-100'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{label}</span>
                  </NavLink>
                ))}
              </nav>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 border-t border-slate-800/80 pt-3">
        <div className="mb-2.5 flex items-center justify-between rounded-lg border border-slate-800 bg-[#0D1424]/90 px-3 py-2">
          <div>
            <div className="text-xs font-medium text-slate-200">{user?.username}</div>
            <div className="font-mono text-[10px] uppercase text-[#00D4FF]">{user?.role}</div>
          </div>
          <span className="h-2 w-2 rounded-full bg-[#22C55E] shadow-[0_0_8px_#22C55E]" />
        </div>
        <button
          onClick={logout}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-800 bg-[#0D1424] px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-[#EF4444]/40 hover:text-[#EF4444]"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="relative min-h-screen bg-[#070B14] text-slate-100">
      <CyberGridBackground />

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800/80 bg-[#070B14]/90 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-2 font-display text-sm font-bold tracking-wider text-white">
          <ShieldCheck className="h-5 w-5 text-[#00D4FF]" />
          <span>CYBER SENTINEL X</span>
        </div>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg border border-slate-800 p-2 text-slate-300"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      <div className="relative z-10 flex">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-slate-800/80 bg-[#070B14]/95 backdrop-blur-xl lg:block">
          {navContent}
        </aside>

        {mobileOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div className="fixed inset-0 bg-black/70" onClick={() => setMobileOpen(false)} />
            <aside className="relative z-50 h-full w-64 border-r border-slate-800 bg-[#070B14]">
              {navContent}
            </aside>
          </div>
        )}

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
