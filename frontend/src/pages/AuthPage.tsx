import { FormEvent, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  CalendarCheck2,
  ShieldCheck,
  Sparkles,
  Ticket,
  User,
} from 'lucide-react';
import { StatusAlert } from '@/components/StatusAlert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/context/AuthContext';
import { DEMO_USERS } from '@/services/mockData';

export function AuthPage() {
  const { login, register } = useAuth();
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
        name: regName,
        email: regEmail,
        password: regPassword,
      });
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoSignIn = async (role: 'user' | 'admin') => {
    const demoAccount = DEMO_USERS.find((u) => u.role === role);
    if (!demoAccount) return;

    setError(null);
    setSubmitting(true);
    try {
      await login({
        email: demoAccount.email,
        password: demoAccount.password,
      });
      navigate(role === 'admin' ? '/admin' : '/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center justify-center px-4 py-10 sm:px-6">
      <div className="grid w-full overflow-hidden rounded-3xl border border-[#E6DFD5] bg-white shadow-lg lg:grid-cols-[1.08fr_1fr]">
        {/* Editorial Left Brand Showcase — Deep Atlantic Teal + Warm Coral/Amber */}
        <section className="stage-dot-pattern relative flex flex-col justify-between gap-8 bg-[#0E423D] p-8 text-white sm:p-10">
          <div className="space-y-5">
            <Badge className="gap-1.5 border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-3 py-1 text-[#FCD37D] hover:bg-[#F59E0B]/20">
              <Sparkles className="h-3.5 w-3.5" />
              StagePass Box Office
            </Badge>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Your front-row pass to{' '}
              <span className="text-[#FF8C6B]">unforgettable</span> live
              experiences.
            </h1>

            <p className="text-sm leading-relaxed text-[#C4DFDC]">
              Discover curated concerts, global conferences, championship sports,
              and premier theatre nights with instant seat confirmation.
            </p>

            <div className="grid gap-3 pt-2 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/15 bg-white/8 p-3.5">
                <Ticket className="h-5 w-5 text-[#FF8C6B]" />
                <p className="mt-2 text-sm font-semibold">Instant Seat Lock</p>
                <p className="mt-0.5 text-xs text-[#B6D5D1]">
                  Live availability & price locked at booking.
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/8 p-3.5">
                <CalendarCheck2 className="h-5 w-5 text-[#FCD37D]" />
                <p className="mt-2 text-sm font-semibold">Easy Cancellations</p>
                <p className="mt-0.5 text-xs text-[#B6D5D1]">
                  Cancel anytime before the event starts.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/20 bg-[#0A312D]/85 p-4">
            <p className="text-xs font-semibold tracking-wide text-[#FCD37D] uppercase">
              Quick Demo Access (UI Preview)
            </p>
            <p className="mt-1 text-xs text-[#B6D5D1]">
              Explore member booking or admin event management in one click.
            </p>
            <div className="mt-3 flex flex-wrap gap-2.5">
              <Button
                type="button"
                size="sm"
                disabled={submitting}
                onClick={() => handleDemoSignIn('user')}
                className="rounded-full bg-[#E0522E] text-white hover:bg-[#C94422]"
              >
                <User className="h-4 w-4" />
                Demo Member
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={submitting}
                onClick={() => handleDemoSignIn('admin')}
                className="rounded-full bg-[#D98218] text-white hover:bg-[#B86C11]"
              >
                <ShieldCheck className="h-4 w-4" />
                Demo Admin
              </Button>
            </div>
          </div>
        </section>

        {/* Right Form Panel */}
        <Card className="rounded-none border-0 shadow-none ring-0 sm:p-4">
          <CardHeader className="space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBF4F2] text-[#0E5A53]">
                <Ticket className="h-5 w-5" />
              </span>
              <div>
                <CardTitle className="text-xl text-[#122625]">
                  {activeTab === 'login' ? 'Welcome back' : 'Create your account'}
                </CardTitle>
                <CardDescription>
                  {activeTab === 'login'
                    ? 'Sign in to book tickets and view your passes.'
                    : 'Join StagePass to reserve seats for upcoming events.'}
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {error && (
              <StatusAlert
                variant="error"
                message={error}
                onDismiss={() => setError(null)}
              />
            )}

            <Tabs
              value={activeTab}
              onValueChange={(value) => {
                setError(null);
                setActiveTab(value as 'login' | 'register');
              }}
            >
              <TabsList className="grid w-full grid-cols-2 bg-[#F3EFE8] p-1">
                <TabsTrigger
                  value="login"
                  className="data-active:bg-[#0E5A53] data-active:text-white"
                >
                  Sign In
                </TabsTrigger>
                <TabsTrigger
                  value="register"
                  className="data-active:bg-[#0E5A53] data-active:text-white"
                >
                  Register
                </TabsTrigger>
              </TabsList>

              <TabsContent value="login" className="pt-4">
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="login-email">Email Address</Label>
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="alice@example.com"
                      autoComplete="email"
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
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      required
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full rounded-xl bg-[#E0522E] text-white hover:bg-[#C94422]"
                    size="lg"
                    disabled={submitting}
                  >
                    {submitting ? 'Signing in...' : 'Sign In to StagePass'}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="register" className="pt-4">
                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-name">Full Name</Label>
                    <Input
                      id="reg-name"
                      type="text"
                      placeholder="Jane Doe"
                      autoComplete="name"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-email">Email Address</Label>
                    <Input
                      id="reg-email"
                      type="email"
                      placeholder="jane@example.com"
                      autoComplete="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-password">Password</Label>
                      <Input
                        id="reg-password"
                        type="password"
                        placeholder="Min 8 chars"
                        autoComplete="new-password"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-confirm">Confirm Password</Label>
                      <Input
                        id="reg-confirm"
                        type="password"
                        placeholder="Repeat password"
                        autoComplete="new-password"
                        value={regConfirmPassword}
                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <Button
                    type="submit"
                    className="w-full rounded-xl bg-[#0E5A53] text-white hover:bg-[#0A4640]"
                    size="lg"
                    disabled={submitting}
                  >
                    {submitting ? 'Creating account...' : 'Create Free Account'}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
