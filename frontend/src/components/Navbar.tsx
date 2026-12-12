import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  Ticket,
  UserCheck,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/auth');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-all',
      isActive
        ? 'bg-[#0E4D47] text-white shadow-xs'
        : 'text-[#3A4A49] hover:bg-[#EBF4F2] hover:text-[#0E4D47]',
    );

  return (
    <header className="sticky top-0 z-40 border-b border-[#E6DFD5] bg-[#FAF8F5]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-7">
          <Link
            to="/"
            className="flex items-center gap-2.5 font-bold tracking-tight text-[#122625]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E0522E] text-white shadow-sm">
              <Ticket className="h-5 w-5" />
            </span>
            <span className="text-lg">
              Stage<span className="text-[#0E5A53]">Pass</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1.5 md:flex">
            <NavLink to="/" end className={navLinkClass}>
              <CalendarDays className="h-4 w-4" />
              Events
            </NavLink>
            {isAuthenticated && (
              <NavLink to="/bookings" className={navLinkClass}>
                <UserCheck className="h-4 w-4" />
                My Bookings
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                <ShieldCheck className="h-4 w-4" />
                Admin Panel
              </NavLink>
            )}
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <Badge
            variant="outline"
            className="border-[#F3C8A8] bg-[#FEF4EA] text-xs font-medium text-[#9A5B06]"
          >
            UI Preview
          </Badge>

          {isAuthenticated && user ? (
            <div className="flex items-center gap-3 rounded-full border border-[#E6DFD5] bg-white py-1 pr-1.5 pl-3 shadow-2xs">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    'flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white',
                    user.role === 'admin' ? 'bg-[#D98218]' : 'bg-[#0E5A53]',
                  )}
                >
                  {user.name.charAt(0).toUpperCase()}
                </span>
                <div className="leading-tight">
                  <p className="text-xs font-semibold text-[#122625]">
                    {user.name}
                  </p>
                  <p className="text-[11px] font-medium text-[#0E5A53]">
                    {user.role === 'admin' ? 'Administrator' : 'Member'}
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="h-7 rounded-full px-2.5 text-xs text-[#596867] hover:bg-[#FFF0EB] hover:text-[#B83B1D]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </Button>
            </div>
          ) : (
            <Button
              size="sm"
              onClick={() => navigate('/auth')}
              className="rounded-full bg-[#E0522E] px-4 text-white hover:bg-[#C94422]"
            >
              <LogIn className="h-4 w-4" />
              Sign In
            </Button>
          )}
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-[#E6DFD5] bg-[#FAF8F5] px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-1.5">
            <NavLink
              to="/"
              end
              className={navLinkClass}
              onClick={() => setMobileMenuOpen(false)}
            >
              <CalendarDays className="h-4 w-4" />
              Events
            </NavLink>
            {isAuthenticated && (
              <NavLink
                to="/bookings"
                className={navLinkClass}
                onClick={() => setMobileMenuOpen(false)}
              >
                <UserCheck className="h-4 w-4" />
                My Bookings
              </NavLink>
            )}
            {isAdmin && (
              <NavLink
                to="/admin"
                className={navLinkClass}
                onClick={() => setMobileMenuOpen(false)}
              >
                <ShieldCheck className="h-4 w-4" />
                Admin Panel
              </NavLink>
            )}
          </nav>

          <div className="mt-3 flex items-center justify-between border-t border-[#E6DFD5] pt-3">
            {isAuthenticated && user ? (
              <>
                <div>
                  <p className="text-sm font-semibold text-[#122625]">{user.name}</p>
                  <p className="text-xs font-medium text-[#0E5A53]">
                    {user.role === 'admin' ? 'Administrator' : 'Member'}
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={handleLogout}>
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </Button>
              </>
            ) : (
              <Button
                size="sm"
                className="w-full rounded-full bg-[#E0522E] text-white hover:bg-[#C94422]"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/auth');
                }}
              >
                <LogIn className="h-4 w-4" />
                Sign In / Register
              </Button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
