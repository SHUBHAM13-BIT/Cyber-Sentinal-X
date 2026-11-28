import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import { SidebarLayout } from './components/layout/SidebarLayout';
import SaaSTemplateDemo from '@/components/ui/saa-s-template-demo';

describe('Cyber Sentinel X Public UI', () => {
  it('renders public SOC sidebar navigation without login or sign-out controls', () => {
    render(
      <MemoryRouter>
        <SidebarLayout />
      </MemoryRouter>
    );
    expect(screen.getAllByText(/CYBER SENTINEL X/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Public SOC Access/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Sign Out/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Access SOC Platform/i })).not.toBeInTheDocument();
  });

  it('renders integrated saa-s-template demo with responsive navigation toggle and no auth buttons', () => {
    render(<SaaSTemplateDemo />);
    expect(screen.getByText(/Give your big idea/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Sign in/i })).not.toBeInTheDocument();
    const toggleBtn = screen.getByRole('button', { name: /Toggle menu/i });
    fireEvent.click(toggleBtn);
    expect(screen.getAllByText(/Capabilities/i).length).toBeGreaterThan(1);
  });
});
