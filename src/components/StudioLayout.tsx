import React from 'react';
import { SnowOverlay } from './SnowOverlay';

interface StudioLayoutProps {
  children: React.ReactNode;
  snowEnabled?: boolean;
  className?: string;
}

export const StudioLayout: React.FC<StudioLayoutProps> = ({
  children,
  snowEnabled = true,
  className = '',
}) => {
  return (
    <div className={`relative min-h-screen w-full overflow-hidden bg-[#0B1026] text-slate-100 ${className}`}>
      {/* Deep Studio Radial Gradient Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(circle at 50% -10%, rgba(245, 197, 66, 0.16) 0%, rgba(20, 28, 58, 0.85) 38%, #0B1026 78%, #070A1A 100%)',
        }}
      />

      {/* Left & Right Festive Ambient Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -left-32 top-1/4 z-0 h-96 w-96 rounded-full bg-[#C81D25]/15 blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -right-32 bottom-1/4 z-0 h-96 w-96 rounded-full bg-[#1B7A4E]/15 blur-[130px]"
      />

      {/* Sweeping Overhead Stage Spotlights */}
      <div
        aria-hidden="true"
        className="spotlight-beam spotlight-sweep pointer-events-none fixed inset-x-0 top-0 z-0 h-[55vh]"
      />

      {/* Subtle Gold Stage Rim Dots at Top */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-10 h-1 bg-gradient-to-r from-transparent via-[#F5C542]/60 to-transparent"
      />

      {/* Optional Falling Snow */}
      <SnowOverlay enabled={snowEnabled} />

      {/* Main Content */}
      <div className="relative z-20 flex min-h-screen flex-col">{children}</div>
    </div>
  );
};

export default StudioLayout;
