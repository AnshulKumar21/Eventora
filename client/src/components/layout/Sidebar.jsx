import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Ticket, PlusSquare, Heart, Settings, User, CreditCard } from 'lucide-react';
import { cn } from '../ui/Button';

export default function Sidebar({ role }) {
  const location = useLocation();

  const links = [
    { name: 'Dashboard Overview', path: '/dashboard', icon: LayoutDashboard },
    { name: 'My Profile', path: '/profile', icon: User },
    { name: 'My Tickets', path: '/tickets', icon: Ticket },
    { name: 'Saved Events', path: '/bookmarks', icon: Heart },
    { name: 'Payment History', path: '/payments', icon: CreditCard },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  const hostLinks = [
    { name: 'Host Dashboard', path: '/host', icon: LayoutDashboard },
    { name: 'Create Event', path: '/create', icon: PlusSquare },
    { name: 'Manage Events', path: '/host/events', icon: Ticket },
  ];

  return (
    <aside className="w-64 shrink-0 hidden md:block border-r border-gray-200 bg-white shadow-sm min-h-[calc(100vh-100px)] py-8 px-4 rounded-3xl backdrop-blur-xl">
      <div className="space-y-8">
        
        {/* User Links */}
        <div>
          <h3 className="px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4 font-outfit">
            My Account
          </h3>
          <nav className="space-y-1">
            {links.map((link) => {
              const Icon = link.icon;
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={cn(
                    "flex items-center px-4 py-2.5 text-sm font-medium rounded-xl transition-all duration-200 group",
                    isActive 
                      ? "bg-brand-500/10 text-brand-400 border border-brand-500/20" 
                      : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                  )}
                >
                  <Icon className={cn("mr-3 shrink-0 h-5 w-5 transition-colors", isActive ? "text-brand-400" : "text-gray-500 group-hover:text-gray-300")} />
                  {link.name}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Host Links (Everyone can host in this SaaS) */}
        <div>
          <h3 className="px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4 font-outfit">
            Host Controls
          </h3>
          <nav className="space-y-1">
            {hostLinks.map((link) => {
              const Icon = link.icon;
              const isActive = location.pathname === link.path || location.pathname.startsWith(link.path) && link.path !== '/host';
              
              // Highlight exactly for /host vs /host/events
              const isExactMatch = location.pathname === link.path;
              const isHostSubpath = link.path === '/host' ? isExactMatch : isActive;

              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={cn(
                    "flex items-center px-4 py-2.5 text-sm font-medium rounded-xl transition-all duration-200 group",
                    isHostSubpath
                      ? "bg-orange-500/10 text-orange-400 border border-orange-500/20" 
                      : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                  )}
                >
                  <Icon className={cn("mr-3 shrink-0 h-5 w-5 transition-colors", isHostSubpath ? "text-orange-400" : "text-gray-500 group-hover:text-gray-300")} />
                  {link.name}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </aside>
  );
}
