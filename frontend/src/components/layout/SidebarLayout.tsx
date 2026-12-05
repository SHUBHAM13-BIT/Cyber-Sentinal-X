import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Activity,
  AlertOctagon,
  Bot,
  Brain,
  Crosshair,
  FileText,
  FlaskConical,
  FolderKanban,
  Globe,
  Home,
  Link2,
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
import { CyberGridBackground } from '../reactbits/CyberGridBackground';

const NAV_GROUPS = [
  {
    label: 'Cyber Intelligence Brain',
    items: [
      { to: '/', label: 'Overview', icon: Home },
      { to: '/dashboard', label: 'Command Center', icon: Activity },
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
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export function SidebarLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="overflow-y-auto pr-1">
        <Link to="/" className="mb-5 flex items-center gap-3 px-2 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#C96A3A]/45 bg-[#C96A3A]/12 text-[#E08A4A] shadow-[0_0_24px_rgba(201,106,58,0.18)] transition group-hover:border-[#E08A4A]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-sm font-bold tracking-wider text-[#F5F2EF]">
              CYBER SENTINEL X
            </div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-[#E08A4A]">
              Unified SOC Intel
            </div>
          </div>
        </Link>

        <div className="space-y-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <div className="mb-1.5 px-3 font-mono text-[10px] uppercase tracking-widest text-[#77716D]">
                {group.label}
              </div>
              <nav className="space-y-0.5" aria-label={group.label}>
                {group.items.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/' || to === '/dashboard'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-all ${
                        isActive
                          ? 'border border-[#C96A3A]/45 bg-[#C96A3A]/14 text-[#F0A36B] shadow-[0_0_20px_rgba(201,106,58,0.12)]'
                          : 'border border-transparent text-[#A6A19D] hover:bg-[#1B1B1E] hover:text-[#F5F2EF]'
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

      <div className="mt-4 border-t border-white/[0.08] pt-3">
        <div className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-[#151517] px-3 py-2">
          <div>
            <div className="text-xs font-medium text-[#F5F2EF]">Public SOC Access</div>
            <div className="font-mono text-[10px] uppercase text-[#E08A4A]">Open Command Mode</div>
          </div>
          <span className="h-2 w-2 rounded-full bg-[#C96A3A] shadow-[0_0_8px_#E08A4A]" />
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative min-h-screen bg-[#0A0A0C] text-[#F5F2EF]">
      <CyberGridBackground />

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/[0.08] bg-[#0A0A0C]/90 px-4 py-3 backdrop-blur-md lg:hidden">
        <Link to="/" className="flex items-center gap-2 font-display text-sm font-bold tracking-wider text-[#F5F2EF]">
          <ShieldCheck className="h-5 w-5 text-[#E08A4A]" />
          <span>CYBER SENTINEL X</span>
        </Link>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg border border-white/[0.08] p-2 text-[#A6A19D] hover:text-[#F5F2EF]"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      <div className="relative z-10 flex">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-white/[0.08] bg-[#111113]/95 backdrop-blur-xl lg:block">
          {navContent}
        </aside>

        {mobileOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div className="fixed inset-0 bg-black/75" onClick={() => setMobileOpen(false)} />
            <aside className="relative z-50 h-full w-64 border-r border-white/[0.08] bg-[#111113]">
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
