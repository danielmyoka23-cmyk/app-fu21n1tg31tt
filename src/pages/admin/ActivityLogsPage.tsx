import { useCallback, useEffect, useMemo, useState } from 'react';
import { Lock, RefreshCw, ScrollText, Search } from 'lucide-react';
import { toast } from 'sonner';
import { AdminSectionCard, AdminShell } from '@/components/layout/AdminShell';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingBlock } from '@/components/common/Loading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { adminFetchLogs } from '@/services/api';
import type { ActivityLog } from '@/types/types';
import { dateTime } from '@/lib/format';

function humanise(action: string) {
  const words = action.replace(/[_-]+/g, ' ').trim();
  if (!words) return 'Unknown action';
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export default function ActivityLogsPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await adminFetchLogs();
      setLogs(rows);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load activity logs');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return logs;
    return logs.filter((log) =>
      [log.action, log.actor_name, log.target_type, log.target_id, log.details].some((value) =>
        (value ?? '').toLowerCase().includes(term),
      ),
    );
  }, [logs, search]);

  return (
    <AdminShell
      title="Activity logs"
      description="Immutable record of every owner action"
      action={
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
          <RefreshCw className={loading ? 'mr-1.5 h-4 w-4 animate-spin' : 'mr-1.5 h-4 w-4'} />
          Refresh
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-2 rounded-lg border border-border bg-secondary p-3">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p className="text-xs text-foreground text-pretty">
            Activity logs are append-only. They cannot be edited or deleted by ordinary users, and every moderation
            action taken in this console is written here automatically.
          </p>
        </div>

        <AdminSectionCard
          title="Audit trail"
          description={`${filtered.length} of ${logs.length} entries`}
          className="min-w-0"
        >
          <div className="border-b border-border p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search action, actor, target or details"
                className="pl-9"
                aria-label="Search activity logs"
              />
            </div>
          </div>

          {loading ? (
            <LoadingBlock label="Loading activity logs" />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={ScrollText}
              title={logs.length === 0 ? 'No activity recorded yet' : 'No log entries match your search'}
              description={
                logs.length === 0
                  ? 'Moderation and configuration changes will appear here as soon as you make them.'
                  : 'Try a different action, actor or target keyword.'
              }
            />
          ) : (
            <div className="w-full max-w-full overflow-x-auto bg-card">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Action
                    </th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Actor
                    </th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Target
                    </th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Details
                    </th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Timestamp
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((log) => (
                    <tr key={log.id} className="border-b border-border last:border-0 hover:bg-muted/50">
                      <td className="whitespace-nowrap px-4 py-3">
                        <Badge variant="secondary">{humanise(log.action)}</Badge>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-foreground">{log.actor_name || 'System'}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        <span className="capitalize">{log.target_type}</span>
                        <span className="ml-1 font-mono text-xs">#{log.target_id.slice(0, 8)}</span>
                      </td>
                      <td className="max-w-[320px] whitespace-nowrap px-4 py-3">
                        <span className="block truncate text-muted-foreground">{log.details || '—'}</span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{dateTime(log.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </AdminSectionCard>
      </div>
    </AdminShell>
  );
}
