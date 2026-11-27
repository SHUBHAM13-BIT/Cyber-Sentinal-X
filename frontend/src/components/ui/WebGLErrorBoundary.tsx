import React from 'react';
import { Globe } from 'lucide-react';
import { GlassPanel } from './GlassPanel';

interface Props {
  title: string;
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
}

export class WebGLErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <GlassPanel className="flex h-[320px] flex-col items-center justify-center p-6 text-center">
          <Globe className="mb-3 h-10 w-10 text-[#00D4FF]/60" />
          <div className="font-display text-sm font-semibold text-white">
            {this.props.title} — 2D Fallback Active
          </div>
          <p className="mt-1 max-w-sm text-xs text-slate-400">
            WebGL context is unavailable on this device. Telemetry and controls remain fully operational.
          </p>
        </GlassPanel>
      );
    }
    return this.props.children;
  }
}
