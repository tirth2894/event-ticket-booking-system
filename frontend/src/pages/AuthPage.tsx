import { FormEvent, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { SearchableSelect } from '@/components/SearchableSelect';
import { StatusAlert } from '@/components/StatusAlert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/context/AuthContext';
import { ALL_COUNTRIES } from '@/lib/locations';

export function AuthPage() {
  const { user, isAuthenticated, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget =
    (location.state as { from?: string } | null)?.from || '/';

  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regCity, setRegCity] = useState('');
  const [regCountry, setRegCountry] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!loginEmail.trim() || !loginPassword) {
      setError('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const signedInUser = await login({
        email: loginEmail,
        password: loginPassword,
      });
      navigate(
        signedInUser.role === 'admin' && redirectTarget === '/'
          ? '/admin'
          : redirectTarget,
        { replace: true },
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (regName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    const trimmedPhone = regPhone.trim();
    const phoneDigits = trimmedPhone.replace(/\D/g, '');
    if (
      !/^\+?[0-9][0-9\s()-]{6,19}$/.test(trimmedPhone) ||
      phoneDigits.length < 7 ||
      phoneDigits.length > 15
    ) {
      setError('Please enter a valid phone number (7 to 15 digits).');
      return;
    }
    if (regPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: regName.trim(),
        email: regEmail.trim(),
        phone: trimmedPhone,
        ...(regCity.trim() ? { city: regCity.trim() } : {}),
        ...(regCountry.trim() ? { country: regCountry.trim() } : {}),
        password: regPassword,
      });
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register.');
    } finally {
      setSubmitting(false);
    }
  };

  if (isAuthenticated && user) {
    return (
      <Navigate
        to={user.role === 'admin' ? '/admin' : '/'}
        replace
      />
    );
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-3.5rem)] max-w-6xl items-center px-4 py-12 sm:px-6 lg:px-8">
      {error && (
        <StatusAlert
          variant="error"
          message={error}
          onDismiss={() => setError(null)}
        />
      )}

      <div className="grid w-full items-start gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        {/* Editorial Narrative Column — Open Canvas, Hairline Structure */}
        <section className="space-y-8 lg:pr-8">
          <div className="space-y-4">
            <p className="text-xs font-semibold tracking-[0.12em] text-[#0E4D46] uppercase">
              StagePass Box Office
            </p>
            <h1 className="text-3xl font-semibold tracking-[-0.025em] text-[#141F1E] sm:text-4xl">
              Live event ticketing, without the noise.
            </h1>
            <p className="max-w-lg text-base leading-relaxed text-[#5A6866]">
              Browse verified concerts, conferences, sports fixtures, and theatre
              performances with transparent pricing and instant seat locking.
            </p>
          </div>

          <dl className="divide-y divide-[#E5E0D8] border-y border-[#E5E0D8]">
            <div className="py-4">
              <dt className="text-sm font-medium text-[#141F1E]">
                Atomic seat reservation
              </dt>
              <dd className="mt-1 text-sm text-[#5A6866]">
                Availability and ticket pricing are locked at the moment of
                confirmation.
              </dd>
            </div>
            <div className="py-4">
              <dt className="text-sm font-medium text-[#141F1E]">
                Scannable QR e-tickets
              </dt>
              <dd className="mt-1 text-sm text-[#5A6866]">
                Every confirmed booking generates a printable pass with venue
                details.
              </dd>
            </div>
            <div className="py-4">
              <dt className="text-sm font-medium text-[#141F1E]">
                Self-service cancellation
              </dt>
              <dd className="mt-1 text-sm text-[#5A6866]">
                Cancel eligible bookings anytime prior to event start and
                release seats immediately.
              </dd>
            </div>
          </dl>

          <p className="text-xs text-[#5A6866]">
            Member accounts can be created directly here. Administrator accounts
            sign in with provisioned credentials.
          </p>
        </section>

        {/* Focused Auth Form Surface */}
        <section className="mx-auto w-full max-w-md rounded-xl border border-[#E5E0D8] bg-white p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-semibold tracking-tight text-[#141F1E]">
              {activeTab === 'login' ? 'Sign in' : 'Create an account'}
            </h2>
            <p className="mt-1 text-sm text-[#5A6866]">
              {activeTab === 'login'
                ? 'Enter your credentials to view events and passes.'
                : 'Register as a member to book upcoming events.'}
            </p>
          </div>

          <Tabs
            value={activeTab}
            onValueChange={(value) => {
              setError(null);
              setActiveTab(value as 'login' | 'register');
            }}
          >
            <TabsList className="grid w-full grid-cols-2 rounded-lg bg-[#F3EFE7] p-1">
              <TabsTrigger
                value="login"
                className="rounded-md text-xs font-medium data-active:bg-white data-active:text-[#141F1E] data-active:shadow-2xs"
              >
                Sign In
              </TabsTrigger>
              <TabsTrigger
                value="register"
                className="rounded-md text-xs font-medium data-active:bg-white data-active:text-[#141F1E] data-active:shadow-2xs"
              >
                Register
              </TabsTrigger>
            </TabsList>

            <TabsContent value="login" className="pt-5">
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="login-email">Email</Label>
                  <Input
                    id="login-email"
                    type="email"
                    placeholder="you@example.com"
                    autoComplete="email"
                    className="h-10 rounded-md"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="login-password">Password</Label>
                  <Input
                    id="login-password"
                    type="password"
                    placeholder="••••••••"
                    autoComplete="current-password"
                    className="h-10 rounded-md"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                  />
                </div>
                <Button
                  type="submit"
                  className="mt-2 h-10 w-full rounded-md bg-[#D94E2B] text-sm font-medium text-white hover:bg-[#BF4122]"
                  disabled={submitting}
                >
                  {submitting ? 'Signing in...' : 'Sign in'}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="register" className="pt-5">
              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="reg-name">Full name</Label>
                  <Input
                    id="reg-name"
                    type="text"
                    placeholder="Jane Doe"
                    autoComplete="name"
                    className="h-10 rounded-md"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-email">Email</Label>
                  <Input
                    id="reg-email"
                    type="email"
                    placeholder="jane@example.com"
                    autoComplete="email"
                    className="h-10 rounded-md"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-phone">Phone number</Label>
                  <Input
                    id="reg-phone"
                    type="tel"
                    placeholder="+91 98765 43210"
                    autoComplete="tel"
                    className="h-10 rounded-md"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    required
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-city">City</Label>
                    <Input
                      id="reg-city"
                      type="text"
                      placeholder="Mumbai"
                      autoComplete="address-level2"
                      className="h-10 rounded-md"
                      value={regCity}
                      onChange={(e) => setRegCity(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-country">Country</Label>
                    <SearchableSelect
                      id="reg-country"
                      value={regCountry}
                      onChange={setRegCountry}
                      options={ALL_COUNTRIES}
                      placeholder="Select country"
                      searchPlaceholder="Search country..."
                      triggerClassName="h-10 rounded-md"
                      allowCustom
                      clearable
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-password">Password</Label>
                    <Input
                      id="reg-password"
                      type="password"
                      placeholder="Min 8 chars"
                      autoComplete="new-password"
                      className="h-10 rounded-md"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-confirm">Confirm</Label>
                    <Input
                      id="reg-confirm"
                      type="password"
                      placeholder="Repeat password"
                      autoComplete="new-password"
                      className="h-10 rounded-md"
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <Button
                  type="submit"
                  className="mt-2 h-10 w-full rounded-md bg-[#0E4D46] text-sm font-medium text-white hover:bg-[#0A3B35]"
                  disabled={submitting}
                >
                  {submitting ? 'Creating account...' : 'Create account'}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </section>
      </div>
    </div>
  );
}
