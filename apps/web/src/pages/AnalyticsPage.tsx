import { useEffect, useState } from 'react';
import { BarChart2, TrendingUp, Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

interface ProviderStats {
  total: number;
  completed: number;
  failed: number;
  refunded: number;
  unknown: number;
  inProgress: number;
  successRate: string | null;
}

export function AnalyticsPage() {
  const [stats, setStats] = useState<ProviderStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/analytics/providers');
        if (res.ok) {
          const d = await res.json();
          setStats(d.data);
        }
      } catch {
        // Backend offline
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 animate-fade-in">
      <div className="mb-8">
        <div className="section-label mb-4 w-fit">
          <span className="w-1.5 h-1.5 rounded-full bg-success" />
          Live data from PostgreSQL
        </div>
        <h1 className="text-2xl font-bold tracking-tight mb-1">Analytics</h1>
        <p className="text-sm text-ink-secondary">
          Provider reliability metrics — calculated from actual stored records.
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-5 h-5 animate-spin text-ink-muted" />
        </div>
      ) : stats ? (
        <div className="space-y-4">
          {/* Success rate hero */}
          {stats.successRate && (
            <div className="card p-6 flex items-center gap-6">
              <div>
                <p className="text-xs text-ink-muted mb-1">Verified success rate</p>
                <p className="text-display-md tabular-nums">{stats.successRate}%</p>
                <p className="text-xs text-ink-secondary mt-1">
                  Based on {stats.total} payments
                </p>
              </div>
              <div className="flex-1" />
              <div className="w-12 h-12 bg-success-bg rounded-xl flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-success" />
              </div>
            </div>
          )}

          {/* Stats grid */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              { label: 'Total', value: stats.total, color: 'text-ink' },
              { label: 'Completed', value: stats.completed, color: 'text-success' },
              { label: 'In progress', value: stats.inProgress, color: 'text-warning' },
              { label: 'Failed', value: stats.failed, color: 'text-danger' },
              { label: 'Refunded', value: stats.refunded, color: 'text-info' },
              { label: 'Unknown outcome', value: stats.unknown, color: 'text-danger' },
            ].map(({ label, value, color }) => (
              <div key={label} className="card p-5">
                <p className={cn('text-2xl font-bold tabular-nums', color)}>{value}</p>
                <p className="text-xs text-ink-secondary mt-1">{label}</p>
              </div>
            ))}
          </div>

          <p className="text-xs text-ink-muted text-center pt-2">
            All metrics reflect real payment records. No fabricated statistics.
          </p>
        </div>
      ) : (
        <div className="card p-10 text-center">
          <div className="w-10 h-10 bg-surface-raised rounded-full flex items-center justify-center mx-auto mb-3">
            <BarChart2 className="w-5 h-5 text-ink-muted" />
          </div>
          <p className="text-sm font-medium mb-1">No data yet</p>
          <p className="text-xs text-ink-secondary">
            Analytics will appear once payments are processed.
          </p>
        </div>
      )}
    </div>
  );
}
