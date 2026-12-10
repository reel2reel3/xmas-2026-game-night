import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, Smartphone, Tv, X, Wifi } from 'lucide-react';

interface QRCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomCode: string;
  showOnTV?: boolean;
  onToggleShowOnTV?: () => void;
}

export const QRCodeModal: React.FC<QRCodeModalProps> = ({
  isOpen,
  onClose,
  roomCode,
  showOnTV = false,
  onToggleShowOnTV,
}) => {
  const defaultOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
  const [customOrigin, setCustomOrigin] = useState<string>(defaultOrigin);
  const [copied, setCopied] = useState<boolean>(false);

  const buzzerUrl = useMemo(() => {
    const cleanBase = customOrigin.replace(/\/+$/, '');
    return `${cleanBase}/buzzer/${roomCode}`;
  }, [customOrigin, roomCode]);

  if (!isOpen) return null;

  const isLocalhost =
    customOrigin.includes('localhost') || customOrigin.includes('127.0.0.1');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buzzerUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Phone Buzzer QR Code"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#070A1A]/80 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="glass-panel gold-border-glow relative w-full max-w-lg rounded-3xl p-6 text-center sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close QR Modal"
          className="absolute right-4 top-4 rounded-full p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#F5C542]/30 bg-[#F5C542]/10 px-3.5 py-1 text-xs font-bold tracking-widest text-[#F5C542] uppercase">
          <Smartphone className="h-3.5 w-3.5" />
          Guest Phone Buzzer
        </div>

        <h2 className="font-display text-3xl font-black text-white">
          Scan to Join Studio
        </h2>
        <p className="mt-1.5 text-sm text-slate-300">
          Guests scan with their phone camera to buzz in live on the TV!
        </p>

        {/* Crisp White QR Frame */}
        <div className="mx-auto my-6 inline-flex flex-col items-center rounded-2xl border-4 border-[#F5C542] bg-white p-4 shadow-2xl">
          <QRCodeSVG
            value={buzzerUrl}
            size={220}
            level="M"
            bgColor="#FFFFFF"
            fgColor="#0B1026"
          />
          <div className="mt-3 flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-[#0B1026] uppercase">
            <span>Room Code:</span>
            <span className="font-mono-score rounded bg-[#0B1026] px-2 py-0.5 text-sm font-black text-[#F5C542]">
              {roomCode}
            </span>
          </div>
        </div>

        {/* URL & Copy */}
        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0B1026]/80 px-3 py-2 text-left">
          <span className="min-w-0 flex-1 truncate font-mono text-xs text-slate-300">
            {buzzerUrl}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#F5C542] hover:text-[#0B1026]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy
              </>
            )}
          </button>
        </div>

        {/* Helpful LAN IP Override when running on localhost */}
        {isLocalhost && (
          <div className="mt-4 rounded-xl border border-amber-400/25 bg-amber-400/10 p-3 text-left text-xs text-amber-200">
            <div className="mb-1.5 flex items-center gap-1.5 font-bold">
              <Wifi className="h-3.5 w-3.5 shrink-0" />
              Playing on Home Wi-Fi?
            </div>
            <p className="text-amber-100/80">
              Phones cannot open <code className="font-mono">localhost</code>. Replace the
              address below with your computer&apos;s local IP (e.g.{' '}
              <code className="font-mono">http://192.168.1.42:5173</code>) to update the QR
              code:
            </p>
            <input
              type="text"
              value={customOrigin}
              onChange={(e) => setCustomOrigin(e.target.value)}
              className="mt-2 w-full rounded-lg border border-amber-300/30 bg-[#0B1026]/80 px-2.5 py-1.5 font-mono text-xs text-white focus:border-[#F5C542] focus:outline-none"
            />
          </div>
        )}

        {/* Pin QR on TV Toggle */}
        {onToggleShowOnTV && (
          <div className="mt-5 flex justify-center">
            <button
              type="button"
              onClick={onToggleShowOnTV}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition ${
                showOnTV
                  ? 'bg-[#1B7A4E] text-white shadow-lg shadow-[#1B7A4E]/30 hover:brightness-110'
                  : 'border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
              }`}
            >
              <Tv className="h-4 w-4" />
              {showOnTV ? 'QR Corner Card: Visible on TV' : 'Pin QR Corner Card on TV'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default QRCodeModal;
