export type Severity = 'low' | 'medium' | 'high' | 'critical';

export interface User {
  id: number;
  email: string;
  username: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface GlobeArc {
  id: string;
  source: string;
  srcLat: number;
  srcLng: number;
  target: string;
  dstLat: number;
  dstLng: number;
  severity: Severity;
  category: string;
}

export interface ScanRecord {
  id: number;
  scan_type: string;
  target: string;
  risk_score: number;
  severity: Severity;
  summary: string;
  findings_json?: string;
  ai_analysis?: string;
  created_by: string;
  created_at: string;
}

export interface InvestigationEvent {
  id: number;
  investigation_id: number;
  event_type: string;
  description: string;
  evidence_json: string;
  actor: string;
  created_at: string;
}

export interface Investigation {
  id: number;
  title: string;
  description: string;
  severity: Severity;
  status: 'open' | 'in_progress' | 'contained' | 'closed';
  assigned_to: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  events: InvestigationEvent[];
}

export interface DashboardOverview {
  metrics: {
    total_scans: number;
    total_investigations: number;
    open_investigations: number;
    average_risk_score: number;
    audit_events: number;
  };
  severity_breakdown: Record<Severity, number>;
  scan_type_breakdown: Record<string, number>;
  recent_scans: ScanRecord[];
  recent_investigations: Array<{
    id: number;
    title: string;
    severity: Severity;
    status: string;
    assigned_to: string;
    updated_at: string | null;
  }>;
  globe_arcs: GlobeArc[];
  system_health: {
    api_status: string;
    database_status: string;
    ai_provider: string;
    verification_state?: 'verified' | 'attention_required';
    verification_detail?: string;
    timestamp: string;
  };
}
