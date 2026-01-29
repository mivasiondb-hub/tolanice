import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  FileText, 
  Flag, 
  BarChart3, 
  Shield,
  LogOut
} from 'lucide-react';
import { useAdminAuth } from '../../admin/contexts/AdminAuthContext';

const AdminSidebar = () => {
  const { logout, admin } = useAdminAuth();

  const navItems = [
    { to: '/tola1/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/tola1/users', icon: Users, label: 'Users' },
    { to: '/tola1/content', icon: FileText, label: 'Content' },
    { to: '/tola1/reports', icon: Flag, label: 'Reports' },
    { to: '/tola1/analytics', icon: BarChart3, label: 'Analytics' },
    { to: '/tola1/admins', icon: Shield, label: 'Admins' },
  ];

  return (
    <aside className="w-64 bg-slate-800 border-r border-slate-700 flex flex-col h-screen sticky top-0">
      <div className="p-6 border-b border-slate-700">
        <h1 className="text-xl font-bold text-white">Tolanice Admin</h1>
        <p className="text-xs text-slate-400 mt-1">Management Panel</p>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-700 hover:text-white'
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-700 space-y-3">
        {/* Admin Profile Section */}
        {admin && (
          <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-slate-700/50">
            <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold flex-shrink-0">
              {admin.displayName?.charAt(0).toUpperCase() || 'A'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">
                {admin.displayName || 'Admin'}
              </p>
              <p className="text-xs text-slate-400 capitalize truncate">
                {admin.role.replace('_', ' ')}
              </p>
            </div>
          </div>
        )}
        
        {/* Logout Button */}
        <button
          onClick={logout}
          className="flex items-center gap-3 px-4 py-3 w-full rounded-lg text-slate-300 hover:bg-red-600/20 hover:text-red-400 transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default AdminSidebar;
