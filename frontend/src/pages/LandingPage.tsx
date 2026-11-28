import { useNavigate } from 'react-router-dom';
import { Globe, ShieldAlert, Bot, Network, Lock, Activity } from 'lucide-react';
import Component from '@/components/ui/saa-s-template';

const CAPABILITIES = [
  {
    icon: Globe,
    title: '3D Global Threat Map',
    description:
      'Interactive WebGL visualization tracking live attack origins, targets, and geolocation telemetry.',
  },
  {
    icon: ShieldAlert,
    title: 'Phishing & URL Scanner',
    description:
      'Automated URL reputation checks and AI-assisted phishing detection with confidence scoring.',
  },
  {
    icon: Activity,
    title: 'MITRE ATT&CK Mapping',
    description:
      'Correlate incidents, IOCs, and adversary TTPs directly against the MITRE ATT&CK matrix.',
  },
  {
    icon: Bot,
    title: 'AI SOC Assistant',
    description:
      'Autonomous Cyber Brain and analyst assistant for rapid triage, investigations, and reporting.',
  },
  {
    icon: Network,
    title: 'Network & Knowledge Graph',
    description:
      'Visualize entity relationships linking threat actors, CVEs, network assets, and incidents.',
  },
  {
    icon: Lock,
    title: 'RBAC & Incident Operations',
    description:
      'End-to-end incident lifecycle tracking with role-based access control and audit logging.',
  },
];

export function LandingPage() {
  const navigate = useNavigate();

  return (
    <Component
      onSignIn={() => navigate('/login')}
      onSignUp={() => navigate('/login?mode=register')}
      heroProps={{
        badgeText: 'AI-Powered SOC Platform',
        badgeLinkText: 'Explore capabilities',
        badgeHref: '#capabilities',
        title: (
          <>
            Defend smarter with <br />
            3D cyber intelligence
          </>
        ),
        subtitle: (
          <>
            Unified threat intelligence, 3D global attack mapping, phishing analysis,
            vulnerability tracking, and AI-assisted incident response—built for modern SOC teams.
          </>
        ),
        ctaLabel: 'Access SOC Platform',
        onCtaClick: () => navigate('/login'),
      }}
    >
      <section id="capabilities" className="max-w-6xl mx-auto px-6 py-16 border-t border-gray-800/60">
        <div className="text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-semibold text-white mb-3">
            Core SOC Capabilities
          </h2>
          <p className="text-sm md:text-base text-slate-400 max-w-2xl mx-auto">
            Monitor, investigate, and respond to threats from a single command center.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {CAPABILITIES.map(({ icon: Icon, title, description }) => (
            <article
              key={title}
              className="rounded-xl border border-gray-800/80 bg-[#0D1424]/70 p-6 hover:border-[#00D4FF]/40 transition-colors"
            >
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#00D4FF]/30 bg-[#00D4FF]/10 text-[#00D4FF]">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold text-white mb-2">{title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="architecture" className="max-w-5xl mx-auto px-6 py-14 border-t border-gray-800/60">
        <div className="rounded-2xl border border-gray-800 bg-[#0D1424]/60 p-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h2 className="text-xl md:text-2xl font-semibold text-white mb-2">
              Ready to enter the Command Center?
            </h2>
            <p className="text-sm text-slate-400">
              Sign in with your analyst credentials or register a new SOC analyst account.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="rounded-lg bg-[#00D4FF] px-5 py-2.5 text-sm font-semibold text-[#070B14] hover:bg-[#38BDF8] transition"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => navigate('/login?mode=register')}
              className="rounded-lg border border-gray-700 px-5 py-2.5 text-sm font-medium text-white hover:border-gray-500 transition"
            >
              Register Analyst
            </button>
          </div>
        </div>
      </section>

      <footer className="border-t border-gray-800/60 py-8 text-center text-xs text-slate-500">
        Cyber Sentinel X — AI-Assisted Cybersecurity Intelligence &amp; SOC Operations Platform
      </footer>
    </Component>
  );
}
