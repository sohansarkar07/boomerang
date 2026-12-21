/**
 * Passport Page - Polished Fintech Redesign
 * 
 * Recovery passport with evidence verification
 */

import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  FileText, CheckCircle2, XCircle, Loader2, Download, AlertCircle,
  Home, TrendingUp, Compass, User, Shield,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import '../styles/institutional-redesign.css';

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';

interface PassportData {
  bundle: Record<string, unknown>;
  evidenceHash: string;
  storedHash: string | null;
  hashMatch: boolean | null;
  stellarEvidenceTxHash: string | null;
  _verification: string;
}

export function PassportPageRedesign() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<PassportData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`${BASE}/api/passports/payments/${id}/passport`, {
          credentials: 'include',
        });
        if (res.ok) {
          const d = await res.json();
          setData(d.data);
        }
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  function download() {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `boomerang-passport-${id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <div className="min-h-screen pb-28 lg:pb-10" style={{ background: 'linear-gradient(180deg, #C5E27A 0%, #A9D26A 100%)' }}>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin" style={{ color: '#111' }} />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen pb-28 lg:pb-10" style={{ background: 'linear-gradient(180deg, #C5E27A 0%, #A9D26A 100%)' }}>
        <div className="max-w-2xl mx-auto px-6 py-8 text-center">
          <p className="text-sm mb-4" style={{ color: '#7A7F7A' }}>Passport not found.</p>
          <Link 
            to="/dashboard" 
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-semibold transition-all"
            style={{ background: 'white', color: '#111' }}
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const bundle = data.bundle as Record<string, Record<string, unknown>>;

  return (
    <div className="min-h-screen pb-28 lg:pb-10" style={{ background: 'linear-gradient(180deg, #C5E27A 0%, #A9D26A 100%)' }}>
      
      {/* Main Content */}
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-6 md:py-8">
        <div className="max-w-2xl mx-auto">
          
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-6 md:mb-8">
            <div className="flex items-center gap-3">
              <div 
                className="w-14 h-14 rounded-full flex items-center justify-center shrink-0"
                style={{ background: '#111' }}
              >
                <FileText className="w-7 h-7 text-white" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider mb-1" style={{ color: '#7A7F7A' }}>
                  EVIDENCE RECORD
                </p>
                <h1 className="text-2xl md:text-3xl font-bold" style={{ letterSpacing: '-0.02em', color: '#111' }}>
                  Recovery Passport
                </h1>
              </div>
            </div>
            <button 
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
              onClick={download}
              style={{ background: 'white', color: '#111' }}
            >
              <Download className="w-4 h-4" />
              Download JSON
            </button>
          </div>

          {/* Simulated notice */}
          {bundle.isSimulated && (
            <div className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold mb-4" style={{ background: '#FFF4E5', color: '#FF9500' }}>
              ⚠ Simulated payment evidence
            </div>
          )}

          {/* Hash integrity */}
          <div 
            className={cn('rounded-[28px] p-6 md:p-8 mb-4')}
            style={{ 
              background: data.hashMatch === true ? '#E6F7EB' : data.hashMatch === false ? '#FEE5E5' : 'white',
              border: `2px solid ${data.hashMatch === true ? '#3FB95020' : data.hashMatch === false ? '#E5484D20' : 'rgba(0,0,0,0.06)'}`
            }}
          >
            <div className="flex items-center gap-3 mb-4">
              {data.hashMatch === true && <CheckCircle2 className="w-6 h-6" style={{ color: '#3FB950' }} />}
              {data.hashMatch === false && <XCircle className="w-6 h-6" style={{ color: '#E5484D' }} />}
              {data.hashMatch === null && <AlertCircle className="w-6 h-6" style={{ color: '#7A7F7A' }} />}
              <p className="text-lg font-bold" style={{ color: '#111' }}>
                {data.hashMatch === true && 'Evidence Integrity Verified'}
                {data.hashMatch === false && 'Evidence Mismatch'}
                {data.hashMatch === null && 'Evidence Not Yet Anchored'}
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#7A7F7A' }}>
                  Computed Hash
                </p>
                <p className="text-xs font-mono break-all p-3 rounded-2xl" style={{ background: 'rgba(0,0,0,0.03)', color: '#111' }}>
                  {data.evidenceHash}
                </p>
              </div>
              {data.storedHash && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#7A7F7A' }}>
                    Stored Hash
                  </p>
                  <p className="text-xs font-mono break-all p-3 rounded-2xl" style={{ background: 'rgba(0,0,0,0.03)', color: '#111' }}>
                    {data.storedHash}
                  </p>
                </div>
              )}
              {data.stellarEvidenceTxHash && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#7A7F7A' }}>
                    Stellar Evidence Transaction
                  </p>
                  <a
                    href={`https://stellar.expert/explorer/testnet/tx/${data.stellarEvidenceTxHash}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-mono break-all p-3 rounded-2xl block hover:underline"
                    style={{ background: 'rgba(0,0,0,0.03)', color: '#3FB950' }}
                  >
                    {data.stellarEvidenceTxHash}
                  </a>
                </div>
              )}
            </div>

            <div className="mt-4 pt-4 flex items-start gap-2 text-xs italic" style={{ borderTop: '1px solid rgba(0,0,0,0.1)', color: '#7A7F7A' }}>
              <Shield className="w-4 h-4 mt-0.5 shrink-0" />
              <p>{data._verification}</p>
            </div>
          </div>

          {/* Evidence sections */}
          {[
            { title: 'Payment ID', value: bundle.paymentId },
            { title: 'QR Hash', value: bundle.recipientQrHash },
          ].map((item) => (
            <div 
              key={item.title as string} 
              className="rounded-[28px] p-6 mb-3"
              style={{ background: 'white' }}
            >
              <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#7A7F7A' }}>
                {item.title}
              </p>
              <p className="text-xs font-mono break-all p-3 rounded-2xl" style={{ background: '#F3F5EF', color: '#111' }}>
                {String(item.value)}
              </p>
            </div>
          ))}

          {/* Quote */}
          {bundle.quote && (
            <div 
              className="rounded-[28px] p-6 mb-3"
              style={{ background: 'white' }}
            >
              <p className="text-xs font-semibold uppercase tracking-wider mb-4" style={{ color: '#7A7F7A' }}>
                Quote Snapshot
              </p>
              <div className="space-y-2.5">
                {Object.entries(bundle.quote).map(([k, v]) => (
                  <div key={k} className="flex justify-between items-center">
                    <span className="text-sm" style={{ color: '#7A7F7A' }}>{k}</span>
                    <span className="text-sm font-mono font-semibold" style={{ color: '#111' }}>{String(v)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Escrow */}
          {bundle.escrow && (
            <div 
              className="rounded-[28px] p-6 mb-3"
              style={{ background: 'white' }}
            >
              <p className="text-xs font-semibold uppercase tracking-wider mb-4" style={{ color: '#7A7F7A' }}>
                Escrow Details
              </p>
              <div className="space-y-2.5">
                {Object.entries(bundle.escrow).filter(([, v]) => v != null).map(([k, v]) => (
                  <div key={k} className="flex justify-between items-center">
                    <span className="text-sm" style={{ color: '#7A7F7A' }}>{k}</span>
                    <span className="text-sm font-mono font-semibold" style={{ color: '#111' }}>{String(v)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recovery */}
          {bundle.recovery && (
            <div 
              className="rounded-[28px] p-6 mb-3"
              style={{ background: 'white' }}
            >
              <p className="text-xs font-semibold uppercase tracking-wider mb-4" style={{ color: '#7A7F7A' }}>
                Recovery Decision
              </p>
              <div className="space-y-2.5">
                {Object.entries(bundle.recovery).filter(([, v]) => v != null).map(([k, v]) => (
                  <div key={k} className="flex justify-between items-center">
                    <span className="text-sm" style={{ color: '#7A7F7A' }}>{k}</span>
                    <span className="text-sm font-mono font-semibold" style={{ color: '#111' }}>{String(v)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* State history */}
          {Array.isArray(bundle.stateHistory) && bundle.stateHistory.length > 0 && (
            <div 
              className="rounded-[28px] p-6 mb-3"
              style={{ background: 'white' }}
            >
              <p className="text-xs font-semibold uppercase tracking-wider mb-4" style={{ color: '#7A7F7A' }}>
                State History
              </p>
              <div className="space-y-3">
                {(bundle.stateHistory as Array<Record<string, unknown>>).map((h, i) => (
                  <div key={i} className="flex items-center gap-3 text-sm">
                    <span className="font-mono px-3 py-1 rounded-full" style={{ background: '#F3F5EF', color: '#7A7F7A' }}>
                      {h.from as string}
                    </span>
                    <span style={{ color: '#7A7F7A' }}>→</span>
                    <span className="font-mono font-semibold px-3 py-1 rounded-full" style={{ background: '#E6F7EB', color: '#111' }}>
                      {h.to as string}
                    </span>
                    <span className="text-xs ml-auto" style={{ color: '#7A7F7A' }}>
                      {new Date(h.at as string).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6">
            <Link 
              to={`/payments/${id}`} 
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
              style={{ background: 'white', color: '#111' }}
            >
              ← Back to Payment
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <div 
        className="lg:hidden fixed bottom-0 left-0 right-0 z-50 flex justify-center"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div 
          className="w-full max-w-[480px] h-[72px] rounded-t-[32px] grid grid-cols-4"
          style={{ 
            background: 'white',
            boxShadow: '0 -10px 30px rgba(0,0,0,0.08)'
          }}
        >
          <Link to="/dashboard" className="flex flex-col items-center justify-center" aria-label="Home">
            <Home className="w-5 h-5" style={{ color: '#7A7F7A' }} />
            <span className="text-[10px] mt-1" style={{ color: '#7A7F7A' }}>Home</span>
          </Link>

          <Link to="/analytics" className="flex flex-col items-center justify-center" aria-label="Stats">
            <TrendingUp className="w-5 h-5" style={{ color: '#7A7F7A' }} />
            <span className="text-[10px] mt-1" style={{ color: '#7A7F7A' }}>Stats</span>
          </Link>

          <Link to="/institutional" className="flex flex-col items-center justify-center" aria-label="Explore">
            <Compass className="w-5 h-5" style={{ color: '#7A7F7A' }} />
            <span className="text-[10px] mt-1" style={{ color: '#7A7F7A' }}>Explore</span>
          </Link>

          <Link to="/profile" className="flex flex-col items-center justify-center" aria-label="Profile">
            <User className="w-5 h-5" style={{ color: '#7A7F7A' }} />
            <span className="text-[10px] mt-1" style={{ color: '#7A7F7A' }}>Profile</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
