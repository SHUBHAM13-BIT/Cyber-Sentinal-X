import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import { AuthProvider } from './context/AuthContext';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import SaaSTemplateDemo from '@/components/ui/saa-s-template-demo';

describe('Cyber Sentinel X UI', () => {
  it('renders login page with SOC branding and form controls', () => {
    render(
      <AuthProvider>
        <LoginPage />
      </AuthProvider>
    );
    expect(screen.getByText(/Access SOC Platform/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText('analyst')).toBeInTheDocument();
  });

  it('switches cleanly to Register Analyst mode and clears prefilled dev username', () => {
    render(
      <AuthProvider>
        <LoginPage />
      </AuthProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: /Register Analyst/i }));
    expect(screen.getByRole('button', { name: /Create Analyst Account/i })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('analyst')).toHaveValue('');
  });

  it('renders integrated saa-s-template demo with responsive navigation toggle', () => {
    render(<SaaSTemplateDemo />);
    expect(screen.getByText(/Give your big idea/i)).toBeInTheDocument();
    const toggleBtn = screen.getByRole('button', { name: /Toggle menu/i });
    fireEvent.click(toggleBtn);
    expect(screen.getAllByText(/Capabilities/i).length).toBeGreaterThan(1);
  });

  it('renders Cyber Sentinel X public landing page with SOC capabilities', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );
    expect(screen.getByText(/Defend smarter with/i)).toBeInTheDocument();
    expect(screen.getByText(/Core SOC Capabilities/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Access SOC Platform/i })).toBeInTheDocument();
  });
});
