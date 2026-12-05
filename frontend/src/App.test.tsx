import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import { SidebarLayout } from './components/layout/SidebarLayout';
import { LandingPage } from './pages/LandingPage';
import SaaSTemplateDemo from '@/components/ui/saa-s-template-demo';

describe('Cyber Sentinel X Public UI', () => {
  it('renders redesigned Ilha-inspired landing page with ember-orange interactions and FAQ accordion', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );
    expect(screen.getAllByText(/See Threats Before/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Intelligence Without Compromising/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Cyber Intelligence Brain/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Agent Operations/i)).not.toBeInTheDocument();

    // Test interactive preview tabs and FAQ accordion
    fireEvent.click(screen.getByRole('button', { name: /Threat Monitoring/i }));
    expect(screen.getByText(/Global Telemetry Vectors/i)).toBeInTheDocument();

    const faqBtn = screen.getByRole('button', { name: /Does the platform support MITRE ATT&CK\?/i });
    fireEvent.click(faqBtn);
    expect(screen.getByText(/maps tactics and techniques/i)).toBeInTheDocument();
  });

  it('renders public SOC sidebar navigation without login, sign-out, or agent directories', () => {
    render(
      <MemoryRouter>
        <SidebarLayout />
      </MemoryRouter>
    );
    expect(screen.getAllByText(/CYBER SENTINEL X/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Public SOC Access/i)).toBeInTheDocument();
    expect(screen.queryByText(/Agent Operations/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Agent Operations/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Sign Out/i })).not.toBeInTheDocument();
  });

  it('renders integrated saa-s-template demo cleanly without auth buttons', () => {
    render(<SaaSTemplateDemo />);
    expect(screen.getByText(/Give your big idea/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Sign in/i })).not.toBeInTheDocument();
    const toggleBtn = screen.getByRole('button', { name: /Toggle menu/i });
    fireEvent.click(toggleBtn);
    expect(screen.getAllByText(/Capabilities/i).length).toBeGreaterThan(1);
  });
});
