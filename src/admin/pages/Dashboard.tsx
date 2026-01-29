import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminApi } from '../lib/adminApi';

interface Stats {
  users: { total: number; today: number; week: number };
  posts: { total: number; today: number };
  reports: { pending: number; total: number };
  charts: { userGrowth: { date: string; count: number }[] };
}

const StatCard = ({ title, value, subtitle, icon }: { title: string; value: number; subtitle: string; icon: string }) => (
  <div className="bg-slate-800 rounded-lg p-6">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-slate-400 text-sm">{title}</p>
        <p className="text-3xl font-bold text-white mt-1">{value.toLocaleString()}</p>
        <p className="text-slate-500 text-sm mt-1">{subtitle}</p>
      </div>
      <div className="w-12 h-12 bg-blue-600/20 rounded-lg flex items-center justify-center">
        <svg className="w-6 h-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={icon} />
        </svg>
      </div>
    </div>
  </div>
);

const Dashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.getStats()
      .then(setStats)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!stats) {
    return <div className="text-slate-400">Failed to load dashboard data</div>;
  }

  const maxGrowth = Math.max(...stats.charts.userGrowth.map(d => d.count), 1);

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Users"
          value={stats.users.total}
          subtitle={`+${stats.users.today} today`}
          icon="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
        />
        <StatCard
          title="Total Posts"
          value={stats.posts.total}
          subtitle={`+${stats.posts.today} today`}
          icon="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
        />
        <StatCard
          title="Pending Reports"
          value={stats.reports.pending}
          subtitle={`${stats.reports.total} total`}
          icon="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
        />
        <StatCard
          title="New This Week"
          value={stats.users.week}
          subtitle="User signups"
          icon="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
        />
      </div>

      {/* User Growth Chart */}
      <div className="bg-slate-800 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-white mb-4">User Growth (Last 7 Days)</h3>
        <div className="flex items-end gap-2 h-48">
          {stats.charts.userGrowth.map((day, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-2">
              <div 
                className="w-full bg-blue-600 rounded-t transition-all"
                style={{ height: `${(day.count / maxGrowth) * 100}%`, minHeight: day.count > 0 ? '4px' : '0' }}
              />
              <span className="text-xs text-slate-400">{day.date.slice(5)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-slate-800 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button 
            onClick={() => navigate('/tola1/users')}
            className="p-4 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors text-center cursor-pointer"
          >
            <p className="text-white font-medium">View Users</p>
          </button>
          <button 
            onClick={() => navigate('/tola1/reports')}
            className="p-4 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors text-center cursor-pointer"
          >
            <p className="text-white font-medium">Review Reports</p>
          </button>
          <button 
            onClick={() => navigate('/tola1/content')}
            className="p-4 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors text-center cursor-pointer"
          >
            <p className="text-white font-medium">Moderate Content</p>
          </button>
          <button 
            onClick={() => navigate('/tola1/analytics')}
            className="p-4 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors text-center cursor-pointer"
          >
            <p className="text-white font-medium">View Analytics</p>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
