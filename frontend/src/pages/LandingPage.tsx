import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Brain,
  ChevronDown,
  Crosshair,
  Globe,
  Link2,
  Lock,
  MailWarning,
  Menu,
  Network,
  Radar,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import type { DashboardOverview } from '../types';

function DotMatrix({
  total = 20,
  filled = 14,
  activeColor = '#E08A4A',
  mutedColor = 'rgba(255,255,255,0.12)',
}: {
  total?: number;
  filled?: number;
  activeColor?: string;
  mutedColor?: string;
}) {
  return (
    <div className="grid grid-cols-10 gap-1" aria-hidden="true">
      {Array.from({ length: total }).map((_, idx) => (
        <span
          key={idx}
          className="h-1.5 w-1.5 rounded-full"
          style={{
            backgroundColor: idx < filled ? activeColor : mutedColor,
          }}
        />
      ))}
    </div>
  );
}

function BrandMark() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M12 2.5L20 5.8V11.6C20 16.4 16.6 20.5 12 21.8C7.4 20.5 4 16.4 4 11.6V5.8L12 2.5Z"
        stroke="#E08A4A"
        strokeWidth="1.6"
        fill="#151517"
      />
      <circle cx="9.5" cy="10.5" r="1.1" fill="#F0A36B" />
      <circle cx="14.5" cy="10.5" r="1.1" fill="#F0A36B" />
      <circle cx="12" cy="14" r="1.25" fill="#C96A3A" />
    </svg>
  );
}

const FEATURES = [
  {
    id: 'threat-intel',
    eyebrow: 'AI-POWERED THREAT INTELLIGENCE',
    title: 'Retrieval-grounded signal correlation.',
    description:
      'Combines curated cybersecurity threat feeds, vector semantic retrieval (RAG), and deterministic + configurable LLM synthesis so analysts trace raw indicators to verified context.',
    highlights: [
      '1,000+ validated intelligence cases indexed for retrieval',
      'Deterministic fallback ensures availability without external API keys',
      'Direct correlation with historical investigations and severity posture',
    ],
    route: '/threat-intel',
    cta: 'Open Threat Intelligence',
    align: 'left' as const,
    previewTitle: 'Threat Intelligence Engine',
    previewTag: 'RAG + ML Pipeline',
    metrics: [
      { label: 'Knowledge Corpus', value: '1,000+ Cases', dots: 18 },
      { label: 'Retrieval Mode', value: 'TF-IDF Semantic', dots: 16 },
      { label: 'Attribution', value: 'Source-Verified', dots: 15 },
    ],
  },
  {
    id: 'threat-hunter',
    eyebrow: 'AUTONOMOUS THREAT HUNTING',
    title: 'Surface hidden attack paths before escalation.',
    description:
      'Detects anomalous patterns across telemetry, generates testable investigation hypotheses, and links matching indicators of compromise into structured defensive cases.',
    highlights: [
      'Automated pattern correlation across phishing, URL, and network telemetry',
      'Hypothesis generation separated clearly from confirmed detections',
      'One-click promotion into tracked SOC investigations',
    ],
    route: '/threat-hunter',
    cta: 'Launch Threat Hunter',
    align: 'right' as const,
    previewTitle: 'Autonomous Hunt Sweep',
    previewTag: 'Pattern Correlation',
    metrics: [
      { label: 'IOC Matching', value: 'Cross-Module', dots: 17 },
      { label: 'Hypothesis Engine', value: 'Evidence-Backed', dots: 14 },
      { label: 'Timeline Sync', value: 'Persistent DB', dots: 16 },
    ],
  },
  {
    id: 'vulnerabilities',
    eyebrow: 'VULNERABILITY INTELLIGENCE',
    title: 'Every CVE, severity signal, one glance.',
    description:
      'Queries NIST NVD v2 live vulnerability records with resilient offline CVE fallbacks, CVSS severity scoring, affected component metadata, and prioritized mitigation guidance.',
    highlights: [
      'Live NIST NVD API v2 lookup with offline resilience',
      'CVSS v3.1 / v3.0 / v2 severity classification',
      'Actionable remediation steps tailored to exposed services',
    ],
    route: '/vulnerabilities',
    cta: 'Inspect Vulnerabilities',
    align: 'left' as const,
    previewTitle: 'CVE & CVSS Monitor',
    previewTag: 'NIST NVD v2',
    metrics: [
      { label: 'Critical Exposure', value: 'CVSS 9.0–10.0', dots: 19 },
      { label: 'High Severity', value: 'CVSS 7.0–8.9', dots: 14 },
      { label: 'Local Cache', value: 'Fail-Safe Active', dots: 20 },
    ],
  },
  {
    id: 'phishing-url',
    eyebrow: 'PHISHING & URL ANALYSIS',
    title: 'Inspect suspicious senders and links safely.',
    description:
      'Parses SPF, DKIM, and DMARC authentication headers, extracts embedded URLs, checks TLS certificates, HTTP security headers, DNS records, and redirects under strict SSRF guards.',
    highlights: [
      'Fail-closed SSRF protection blocking private, loopback, CGNAT, and non-HTTP targets',
      'Optional VirusTotal URL reputation enrichment when configured',
      'Transparent evidence breakdown for every risk score',
    ],
    route: '/phishing',
    cta: 'Open Phishing Analyzer',
    align: 'right' as const,
    previewTitle: 'Header & TLS Inspector',
    previewTag: 'SSRF-Guarded',
    metrics: [
      { label: 'Auth Signals', value: 'SPF · DKIM · DMARC', dots: 18 },
      { label: 'TLS & Headers', value: 'HSTS · CSP Check', dots: 15 },
      { label: 'Redirect Hops', value: 'Bounded <= 5', dots: 12 },
    ],
  },
  {
    id: 'network',
    eyebrow: 'NETWORK INTELLIGENCE',
    title: 'Authorised exposure visibility without blind spots.',
    description:
      'Evaluates reachable TCP services, flags high-risk exposed management or database ports, renders 3D segmentation topology, and optionally enriches IP reputation via AbuseIPDB.',
    highlights: [
      'Requires explicit target authorization confirmation before probing',
      'Multi-record IPv4/IPv6 validation against private and reserved ranges',
      'Interactive 3D network segmentation and node inspector',
    ],
    route: '/network',
    cta: 'Open Network Intel',
    align: 'left' as const,
    previewTitle: '3D Topology & Port Audit',
    previewTag: 'Authorised Scope',
    metrics: [
      { label: 'Port Audit', value: 'Bounded Scope', dots: 14 },
      { label: 'SSRF Policy', value: 'Strict Public Only', dots: 20 },
      { label: '3D Topology', value: 'Interactive WebGL', dots: 16 },
    ],
  },
  {
    id: 'mitre-attack',
    eyebrow: 'MITRE ATT&CK INTEGRATION',
    title: 'Adversary techniques mapped directly to defence.',
    description:
      'Aligns observed indicators, phishing vectors, and vulnerability exposures to MITRE ATT&CK tactics and techniques so SOC teams prioritize countermeasures with clarity.',
    highlights: [
      'Interactive tactic and technique coverage matrix',
      'Linked directly inside the Security Knowledge Graph',
      'Defensive context connected to incident workflows',
    ],
    route: '/mitre-attack',
    cta: 'Explore MITRE Matrix',
    align: 'right' as const,
    previewTitle: 'ATT&CK Tactic Matrix',
    previewTag: 'Defensive Mapping',
    metrics: [
      { label: 'Coverage Matrix', value: 'Tactics & IDs', dots: 17 },
      { label: 'Entity Links', value: 'Knowledge Graph', dots: 15 },
      { label: 'Case Sync', value: 'Investigation Ready', dots: 16 },
    ],
  },
];

const BRAIN_NODES = [
  { name: 'AI Assistant', detail: 'Unified conversational analyst triage', to: '/ai-assistant' },
  { name: 'RAG Knowledge Base', detail: 'Semantic retrieval over verified cases', to: '/training-engine' },
  { name: 'Machine Learning Detection', detail: 'Evaluated classifiers with promotion gates', to: '/model-lab' },
  { name: 'MITRE ATT&CK', detail: 'Tactic & technique defensive alignment', to: '/mitre-attack' },
  { name: 'Security Knowledge Graph', detail: 'Connected IOC, CVE, actor & incident graph', to: '/knowledge-graph' },
  { name: 'Autonomous Threat Hunter', detail: 'Cross-signal correlation & hypotheses', to: '/threat-hunter' },
  { name: 'Investigation History', detail: 'Persistent timeline & audit trails', to: '/investigations' },
  { name: 'Threat Intelligence Sources', detail: 'NVD, VirusTotal, AbuseIPDB & curated feeds', to: '/threat-intel' },
];

const PREVIEW_TABS = [
  {
    id: 'soc',
    label: 'SOC Dashboard',
    heading: 'Command Center Overview',
    note: 'Live backend metrics when connected; conceptual layout preview below.',
    bars: [28, 44, 38, 62, 51, 74, 66, 82, 58, 70, 88, 64],
  },
  {
    id: 'monitoring',
    label: 'Threat Monitoring',
    heading: 'Global Telemetry Vectors',
    note: 'Interactive 3D threat globe and severity breakdown across modules.',
    bars: [35, 52, 68, 49, 77, 84, 59, 63, 91, 72, 60, 79],
  },
  {
    id: 'timeline',
    label: 'Investigation Timeline',
    heading: 'Structured Case Evidence',
    note: 'Every scan can be promoted into trackable investigations and incidents.',
    bars: [22, 31, 45, 40, 56, 48, 69, 64, 73, 78, 84, 90],
  },
  {
    id: 'ai',
    label: 'AI Analysis',
    heading: 'Evidence-Grounded Synthesis',
    note: 'Provider-routed analysis with deterministic local fallback.',
    bars: [48, 55, 61, 58, 72, 68, 79, 85, 81, 88, 84, 92],
  },
];

const FAQS = [
  {
    q: 'What is Cyber Sentinel X?',
    a: 'Cyber Sentinel X is a unified cybersecurity intelligence and Security Operations Centre (SOC) platform built with React, TypeScript, FastAPI, and Three.js. It brings phishing inspection, URL/TLS posture analysis, authorised network exposure checks, NVD CVE lookup, MITRE ATT&CK mapping, a security knowledge graph, and AI-assisted triage into one interface.',
  },
  {
    q: 'How does its AI intelligence engine work?',
    a: 'All AI analysis requests route through a centralized provider router paired with the Cyber Intelligence Brain. When OpenAI, Gemini, Anthropic, or Ollama keys are configured server-side, it uses those models with telemetry wrapped in untrusted-data boundaries; otherwise it falls back cleanly to a deterministic rule engine with zero external keys required.',
  },
  {
    q: 'Which cybersecurity capabilities are supported?',
    a: 'Implemented modules include Phishing Email Analysis (SPF/DKIM/DMARC & URL extraction), URL & TLS Security Scanning, Authorised Network Port & Topology Analysis, NVD Vulnerability Search, Incident & Investigation Management, PDF Reporting, RAG Retrieval, ML Model Performance Evaluation, and Automated Test Health verification.',
  },
  {
    q: 'Does the platform support MITRE ATT&CK?',
    a: 'Yes. The MITRE ATT&CK module maps tactics and techniques (such as T1566 Phishing and T1190 Exploit Public-Facing Application) alongside defensive recommendations and connects those entities inside the Security Knowledge Graph.',
  },
  {
    q: 'Can students and security researchers use it?',
    a: 'Yes. Cyber Sentinel X is openly accessible without registration barriers, uses curated defensive datasets and simulated globe telemetry for demonstration, and includes a Model Performance Lab and Testing Center suited for learning and research workflows.',
  },
  {
    q: 'Does it support authorised network analysis?',
    a: 'Yes, and active network/URL probing is bounded by strict guardrails: network analysis requires explicit target authorization confirmation, rejects private/loopback/CGNAT/reserved IP ranges via multi-record DNS inspection, and restricts URL scanner redirects to public HTTP/HTTPS targets on ports 80 and 443.',
  },
  {
    q: 'How does the platform handle security data?',
    a: 'Private provider keys remain strictly in server-side environment variables and are never bundled into frontend JavaScript. Gemini API keys are transmitted via HTTP headers rather than query URLs, audit log IPs are masked in public views, and external provider integrations remain strictly optional.',
  },
];

export function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(PREVIEW_TABS[0].id);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [liveOverview, setLiveOverview] = useState<DashboardOverview | null>(null);

  useEffect(() => {
    let active = true;
    api
      .get<DashboardOverview>('/dashboard/overview')
      .then((res) => {
        if (active) setLiveOverview(res);
      })
      .catch(() => {
        // Keep conceptual fallback status cleanly labelled if API is cold-starting
      });
    return () => {
      active = false;
    };
  }, []);

  const currentTab = PREVIEW_TABS.find((t) => t.id === activeTab) ?? PREVIEW_TABS[0];

  return (
    <div className="relative min-h-screen bg-[#0A0A0C] text-[#F5F2EF] selection:bg-[#C96A3A]/30 selection:text-[#F0A36B]">
      {/* Subtle static dot-matrix canvas */}
      <div className="ilha-dot-grid pointer-events-none fixed inset-0 z-0 opacity-70" aria-hidden="true" />

      {/* ── Navigation Bar ──────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0A0A0C]/85 backdrop-blur-md">
        <nav
          className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4"
          aria-label="Primary Navigation"
        >
          <Link to="/" className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-[#F5F2EF]">
            <BrandMark />
            <span>Cyber Sentinel X</span>
          </Link>

          <div className="hidden items-center gap-7 md:flex">
            <a href="#product" className="text-xs font-medium text-[#A6A19D] transition hover:text-[#F0A36B]">
              Product
            </a>
            <a href="#features" className="text-xs font-medium text-[#A6A19D] transition hover:text-[#F0A36B]">
              Features
            </a>
            <a href="#intelligence" className="text-xs font-medium text-[#A6A19D] transition hover:text-[#F0A36B]">
              Intelligence
            </a>
            <a href="#security" className="text-xs font-medium text-[#A6A19D] transition hover:text-[#F0A36B]">
              Security
            </a>
            <a href="#faq" className="text-xs font-medium text-[#A6A19D] transition hover:text-[#F0A36B]">
              Documentation
            </a>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-full bg-[#F5F2EF] px-4 py-2 text-xs font-semibold text-[#0A0A0C] transition hover:bg-[#F0A36B]"
            >
              Launch Platform
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="rounded-lg border border-white/[0.08] p-2 text-[#A6A19D] hover:text-[#F5F2EF] md:hidden"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </nav>

        {mobileMenuOpen && (
          <div className="border-t border-white/[0.08] bg-[#111113] px-6 py-4 md:hidden">
            <div className="flex flex-col gap-3">
              <a href="#product" onClick={() => setMobileMenuOpen(false)} className="text-sm text-[#A6A19D] hover:text-[#F5F2EF]">
                Product
              </a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="text-sm text-[#A6A19D] hover:text-[#F5F2EF]">
                Features
              </a>
              <a href="#intelligence" onClick={() => setMobileMenuOpen(false)} className="text-sm text-[#A6A19D] hover:text-[#F5F2EF]">
                Intelligence
              </a>
              <a href="#security" onClick={() => setMobileMenuOpen(false)} className="text-sm text-[#A6A19D] hover:text-[#F5F2EF]">
                Security
              </a>
              <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="text-sm text-[#A6A19D] hover:text-[#F5F2EF]">
                Documentation
              </a>
              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-[#F5F2EF] px-4 py-2.5 text-xs font-semibold text-[#0A0A0C]"
              >
                Launch Platform
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="relative z-10">
        {/* ── Hero Section ──────────────────────────────────────────────────────── */}
        <section className="relative overflow-hidden px-6 pb-24 pt-12 md:pb-32 md:pt-16">
          {/* Compact Top Status / Announcement Widget (Ilha-inspired notch bar) */}
          <div className="mx-auto mb-12 max-w-2xl rounded-2xl border border-white/[0.08] bg-[#111113]/95 px-5 py-3.5 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="h-2 w-2 rounded-full bg-[#E08A4A]" />
                <span className="text-xs font-medium text-[#F5F2EF]">Cyber Intelligence Brain</span>
                <span className="font-mono text-[11px] text-[#77716D]">·</span>
                <span className="font-mono text-[11px] text-[#A6A19D]">
                  {liveOverview ? `AI: ${liveOverview.system_health.ai_provider}` : 'AI Engine: Active'}
                </span>
              </div>
              <div className="flex items-center gap-5">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-[#77716D]">POSTURE</span>
                  <DotMatrix total={10} filled={7} activeColor="#C96A3A" />
                </div>
                <span className="font-mono text-[11px] text-[#F0A36B]">
                  {liveOverview ? `${liveOverview.metrics.total_scans} scans` : 'Ready'}
                </span>
              </div>
            </div>
          </div>

          {/* Centered Two-Tone Headline */}
          <div className="mx-auto max-w-5xl text-center">
            <h1 className="text-5xl font-semibold tracking-[-0.04em] leading-[0.98] text-[#F5F2EF] sm:text-7xl lg:text-[92px]">
              See Threats Before
              <span className="block text-[#77716D]">
                They Become <span className="text-[#E08A4A]">Breaches.</span>
              </span>
            </h1>

            <p className="mx-auto mt-7 max-w-2xl text-[15px] leading-relaxed text-[#A6A19D] sm:text-[17px]">
              An intelligent cybersecurity platform combining AI-powered threat detection,
              security intelligence, vulnerability analysis, and autonomous investigation
              in one unified command centre.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2.5 rounded-full bg-[#F5F2EF] px-6 py-3 text-sm font-semibold text-[#0A0A0C] transition hover:bg-[#F0A36B]"
              >
                Explore Cyber Sentinel X
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-[#151517] px-6 py-3 text-sm font-medium text-[#F5F2EF] transition hover:border-[#C96A3A]/50 hover:text-[#F0A36B]"
              >
                Explore Capabilities
              </a>
            </div>

            <p className="mt-4 font-mono text-xs text-[#77716D]">
              Open SOC Access · NVD CVE &amp; MITRE ATT&amp;CK · Zero Account Barrier
            </p>
          </div>

          {/* Custom Cyber Sentinel X macOS-Style Telemetry Interface Preview */}
          <div className="mx-auto mt-14 max-w-4xl rounded-2xl border border-white/[0.08] bg-[#111113]/95 p-5 shadow-[0_32px_80px_-24px_rgba(0,0,0,0.9)] sm:p-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#C96A3A]" />
                <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                <span className="ml-2 font-mono text-xs text-[#A6A19D]">
                  command-centre.telemetry
                </span>
              </div>
              <span className="rounded-full border border-[#C96A3A]/35 bg-[#C96A3A]/10 px-2.5 py-0.5 font-mono text-[11px] text-[#F0A36B]">
                {liveOverview ? 'Live API Telemetry' : 'Conceptual Widget Preview'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-xl border border-white/[0.08] bg-[#151517] p-4">
                <div className="flex items-center justify-between text-xs text-[#77716D]">
                  <span>Threat Intelligence</span>
                  <Radar className="h-4 w-4 text-[#E08A4A]" />
                </div>
                <div className="mt-2 text-xl font-semibold text-[#F5F2EF]">
                  {liveOverview ? `${liveOverview.metrics.total_scans} Recorded` : 'Active Engine'}
                </div>
                <div className="mt-3">
                  <DotMatrix total={20} filled={15} activeColor="#E08A4A" />
                </div>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-[#151517] p-4">
                <div className="flex items-center justify-between text-xs text-[#77716D]">
                  <span>Active Investigations</span>
                  <Shield className="h-4 w-4 text-[#F0A36B]" />
                </div>
                <div className="mt-2 text-xl font-semibold text-[#F5F2EF]">
                  {liveOverview ? `${liveOverview.metrics.open_investigations} Open Cases` : 'Case Timeline'}
                </div>
                <div className="mt-3">
                  <DotMatrix total={20} filled={12} activeColor="#C96A3A" />
                </div>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-[#151517] p-4 sm:col-span-2 lg:col-span-1">
                <div className="flex items-center justify-between text-xs text-[#77716D]">
                  <span>AI Analysis Status</span>
                  <Brain className="h-4 w-4 text-[#E08A4A]" />
                </div>
                <div className="mt-2 text-xl font-semibold capitalize text-[#F5F2EF]">
                  {liveOverview ? liveOverview.system_health.ai_provider : 'Deterministic + LLM'}
                </div>
                <div className="mt-3">
                  <DotMatrix total={20} filled={18} activeColor="#F0A36B" />
                </div>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-[#151517] p-4">
                <div className="flex items-center justify-between text-xs text-[#77716D]">
                  <span>Vulnerability Intel</span>
                  <ShieldAlert className="h-4 w-4 text-[#E08A4A]" />
                </div>
                <div className="mt-1.5 text-sm font-medium text-[#F5F2EF]">NIST NVD v2 + Offline Cache</div>
                <p className="mt-1 text-xs text-[#77716D]">CVSS severity &amp; patch tracking</p>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-[#151517] p-4">
                <div className="flex items-center justify-between text-xs text-[#77716D]">
                  <span>Network Activity</span>
                  <Network className="h-4 w-4 text-[#F0A36B]" />
                </div>
                <div className="mt-1.5 text-sm font-medium text-[#F5F2EF]">Authorised Scope Checks</div>
                <p className="mt-1 text-xs text-[#77716D]">3D segmentation &amp; port audit</p>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-[#151517] p-4">
                <div className="flex items-center justify-between text-xs text-[#77716D]">
                  <span>Security Monitoring</span>
                  <Activity className="h-4 w-4 text-[#C96A3A]" />
                </div>
                <div className="mt-1.5 text-sm font-medium text-[#F5F2EF]">
                  Risk Posture: {liveOverview ? `${liveOverview.metrics.average_risk_score}/100` : 'SSRF & CORS Hardened'}
                </div>
                <p className="mt-1 text-xs text-[#77716D]">Real-time module telemetry</p>
              </div>
            </div>
          </div>

          {/* Warm Ember Horizon Glow */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-64"
            style={{
              background:
                'radial-gradient(ellipse 70% 90% at 50% 100%, rgba(201, 106, 58, 0.28) 0%, rgba(224, 138, 74, 0.08) 45%, transparent 78%)',
            }}
            aria-hidden="true"
          />
        </section>

        {/* ── Alternating Two-Column Feature Sections ───────────────────────────── */}
        <section id="features" className="mx-auto max-w-6xl space-y-24 px-6 py-24">
          {FEATURES.map((feat) => {
            const textBlock = (
              <div className="flex flex-col justify-center">
                <span className="font-mono text-xs uppercase tracking-widest text-[#E08A4A]">
                  {feat.eyebrow}
                </span>
                <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] leading-[1.08] text-[#F5F2EF] sm:text-[44px]">
                  {feat.title}
                </h2>
                <p className="mt-5 text-[15px] leading-relaxed text-[#A6A19D] sm:text-[17px]">
                  {feat.description}
                </p>
                <ul className="mt-6 space-y-2.5 text-sm text-[#A6A19D]">
                  {feat.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C96A3A]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-7">
                  <Link
                    to={feat.route}
                    className="inline-flex items-center gap-2 text-sm font-medium text-[#F0A36B] transition hover:text-[#F5F2EF]"
                  >
                    {feat.cta}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            );

            const visualBlock = (
              <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111113] p-6 sm:p-8">
                <div
                  className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(201,106,58,0.18) 0%, transparent 70%)',
                  }}
                  aria-hidden="true"
                />
                <div className="relative rounded-xl border border-white/[0.08] bg-[#151517] p-5">
                  <div className="mb-5 flex items-center justify-between gap-3 border-b border-white/[0.08] pb-3.5">
                    <div>
                      <div className="text-sm font-semibold text-[#F5F2EF]">{feat.previewTitle}</div>
                      <div className="font-mono text-[11px] text-[#77716D]">Capability Preview</div>
                    </div>
                    <span className="rounded-full border border-[#C96A3A]/35 bg-[#C96A3A]/10 px-2.5 py-0.5 font-mono text-[11px] text-[#F0A36B]">
                      {feat.previewTag}
                    </span>
                  </div>
                  <div className="space-y-4">
                    {feat.metrics.map((m) => (
                      <div key={m.label} className="flex items-center justify-between gap-4">
                        <div>
                          <div className="text-xs text-[#77716D]">{m.label}</div>
                          <div className="text-sm font-medium text-[#F5F2EF]">{m.value}</div>
                        </div>
                        <DotMatrix total={20} filled={m.dots} activeColor="#C96A3A" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );

            return (
              <div
                key={feat.id}
                className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-14"
              >
                {feat.align === 'left' ? (
                  <>
                    {textBlock}
                    {visualBlock}
                  </>
                ) : (
                  <>
                    <div className="order-2 lg:order-1">{visualBlock}</div>
                    <div className="order-1 lg:order-2">{textBlock}</div>
                  </>
                )}
              </div>
            );
          })}
        </section>

        {/* ── Oversized Privacy & Security Statement ────────────────────────────── */}
        <section id="security" className="mx-auto max-w-6xl px-6 py-28 md:py-36">
          <div className="max-w-5xl">
            <h2 className="text-4xl font-semibold tracking-[-0.035em] leading-[1.04] text-[#45413E] sm:text-6xl lg:text-[74px]">
              Intelligence Without Compromising{' '}
              <span className="text-[#C96A3A]">Security.</span>{' '}
              <span className="block">
                Server-isolated keys, SSRF-guarded scans, and{' '}
                <span className="text-[#E08A4A]">evidence-first</span> triage.
              </span>
            </h2>
            <p className="mt-8 max-w-2xl text-[15px] leading-relaxed text-[#A6A19D] sm:text-[17px]">
              Cyber Sentinel X is engineered around responsible defensive analysis: parameterized
              database queries, strict fail-closed SSRF checks on URL and network inspection,
              explicit authorization requirements on target probing, and server-only secret isolation
              so API keys are never exposed in client bundles.
            </p>
          </div>
        </section>

        {/* ── Platform Intelligence Hub (Cyber Intelligence Brain) ───────────────── */}
        <section id="intelligence" className="mx-auto max-w-6xl border-t border-white/[0.08] px-6 py-24">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <span className="font-mono text-xs uppercase tracking-widest text-[#E08A4A]">
                UNIFIED INTELLIGENCE LAYER
              </span>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] leading-[1.08] text-[#F5F2EF] sm:text-[44px]">
                One Cyber Intelligence Brain connecting every module.
              </h2>
            </div>
            <Link
              to="/brain"
              className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-[#151517] px-5 py-2.5 text-xs font-medium text-[#F5F2EF] transition hover:border-[#C96A3A]/50 hover:text-[#F0A36B]"
            >
              Open Intelligence Brain
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#111113] p-6 sm:p-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#C96A3A]/35 bg-[#151517] p-5">
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#C96A3A]/45 bg-[#C96A3A]/15 text-[#F0A36B]">
                  <Brain className="h-6 w-6" />
                </div>
                <div>
                  <div className="text-base font-semibold text-[#F5F2EF]">Cyber Intelligence Brain</div>
                  <div className="text-xs text-[#A6A19D]">
                    Central orchestration, correlation, retrieval, and evidence synthesis
                  </div>
                </div>
              </div>
              <span className="font-mono text-xs text-[#E08A4A]">8 Connected Subsystems</span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {BRAIN_NODES.map((node) => (
                <Link
                  key={node.name}
                  to={node.to}
                  className="group rounded-xl border border-white/[0.08] bg-[#151517] p-4 transition hover:border-[#C96A3A]/50 hover:bg-[#1B1B1E]"
                >
                  <div className="flex items-center justify-between">
                    <span className="h-2 w-2 rounded-full bg-[#C96A3A] transition group-hover:bg-[#F0A36B]" />
                    <ArrowRight className="h-3.5 w-3.5 text-[#77716D] transition group-hover:text-[#F0A36B]" />
                  </div>
                  <div className="mt-3 text-sm font-semibold text-[#F5F2EF]">{node.name}</div>
                  <p className="mt-1 text-xs leading-relaxed text-[#A6A19D]">{node.detail}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ── Platform Preview / Dashboard Section ──────────────────────────────── */}
        <section id="product" className="mx-auto max-w-6xl border-t border-white/[0.08] px-6 py-24">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
            <div>
              <span className="font-mono text-xs uppercase tracking-widest text-[#E08A4A]">
                COMMAND CENTRE PREVIEW
              </span>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] leading-[1.08] text-[#F5F2EF] sm:text-[44px]">
                Built for focused SOC workflows.
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {PREVIEW_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                    activeTab === tab.id
                      ? 'border-[#C96A3A] bg-[#C96A3A]/15 text-[#F0A36B]'
                      : 'border-white/[0.08] bg-[#151517] text-[#A6A19D] hover:text-[#F5F2EF]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#111113] p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
              <div>
                <h3 className="text-lg font-semibold text-[#F5F2EF]">{currentTab.heading}</h3>
                <p className="mt-1 text-xs text-[#A6A19D]">{currentTab.note}</p>
              </div>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-full bg-[#F5F2EF] px-4 py-2 text-xs font-semibold text-[#0A0A0C] transition hover:bg-[#F0A36B]"
              >
                Open Live Command Center
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="rounded-xl border border-white/[0.08] bg-[#151517] p-5 lg:col-span-2">
                <div className="mb-4 flex items-center justify-between text-xs text-[#A6A19D]">
                  <span>Telemetry Signal Profile (Conceptual Preview)</span>
                  <span className="font-mono text-[#E08A4A]">12-Interval Window</span>
                </div>
                <div className="flex h-40 items-end gap-2 pt-4" aria-hidden="true">
                  {currentTab.bars.map((val, idx) => (
                    <div key={idx} className="flex flex-1 flex-col items-center gap-1.5">
                      <div
                        className="w-full rounded-t bg-gradient-to-t from-[#C96A3A]/45 to-[#F0A36B]"
                        style={{ height: `${val}%` }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <Link
                  to="/url-scanner"
                  className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#151517] p-4 transition hover:border-[#C96A3A]/45"
                >
                  <div className="flex items-center gap-3">
                    <Link2 className="h-4 w-4 text-[#E08A4A]" />
                    <div>
                      <div className="text-sm font-medium text-[#F5F2EF]">URL Scanner</div>
                      <div className="text-xs text-[#77716D]">DNS, TLS &amp; Headers</div>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#77716D]" />
                </Link>
                <Link
                  to="/phishing"
                  className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#151517] p-4 transition hover:border-[#C96A3A]/45"
                >
                  <div className="flex items-center gap-3">
                    <MailWarning className="h-4 w-4 text-[#E08A4A]" />
                    <div>
                      <div className="text-sm font-medium text-[#F5F2EF]">Phishing Intelligence</div>
                      <div className="text-xs text-[#77716D]">SPF/DKIM/DMARC Inspection</div>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#77716D]" />
                </Link>
                <Link
                  to="/threat-map"
                  className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#151517] p-4 transition hover:border-[#C96A3A]/45"
                >
                  <div className="flex items-center gap-3">
                    <Globe className="h-4 w-4 text-[#E08A4A]" />
                    <div>
                      <div className="text-sm font-medium text-[#F5F2EF]">3D Global Threat Map</div>
                      <div className="text-xs text-[#77716D]">Interactive WebGL Globe</div>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#77716D]" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ── Access Options & FAQ Two-Column Section ───────────────────────────── */}
        <section id="faq" className="mx-auto max-w-6xl border-t border-white/[0.08] px-6 py-24">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            {/* Left column: Heading + FAQ Accordion */}
            <div className="lg:col-span-5">
              <h2 className="text-3xl font-semibold tracking-[-0.03em] leading-[1.08] text-[#F5F2EF] sm:text-[44px]">
                Open to explore.
                <span className="block text-[#77716D]">Ready to deploy.</span>
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#A6A19D]">
                No fabricated pricing tiers or forced sign-ups. Explore live modules directly or
                deploy with your own environment keys.
              </p>

              <div className="mt-10 divide-y divide-white/[0.08] border-y border-white/[0.08]">
                {FAQS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.q} className="py-4">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between gap-4 text-left text-sm font-medium text-[#F5F2EF] transition hover:text-[#F0A36B]"
                      >
                        <span>{item.q}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[#77716D] transition-transform ${
                            isOpen ? 'rotate-180 text-[#E08A4A]' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <p className="mt-3 text-xs leading-relaxed text-[#A6A19D] sm:text-sm">
                          {item.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right column: Two clean access cards */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-7">
              <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111113] p-6">
                <div>
                  <div className="font-mono text-xs uppercase tracking-wider text-[#A6A19D]">
                    Web Platform
                  </div>
                  <h3 className="mt-2 text-2xl font-semibold text-[#F5F2EF]">Public Command</h3>
                  <p className="mt-2 text-sm text-[#A6A19D]">
                    Immediate access to all implemented security scanners, 3D visualizations, and
                    the Cyber Intelligence Brain.
                  </p>
                  <ul className="mt-6 space-y-3 border-t border-white/[0.08] pt-6 text-xs text-[#A6A19D]">
                    <li className="flex items-center gap-2.5">
                      <ShieldCheck className="h-4 w-4 text-[#E08A4A]" />
                      <span>All 19 interactive SOC &amp; AI modules</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Crosshair className="h-4 w-4 text-[#E08A4A]" />
                      <span>Deterministic rule engine out of the box</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Lock className="h-4 w-4 text-[#E08A4A]" />
                      <span>No account creation required</span>
                    </li>
                  </ul>
                </div>
                <Link
                  to="/dashboard"
                  className="mt-8 inline-flex items-center justify-center gap-2 rounded-full border border-white/[0.12] bg-[#1B1B1E] px-5 py-2.5 text-xs font-semibold text-[#F5F2EF] transition hover:border-[#C96A3A] hover:text-[#F0A36B]"
                >
                  Open Command Center
                </Link>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-[#C96A3A]/45 bg-[#151517] p-6">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs uppercase tracking-wider text-[#F0A36B]">
                      Self-Hosted / BYOK
                    </span>
                    <DotMatrix total={10} filled={8} activeColor="#F0A36B" />
                  </div>
                  <h3 className="mt-2 text-2xl font-semibold text-[#F5F2EF]">Full Stack Control</h3>
                  <p className="mt-2 text-sm text-[#A6A19D]">
                    Configure server-side provider keys, PostgreSQL persistence, and optional
                    X-Admin-Key protection via environment variables.
                  </p>
                  <ul className="mt-6 space-y-3 border-t border-white/[0.08] pt-6 text-xs text-[#A6A19D]">
                    <li className="flex items-center gap-2.5">
                      <Brain className="h-4 w-4 text-[#F0A36B]" />
                      <span>OpenAI, Gemini, Anthropic, or Ollama</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Radar className="h-4 w-4 text-[#F0A36B]" />
                      <span>Optional VirusTotal, AbuseIPDB &amp; NVD keys</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Terminal className="h-4 w-4 text-[#F0A36B]" />
                      <span>Docker &amp; Render Blueprint ready</span>
                    </li>
                  </ul>
                </div>
                <Link
                  to="/settings"
                  className="mt-8 inline-flex items-center justify-center gap-2 rounded-full bg-[#F5F2EF] px-5 py-2.5 text-xs font-semibold text-[#0A0A0C] transition hover:bg-[#F0A36B]"
                >
                  Inspect Configuration
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ── Bottom Closing CTA ────────────────────────────────────────────────── */}
        <section className="relative overflow-hidden border-t border-white/[0.08] px-6 py-28 text-center">
          <div
            className="pointer-events-none absolute inset-0 -z-10"
            style={{
              background:
                'radial-gradient(ellipse 55% 65% at 50% 60%, rgba(201, 106, 58, 0.16) 0%, transparent 72%)',
            }}
            aria-hidden="true"
          />
          <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/[0.12] bg-[#151517]">
            <BrandMark />
          </div>
          <h2 className="text-4xl font-semibold tracking-[-0.035em] text-[#F5F2EF] sm:text-6xl">
            See every signal.
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm text-[#A6A19D]">
            Unified cybersecurity intelligence ready for analysts, researchers, and SOC workflows.
          </p>
          <div className="mt-8">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-full bg-[#F5F2EF] px-6 py-3 text-xs font-semibold text-[#0A0A0C] transition hover:bg-[#F0A36B]"
            >
              Launch Cyber Sentinel X
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      {/* ── Minimal 3-Column Footer ─────────────────────────────────────────────── */}
      <footer className="relative z-10 border-t border-white/[0.08] bg-[#0A0A0C] px-6 py-14">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-[#F5F2EF]">
              <BrandMark />
              <span>Cyber Sentinel X</span>
            </div>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-[#77716D]">
              AI-assisted cybersecurity intelligence and Security Operations Centre platform.
            </p>
            <Link
              to="/dashboard"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#F5F2EF] px-4 py-2 text-xs font-semibold text-[#0A0A0C] transition hover:bg-[#F0A36B]"
            >
              Launch Platform
            </Link>
          </div>

          <div className="md:col-span-4">
            <div className="font-mono text-[11px] uppercase tracking-wider text-[#77716D]">
              Platform Modules
            </div>
            <ul className="mt-3 space-y-2 text-xs text-[#A6A19D]">
              <li><Link to="/dashboard" className="hover:text-[#F0A36B]">Command Center</Link></li>
              <li><Link to="/brain" className="hover:text-[#F0A36B]">Cyber Intelligence Brain</Link></li>
              <li><Link to="/threat-intel" className="hover:text-[#F0A36B]">Threat Intelligence</Link></li>
              <li><Link to="/threat-map" className="hover:text-[#F0A36B]">3D Threat Map</Link></li>
              <li><Link to="/phishing" className="hover:text-[#F0A36B]">Phishing &amp; URL Scanners</Link></li>
              <li><Link to="/mitre-attack" className="hover:text-[#F0A36B]">MITRE ATT&amp;CK</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <div className="font-mono text-[11px] uppercase tracking-wider text-[#77716D]">
              Documentation &amp; Security
            </div>
            <ul className="mt-3 space-y-2 text-xs text-[#A6A19D]">
              <li><Link to="/testing-center" className="hover:text-[#F0A36B]">Testing &amp; Health</Link></li>
              <li><Link to="/model-lab" className="hover:text-[#F0A36B]">Model Perf Lab</Link></li>
              <li><Link to="/settings" className="hover:text-[#F0A36B]">Settings &amp; Audit</Link></li>
              <li>
                <a
                  href="https://cyber-sentinel-x-api.onrender.com/docs"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#F0A36B]"
                >
                  OpenAPI Reference
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/SHUBHAM13-BIT/Cyber-Sentinal-X"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#F0A36B]"
                >
                  GitHub Repository
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-12 flex max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-6 text-[11px] text-[#77716D]">
          <span>© 2026 Cyber Sentinel X. All rights reserved.</span>
          <span>
            Authorised defensive analysis only. Simulated globe telemetry clearly labelled.
          </span>
        </div>
      </footer>
    </div>
  );
}
