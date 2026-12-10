import { useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../common/LoadingSpinner';
import ErrorMessage from '../common/ErrorMessage';
import { FaEye, FaEyeSlash } from 'react-icons/fa';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!email || !password) {
            setError('Please fill in all fields');
            return;
        }

        setIsLoading(true);
        setError('');

        const result = await login({ email, password });

        if (result.success) {
            navigate('/dashboard');
        } else {
            setError(result.error || 'Login failed. Please try again.');
        }

        setIsLoading(false);
    };

    return (
        <div className="grid min-h-[min(820px,calc(100vh-64px))] place-items-center bg-base-200 px-5 py-[clamp(22px,5vw,56px)] max-[700px]:min-h-[calc(100vh-64px)] max-[700px]:px-[14px] max-[700px]:py-5">
            <div className="grid min-h-[610px] w-full max-w-[1000px] grid-cols-[.92fr_1.08fr] overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm animate-[slideUp_.35s_ease-out] max-[700px]:min-h-0 max-[700px]:grid-cols-1">
                <aside className="relative flex min-w-0 flex-col justify-between overflow-hidden border-r border-base-300 bg-base-300 p-[clamp(28px,4vw,46px)] text-base-content max-[700px]:hidden">
                    <Link to="/" className="inline-flex items-center">
                        CareerAI
                    </Link>

                    <div>
                        <h1 className="text-3xl font-bold">
                            Welcome back!
                        </h1>
                        <p className="mt-3 text-sm text-secondary">
                            Continue your career preparation journey with CareerAI.
                        </p>
                    </div>
                </aside>

                <div className="flex min-w-0 flex-col justify-center p-[clamp(24px,5vw,52px)]">
                    <div className="mb-8">
                        <h2 className="text-2xl font-bold text-base-content">
                            Sign in
                        </h2>
                        <p className="mt-2 text-sm text-secondary">
                            Enter your account details to continue.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label
                                htmlFor="login-email"
                                className="mb-2 block text-sm font-medium text-base-content"
                            >
                                Email address
                            </label>

                            <input
                                id="login-email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="input input-bordered h-11 w-full rounded-[10px]"
                                placeholder="Enter your email"
                                autoComplete="email"
                                required
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="login-password"
                                className="mb-2 block text-sm font-medium text-base-content"
                            >
                                Password
                            </label>

                            <div className="relative">
                                <input
                                    id="login-password"
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="input input-bordered h-11 w-full rounded-[10px] pr-12"
                                    placeholder="Enter your password"
                                    autoComplete="current-password"
                                    required
                                />

                                <button
                                    type="button"
                                    onClick={() => setShowPassword((visible) => !visible)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-slate-700"
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    aria-pressed={showPassword}
                                >
                                    {showPassword
                                        ? <FaEyeSlash aria-hidden="true" />
                                        : <FaEye aria-hidden="true" />}
                                </button>
                            </div>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                            <label
                                className="inline-flex cursor-pointer items-center gap-2 text-xs text-secondary"
                                htmlFor="remember-me"
                            >
                                <input
                                    className="checkbox checkbox-primary checkbox-sm"
                                    id="remember-me"
                                    type="checkbox"
                                />
                                <span>Remember me</span>
                            </label>

                            <a
                                href="#"
                                className="text-xs font-semibold text-primary no-underline hover:underline"
                            >
                                Forgot password?
                            </a>
                        </div>

                        <ErrorMessage
                            message={error}
                            onDismiss={() => setError('')}
                        />

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="btn btn-primary mt-0 flex h-[46px] min-h-0 w-full gap-[9px] rounded-[10px]"
                        >
                            {isLoading ? (
                                <>
                                    <LoadingSpinner size="sm" />
                                    Signing in...
                                </>
                            ) : (
                                <>
                                    Sign in
                                    <span className="text-lg leading-none" aria-hidden="true">
                                        →
                                    </span>
                                </>
                            )}
                        </button>
                    </form>

                    <p className="mt-[23px] text-center text-[.78rem] text-secondary">
                        New to CareerAI?

                        <Link
                            className="ml-[3px] text-xs font-semibold text-primary no-underline hover:underline"
                            to="/signup"
                        >
                            Create an account
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Login;