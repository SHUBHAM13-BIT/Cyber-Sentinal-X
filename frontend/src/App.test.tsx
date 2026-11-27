import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { AuthProvider } from './context/AuthContext';
import { LoginPage } from './pages/LoginPage';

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
});
