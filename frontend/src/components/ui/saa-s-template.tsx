import React from "react";
import { ArrowRight, Menu, ShieldCheck, X } from "lucide-react";

// Inline Button Component
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "secondary" | "ghost" | "gradient";
  size?: "default" | "sm" | "lg";
  children: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "default", size = "default", className = "", children, ...props }, ref) => {
    const baseStyles =
      "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50";

    const variants = {
      default: "bg-white text-black hover:bg-gray-100",
      secondary: "bg-gray-800 text-white hover:bg-gray-700",
      ghost: "hover:bg-gray-800/50 text-white",
      gradient:
        "bg-gradient-to-b from-white via-white/95 to-white/60 text-black hover:scale-105 active:scale-95",
    };

    const sizes = {
      default: "h-10 px-4 py-2 text-sm",
      sm: "h-10 px-5 text-sm",
      lg: "h-12 px-8 text-base",
    };

    return (
      <button
        ref={ref}
        className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";

export interface NavigationProps {
  brandName?: string;
  onSignIn?: () => void;
  onSignUp?: () => void;
}

// Navigation Component
export const Navigation = React.memo(
  ({ brandName = "Cyber Sentinel X", onSignIn, onSignUp }: NavigationProps) => {
    const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

    return (
      <header className="fixed top-0 w-full z-50 border-b border-gray-800/50 bg-[#070B14]/85 backdrop-blur-md">
        <nav className="max-w-7xl mx-auto px-6 py-4" aria-label="Primary Navigation">
          <div className="flex items-center justify-between">
            <a href="#top" className="flex items-center gap-2.5 text-lg font-semibold text-white">
              <ShieldCheck className="h-5 w-5 text-[#00D4FF]" />
              <span>{brandName}</span>
            </a>

            <div className="hidden md:flex items-center justify-center gap-8 absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
              <a
                href="#capabilities"
                className="text-sm text-white/60 hover:text-white transition-colors"
              >
                Capabilities
              </a>
              <a
                href="#platform"
                className="text-sm text-white/60 hover:text-white transition-colors"
              >
                Platform
              </a>
              <a
                href="#architecture"
                className="text-sm text-white/60 hover:text-white transition-colors"
              >
                Architecture
              </a>
            </div>

            <div className="hidden md:flex items-center gap-3">
              <Button type="button" variant="ghost" size="sm" onClick={onSignIn}>
                Sign in
              </Button>
              <Button type="button" variant="default" size="sm" onClick={onSignUp}>
                Get Started
              </Button>
            </div>

            <button
              type="button"
              className="md:hidden text-white"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </nav>

        {mobileMenuOpen && (
          <div className="md:hidden bg-[#070B14]/95 backdrop-blur-md border-t border-gray-800/50 animate-[slideDown_0.3s_ease-out]">
            <div className="px-6 py-4 flex flex-col gap-4">
              <a
                href="#capabilities"
                className="text-sm text-white/60 hover:text-white transition-colors py-2"
                onClick={() => setMobileMenuOpen(false)}
              >
                Capabilities
              </a>
              <a
                href="#platform"
                className="text-sm text-white/60 hover:text-white transition-colors py-2"
                onClick={() => setMobileMenuOpen(false)}
              >
                Platform
              </a>
              <a
                href="#architecture"
                className="text-sm text-white/60 hover:text-white transition-colors py-2"
                onClick={() => setMobileMenuOpen(false)}
              >
                Architecture
              </a>
              <div className="flex flex-col gap-2 pt-4 border-t border-gray-800/50">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onSignIn?.();
                  }}
                >
                  Sign in
                </Button>
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onSignUp?.();
                  }}
                >
                  Get Started
                </Button>
              </div>
            </div>
          </div>
        )}
      </header>
    );
  }
);

Navigation.displayName = "Navigation";

export interface HeroProps {
  badgeText?: string;
  badgeLinkText?: string;
  badgeHref?: string;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  ctaLabel?: string;
  onCtaClick?: () => void;
}

// Hero Component
export const Hero = React.memo(
  ({
    badgeText = "3D Cyber Intelligence Command Center",
    badgeLinkText = "Explore capabilities",
    badgeHref = "#capabilities",
    title = (
      <>
        Give your big idea <br />
        the website it deserves
      </>
    ),
    subtitle = (
      <>
        AI-assisted cybersecurity intelligence and SOC operations platform with 3D threat
        mapping, phishing detection, and MITRE ATT&amp;CK analytics.
      </>
    ),
    ctaLabel = "Get started",
    onCtaClick,
  }: HeroProps) => {
    return (
      <section
        id="top"
        className="saas-template-hero relative flex flex-col items-center justify-start px-6 pt-32 pb-16 md:pt-36 md:pb-20"
        style={{
          animation: "fadeIn 0.6s ease-out",
        }}
      >
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap');

          .saas-template-root, .saas-template-root * {
            font-family: 'Poppins', sans-serif;
          }

          @keyframes fadeIn {
            from {
              opacity: 0;
              transform: translateY(10px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          @keyframes slideDown {
            from {
              opacity: 0;
              transform: translateY(-10px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
        `}</style>

        <aside className="mb-8 inline-flex flex-wrap items-center justify-center gap-2 px-4 py-2 rounded-full border border-gray-700 bg-gray-800/50 backdrop-blur-sm max-w-full">
          <span className="text-xs text-center whitespace-nowrap" style={{ color: "#9ca3af" }}>
            {badgeText}
          </span>
          <a
            href={badgeHref}
            className="flex items-center gap-1 text-xs hover:text-white transition-all active:scale-95 whitespace-nowrap"
            style={{ color: "#00D4FF" }}
            aria-label={badgeLinkText}
          >
            {badgeLinkText}
            <ArrowRight size={12} />
          </a>
        </aside>

        <h1
          className="text-4xl md:text-5xl lg:text-6xl font-medium text-center max-w-3xl px-6 leading-tight mb-6"
          style={{
            background: "linear-gradient(to bottom, #ffffff, #ffffff, rgba(255, 255, 255, 0.6))",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
            letterSpacing: "-0.04em",
          }}
        >
          {title}
        </h1>

        <p
          className="text-sm md:text-base text-center max-w-2xl px-6 mb-10"
          style={{ color: "#9ca3af" }}
        >
          {subtitle}
        </p>

        <div className="flex items-center gap-4 relative z-10 mb-16">
          <Button
            type="button"
            variant="gradient"
            size="lg"
            className="rounded-lg flex items-center justify-center"
            aria-label={ctaLabel}
            onClick={onCtaClick}
          >
            {ctaLabel}
            <ArrowRight size={16} />
          </Button>
        </div>

        <div id="platform" className="w-full max-w-5xl relative pb-12">
          <div
            className="absolute left-1/2 w-[90%] pointer-events-none z-0"
            style={{
              top: "-23%",
              transform: "translateX(-50%)",
            }}
            aria-hidden="true"
          >
            <img
              src="https://cdn.21st.dev/assets/mirror/ab/abe6d8090cc14780b846eee062024e4e03274c99d38188554239cd312a7180fa.png"
              alt=""
              className="w-full h-auto"
              loading="eager"
            />
          </div>

          <div className="relative z-10 rounded-xl border border-gray-800/80 overflow-hidden shadow-2xl">
            <img
              src="https://cdn.21st.dev/assets/mirror/a9/a9c7043f8f41ca34d70f771cba29b4ba6d11ef8f5f51c90d21f220fea109d6af.png"
              alt="Cyber Sentinel X command center preview showing threat intelligence and analytics"
              className="w-full h-auto"
              loading="eager"
              onError={(e) => {
                e.currentTarget.src = "/og-image.svg";
              }}
            />
          </div>
        </div>
      </section>
    );
  }
);

Hero.displayName = "Hero";

export interface ComponentProps {
  onSignIn?: () => void;
  onSignUp?: () => void;
  heroProps?: HeroProps;
  children?: React.ReactNode;
}

// Main Component
export default function Component({
  onSignIn,
  onSignUp,
  heroProps,
  children,
}: ComponentProps = {}) {
  return (
    <main className="saas-template-root min-h-screen bg-[#070B14] text-white">
      <Navigation onSignIn={onSignIn} onSignUp={onSignUp} />
      <Hero onCtaClick={onSignIn} {...heroProps} />
      {children}
    </main>
  );
}
