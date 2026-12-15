import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '@/components/ui/Primitives';

interface ChartPoint {
  name: string;
  students: number;
}

interface AdminAnalyticsProps {
  branchChart: ChartPoint[];
  semesterChart: ChartPoint[];
}

export function AdminAnalytics({ branchChart, semesterChart }: AdminAnalyticsProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Branch-Wise Student Distribution
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Active enrollment breakdown across engineering branches
            </p>
          </div>
        </div>
        <div className="h-64">
          {branchChart.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-[var(--text-muted)]">
              No branch student data available yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={branchChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="students" fill="#c94c4c" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Semester-Wise Enrollment Breakdown
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Student distribution by current academic semester
            </p>
          </div>
        </div>
        <div className="h-64">
          {semesterChart.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-[var(--text-muted)]">
              No semester student data available yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={semesterChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="students" fill="#141416" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>
    </div>
  );
}
