import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, Ticket, X } from 'lucide-react';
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

  const desktopLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'inline-flex h-14 items-center border-b-2 px-1 text-sm font-medium transition-colors',
      isActive
        ? 'border-[#0E4D46] text-[#141F1E]'
        : 'border-transparent text-[#5A6866] hover:text-[#141F1E]',
    );

  const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex items-center rounded-md px-3 py-2 text-sm font-medium transition-colors',
      isActive
        ? 'bg-[#EBF3F1] text-[#0E4D46]'
        : 'text-[#5A6866] hover:bg-[#F3EFE7] hover:text-[#141F1E]',
    );

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E0D8] bg-[#FAF8F4]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link
            to="/"
            className="flex items-center gap-2 text-base font-semibold tracking-tight text-[#141F1E]"
          >
            <Ticket className="h-4 w-4 text-[#D94E2B]" />
            <span>StagePass</span>
          </Link>

          <nav className="hidden items-center gap-6 md:flex">
            <NavLink to="/" end className={desktopLinkClass}>
              Events
            </NavLink>
            {isAuthenticated && (
              <NavLink to="/bookings" className={desktopLinkClass}>
                My Bookings
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={desktopLinkClass}>
                Admin
              </NavLink>
            )}
          </nav>
        </div>

        <div className="hidden items-center gap-4 md:flex">
          {isAuthenticated && user ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-medium text-[#141F1E]">{user.name}</span>
                <span className="text-[#D6CEC2]">&middot;</span>
                <span
                  className={cn(
                    'font-medium',
                    user.role === 'admin' ? 'text-[#D94E2B]' : 'text-[#0E4D46]',
                  )}
                >
                  {user.role === 'admin' ? 'Admin' : 'Member'}
                </span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="h-8 rounded-md border-[#DDD6CA] bg-white px-3 text-xs font-medium text-[#141F1E] hover:bg-[#F3EFE7]"
              >
                Sign out
              </Button>
            </div>
          ) : (
            <Button
              size="sm"
              onClick={() => navigate('/auth')}
              className="h-8 rounded-md bg-[#D94E2B] px-3.5 text-xs font-medium text-white hover:bg-[#BF4122]"
            >
              Sign in
            </Button>
          )}
        </div>

        <Button
          variant="ghost"
          size="icon-sm"
          className="md:hidden"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-[#E5E0D8] bg-[#FAF8F4] px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-1">
            <NavLink
              to="/"
              end
              className={mobileLinkClass}
              onClick={() => setMobileMenuOpen(false)}
            >
              Events
            </NavLink>
            {isAuthenticated && (
              <NavLink
                to="/bookings"
                className={mobileLinkClass}
                onClick={() => setMobileMenuOpen(false)}
              >
                My Bookings
              </NavLink>
            )}
            {isAdmin && (
              <NavLink
                to="/admin"
                className={mobileLinkClass}
                onClick={() => setMobileMenuOpen(false)}
              >
                Admin
              </NavLink>
            )}
          </nav>

          <div className="mt-3 flex items-center justify-between border-t border-[#E5E0D8] pt-3">
            {isAuthenticated && user ? (
              <>
                <div className="text-xs">
                  <p className="font-medium text-[#141F1E]">{user.name}</p>
                  <p className="text-[#5A6866]">
                    {user.role === 'admin' ? 'Admin' : 'Member'}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                  className="h-8 rounded-md border-[#DDD6CA] bg-white text-xs"
                >
                  Sign out
                </Button>
              </>
            ) : (
              <Button
                size="sm"
                className="h-8 w-full rounded-md bg-[#D94E2B] text-xs font-medium text-white hover:bg-[#BF4122]"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/auth');
                }}
              >
                Sign in / Register
              </Button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
