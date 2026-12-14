import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { FileText, CheckCircle2, XCircle, Loader2, Download, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/cn';

interface PassportData {
  bundle: Record<string, unknown>;
  evidenceHash: string;
  storedHash: string | null;
  hashMatch: boolean | null;
  stellarEvidenceTxHash: string | null;
  _verification: string;
}

export function PassportPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<PassportData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/passports/payments/${id}/passport`);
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
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-5 h-5 animate-spin text-ink-muted" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-8 text-center">
        <p className="text-ink-secondary">Passport not found.</p>
        <Link to="/dashboard" className="btn-secondary mt-4 inline-flex">Back</Link>
      </div>
    );
  }

  const bundle = data.bundle as Record<string, Record<string, unknown>>;

  return (
    <div className="max-w-2xl mx-auto px-6 py-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-ink rounded-lg flex items-center justify-center">
            <FileText className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-lg">Recovery Passport</h1>
            <p className="text-xs text-ink-muted">Payment evidence record</p>
          </div>
        </div>
        <button className="btn-secondary text-xs" onClick={download}>
          <Download className="w-3.5 h-3.5" />
          Download
        </button>
      </div>

      {/* Simulated notice */}
      {bundle.isSimulated && (
        <div className="simulated-badge mb-4 w-fit">⚠ Simulated payment evidence</div>
      )}

      {/* Hash integrity */}
      <div className={cn(
        'card p-5 mb-4 border',
        data.hashMatch === true ? 'border-success/20' :
        data.hashMatch === false ? 'border-danger/20' : 'border-border',
      )}>
        <div className="flex items-center gap-2.5 mb-3">
          {data.hashMatch === true && <CheckCircle2 className="w-4 h-4 text-success" />}
          {data.hashMatch === false && <XCircle className="w-4 h-4 text-danger" />}
          {data.hashMatch === null && <AlertCircle className="w-4 h-4 text-ink-muted" />}
          <p className="font-semibold text-sm">
            {data.hashMatch === true && 'Evidence integrity verified'}
            {data.hashMatch === false && 'Evidence mismatch — record may have been modified'}
            {data.hashMatch === null && 'Evidence not yet anchored'}
          </p>
        </div>

        <div className="space-y-2">
          <div>
            <p className="text-xs text-ink-muted mb-0.5">Computed hash</p>
            <p className="text-xs font-mono break-all text-ink-secondary">{data.evidenceHash}</p>
          </div>
          {data.storedHash && (
            <div>
              <p className="text-xs text-ink-muted mb-0.5">Stored hash</p>
              <p className="text-xs font-mono break-all text-ink-secondary">{data.storedHash}</p>
            </div>
          )}
          {data.stellarEvidenceTxHash && (
            <div>
              <p className="text-xs text-ink-muted mb-0.5">Stellar evidence tx</p>
              <p className="text-xs font-mono text-ink-secondary">{data.stellarEvidenceTxHash}</p>
            </div>
          )}
        </div>

        <p className="text-[11px] text-ink-muted mt-3 italic">{data._verification}</p>
      </div>

      {/* Evidence sections */}
      {[
        { title: 'Payment ID', value: bundle.paymentId },
        { title: 'QR hash', value: bundle.recipientQrHash },
      ].map((item) => (
        <div key={item.title as string} className="card p-4 mb-3">
          <p className="text-xs text-ink-muted mb-1">{item.title}</p>
          <p className="text-xs font-mono break-all">{String(item.value)}</p>
        </div>
      ))}

      {/* Quote */}
      {bundle.quote && (
        <div className="card p-5 mb-3">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted mb-3">Quote snapshot</p>
          <div className="space-y-2">
            {Object.entries(bundle.quote).map(([k, v]) => (
              <div key={k} className="flex justify-between items-center">
                <span className="text-xs text-ink-secondary">{k}</span>
                <span className="text-xs font-mono">{String(v)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Escrow */}
      {bundle.escrow && (
        <div className="card p-5 mb-3">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted mb-3">Escrow</p>
          <div className="space-y-2">
            {Object.entries(bundle.escrow).filter(([, v]) => v != null).map(([k, v]) => (
              <div key={k} className="flex justify-between items-center">
                <span className="text-xs text-ink-secondary">{k}</span>
                <span className="text-xs font-mono">{String(v)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recovery */}
      {bundle.recovery && (
        <div className="card p-5 mb-3">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted mb-3">Recovery decision</p>
          <div className="space-y-2">
            {Object.entries(bundle.recovery).filter(([, v]) => v != null).map(([k, v]) => (
              <div key={k} className="flex justify-between items-center">
                <span className="text-xs text-ink-secondary">{k}</span>
                <span className="text-xs font-mono">{String(v)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* State history */}
      {Array.isArray(bundle.stateHistory) && bundle.stateHistory.length > 0 && (
        <div className="card p-5 mb-3">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted mb-3">State history</p>
          <div className="space-y-2">
            {(bundle.stateHistory as Array<Record<string, unknown>>).map((h, i) => (
              <div key={i} className="text-xs flex items-center gap-2">
                <span className="font-mono text-ink-muted">{h.from as string}</span>
                <span className="text-ink-muted">→</span>
                <span className="font-mono font-medium">{h.to as string}</span>
                <span className="text-ink-muted ml-auto">{new Date(h.at as string).toLocaleTimeString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4">
        <Link to={`/payments/${id}`} className="btn-secondary text-xs">
          ← Back to payment
        </Link>
      </div>
    </div>
  );
}
