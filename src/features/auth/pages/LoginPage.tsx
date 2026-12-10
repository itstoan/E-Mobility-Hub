import { useState } from 'react';
import type { FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import chargingMotionVideo from '../../../assets/charging_motion.mp4';
import { Button, FormField, Input } from '../../../components/ui';
import { BrandBoltIcon } from '../../../layouts/NavIcons';
import { getDefaultHomeByRole } from '../../../routes/paths';
import { useAuthStore } from '../../../stores/useAuthStore';

export function LoginPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const login = useAuthStore((state) => state.login);

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    const locationState = location.state as {
        from?: { pathname?: string };
        authError?: boolean;
    } | null;

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setErrorMessage(null);

        if (!email.trim() || !password) {
            setErrorMessage('Sign-in failed. Check your credentials and try again.');
            return;
        }

        setSubmitting(true);
        try {
            const user = await login(email, password);
            const fromPath = locationState?.from?.pathname;
            const rolePrefix = user.role === 'system_operator' ? '/operator/' : '/student/';
            const isSafeDeepLink =
                Boolean(fromPath) &&
                fromPath!.startsWith(rolePrefix) &&
                !fromPath!.includes('/reservations/') &&
                !fromPath!.includes('/trips/');
            const targetPath = isSafeDeepLink
                ? fromPath!
                : getDefaultHomeByRole(user.role);
            navigate(targetPath, { replace: true });
        } catch {
            setErrorMessage('Sign-in failed. Check your credentials and try again.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="grid min-h-screen bg-surface-alt font-sans lg:grid-cols-2">
            {/* Cột trái: Video nền + Overlay mờ + Hero text góc trên trái theo Figma UC00 */}
            <section className="relative flex flex-col justify-start overflow-hidden bg-hero-base px-8 pt-14 pb-12 text-white sm:px-14 lg:pt-20">
                {/* Layer 1: Video nền */}
                <video
                    src={chargingMotionVideo}
                    autoPlay
                    loop
                    muted
                    playsInline
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                />

                {/* Layer 2: Lớp phủ mờ tạo tương phản cho chữ */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-sidebar-bg/65 backdrop-blur-[1px]"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-b from-sidebar-bg/70 via-sidebar-bg/20 to-transparent"
                />

                {/* Layer 3: Nội dung văn bản ở góc trên bên trái */}
                <div className="relative z-10 w-full max-w-lg space-y-3">
                    <div className="flex items-center gap-2.5">
                        <BrandBoltIcon className="h-6 w-6 shrink-0 text-brand-accent" />
                        <span className="font-brand text-base font-semibold uppercase tracking-[0.16em] text-brand-accent-soft sm:text-lg">
                            SMART E-MOBILITY HUB
                        </span>
                    </div>

                    <h1 className="font-heading text-4xl font-bold leading-[1.15] tracking-tight text-border-strong sm:text-5xl">
                        Powering a{' '}
                        <span className="text-brand-primary">smarter</span>
                        <br />
                        journey.
                    </h1>

                    <p className="pt-0.5 font-tagline text-sm italic font-normal tracking-wide text-surface-page/90 sm:text-base">
                        Move Smarter. Charge Cleaner. Connect Better.
                    </p>
                </div>
            </section>

            {/* Cột phải: Form đăng nhập trên nền #F4FAF8 (bg-surface-alt) */}
            <section className="flex items-center justify-center bg-surface-alt px-6 py-12 sm:px-12">
                <div className="w-full max-w-md space-y-7">
                    <div className="space-y-1.5">
                        <h2 className="font-heading text-3xl font-bold text-text-primary">
                            Welcome back
                        </h2>
                        <p className="font-sans text-sm font-normal text-text-secondary">
                            Sign in to your account
                        </p>
                    </div>

                    {locationState?.authError && !errorMessage && (
                        <div
                            role="alert"
                            className="rounded-lg border border-status-danger-border bg-status-danger-surface px-4 py-3 font-sans text-sm font-normal text-status-danger-text"
                        >
                            Session could not be restored. Please sign in again.
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                        <FormField id="login-email" label="Email">
                            <Input
                                id="login-email"
                                type="email"
                                autoComplete="email"
                                placeholder="Enter your email"
                                value={email}
                                invalid={Boolean(errorMessage)}
                                className="bg-surface-page"
                                onChange={(e) => {
                                    setEmail(e.target.value);
                                    if (errorMessage) setErrorMessage(null);
                                }}
                            />
                        </FormField>

                        <FormField id="login-password" label="Password">
                            <Input
                                id="login-password"
                                type="password"
                                autoComplete="current-password"
                                placeholder="Enter your password"
                                value={password}
                                invalid={Boolean(errorMessage)}
                                className="bg-surface-page"
                                onChange={(e) => {
                                    setPassword(e.target.value);
                                    if (errorMessage) setErrorMessage(null);
                                }}
                            />
                        </FormField>

                        <div className="space-y-2.5 pt-2">
                            <Button
                                type="submit"
                                variant="primary"
                                isLoading={submitting}
                                className="w-full font-sans text-sm font-semibold"
                            >
                                Sign in
                            </Button>

                            {errorMessage && (
                                <p
                                    role="alert"
                                    className="font-sans text-sm font-normal text-status-danger-text"
                                >
                                    {errorMessage}
                                </p>
                            )}
                        </div>
                    </form>
                </div>
            </section>
        </div>
    );
}