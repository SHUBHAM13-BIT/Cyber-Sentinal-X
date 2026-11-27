import { useEffect, useState } from 'react';

interface DecryptedTextProps {
  text: string;
  speed?: number;
  className?: string;
}

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&*';

/**
 * React Bits-inspired DecryptedText animation for SOC headings & telemetry.
 */
export function DecryptedText({ text, speed = 28, className = '' }: DecryptedTextProps) {
  const [displayed, setDisplayed] = useState(text);

  useEffect(() => {
    let iteration = 0;
    const interval = window.setInterval(() => {
      setDisplayed(
        text
          .split('')
          .map((char, idx) => {
            if (char === ' ') return ' ';
            if (idx < iteration) return text[idx];
            return CHARS[Math.floor(Math.random() * CHARS.length)];
          })
          .join('')
      );
      iteration += 1 / 2;
      if (iteration >= text.length) {
        window.clearInterval(interval);
        setDisplayed(text);
      }
    }, speed);

    return () => window.clearInterval(interval);
  }, [text, speed]);

  return <span className={className}>{displayed}</span>;
}
