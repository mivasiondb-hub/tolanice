import { useEffect, useState } from 'react';
import { adminApi } from '../lib/adminApi';

interface Stats {
  users: { total: number; today: number; week: number };
  posts: { total: number; today: number };
  reports: { pending: number; total: number };
  charts: { 
    userGrowth: { date: string; count: number }[];
  };
}

const Analytics = () => {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminApi.getStats()
      .then(setStats)
      .catch((err) => {
        console.error('Analytics error:', err);
        setError(err.message || 'Failed to load analytics');
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-3 rounded-lg">
        {error}
      </div>
    );
  }

  if (!stats) {
    return <div className="text-slate-400">Failed to load analytics</div>;
  }

  const maxUserGrowth = Math.max(...stats.charts.userGrowth.map(d => d.count), 1);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-white">Analytics</h2>

      {/* User Stats */}
      <div>
        <h3 className="text-lg font-semibold text-white mb-4">User Statistics</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-800 rounded-lg p-6">
            <p className="text-slate-400 text-sm">Total Users</p>
            <p className="text-3xl font-bold text-white mt-1">{stats.users.total.toLocaleString()}</p>
          </div>
          <div className="bg-slate-800 rounded-lg p-6">
            <p className="text-slate-400 text-sm">New Today</p>
            <p className="text-3xl font-bold text-green-400 mt-1">+{stats.users.today}</p>
          </div>
          <div className="bg-slate-800 rounded-lg p-6">
            <p className="text-slate-400 text-sm">This Week</p>
            <p className="text-3xl font-bold text-blue-400 mt-1">+{stats.users.week}</p>
          </div>
        </div>
      </div>

      {/* Post Stats */}
      <div>
        <h3 className="text-lg font-semibold text-white mb-4">Content Statistics</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-800 rounded-lg p-6">
            <p className="text-slate-400 text-sm">Total Posts</p>
            <p className="text-3xl font-bold text-white mt-1">{stats.posts.total.toLocaleString()}</p>
          </div>
          <div className="bg-slate-800 rounded-lg p-6">
            <p className="text-slate-400 text-sm">New Today</p>
            <p className="text-3xl font-bold text-green-400 mt-1">+{stats.posts.today}</p>
          </div>
        </div>
      </div>

      {/* Report Stats */}
      <div>
        <h3 className="text-lg font-semibold text-white mb-4">Reports</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-800 rounded-lg p-6">
            <p className="text-slate-400 text-sm">Pending Reports</p>
            <p className="text-3xl font-bold text-yellow-400 mt-1">{stats.reports.pending}</p>
          </div>
          <div className="bg-slate-800 rounded-lg p-6">
            <p className="text-slate-400 text-sm">Total Reports</p>
            <p className="text-3xl font-bold text-white mt-1">{stats.reports.total}</p>
          </div>
        </div>
      </div>

      {/* User Growth Chart */}
      <div className="bg-slate-800 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-white mb-4">User Growth (Last 7 Days)</h3>
        <div className="flex items-end gap-2 h-48">
          {stats.charts.userGrowth.map((day, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-2">
              <div 
                className="w-full bg-blue-600 rounded-t transition-all"
                style={{ height: `${(day.count / maxUserGrowth) * 100}%`, minHeight: day.count > 0 ? '4px' : '0' }}
              />
              <span className="text-xs text-slate-400">{day.date.slice(5)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Analytics;
