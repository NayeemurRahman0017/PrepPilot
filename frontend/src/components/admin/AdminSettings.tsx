import { useState, type FormEvent } from 'react';
import axios from 'axios';
import { LuKeyRound, LuShieldCheck } from 'react-icons/lu';

import { adminAxios, useAdmin } from '../../context/AdminContext';
import ErrorMessage from '../../components/common/ErrorMessage';
import { formatLastLogin } from '../../utils/dateFormatting';
import { validateStrongPassword } from '../../utils/passwordValidation';

interface PasswordForm {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
}

interface PasswordUpdateResponse {
    message?: string;
}

interface ApiErrorResponse {
    message?: string;
}

const AdminSettings = () => {
    const { admin } = useAdmin();

    const [passwords, setPasswords] = useState<PasswordForm>({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
    });

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    const changePassword = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        setError('');
        setNotice('');

        const passwordError = validateStrongPassword(passwords.newPassword);

        if (passwordError) {
            setError(passwordError);
            return;
        }

        if (passwords.newPassword !== passwords.confirmPassword) {
            setError('The new passwords do not match.');
            return;
        }

        setSaving(true);

        try {
            const response = await adminAxios.put<PasswordUpdateResponse>(
                '/admin/auth/password',
                {
                    currentPassword: passwords.currentPassword,
                    newPassword: passwords.newPassword,
                }
            );

            setNotice(
                response.data.message || 'Password changed successfully.'
            );

            setPasswords({
                currentPassword: '',
                newPassword: '',
                confirmPassword: '',
            });
        } catch (requestError: unknown) {
            if (axios.isAxiosError<ApiErrorResponse>(requestError)) {
                setError(
                    requestError.response?.data?.message ||
                    'Unable to change password.'
                );
            } else {
                setError('Unable to change password.');
            }
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="admin-settings-page mx-auto max-w-5xl space-y-6">
            <header>
                <p className="mb-2 text-sm font-medium text-blue-700">
                    Workspace preferences
                </p>

                <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                    Settings & security
                </h1>

                <p className="mt-2 text-sm text-slate-500">
                    Manage your administrator account and access credentials.
                </p>
            </header>

            <ErrorMessage
                message={error}
                onDismiss={() => setError('')}
            />

            {notice && (
                <div
                    role="status"
                    className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
                >
                    {notice}
                </div>
            )}

            <section className="grid gap-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
                <div className="admin-profile-card rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                        <LuShieldCheck className="h-5 w-5" />
                    </div>

                    <h2 className="mt-5 text-lg font-semibold text-slate-900">
                        Administrator profile
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Your account identity and access role.
                    </p>

                    <dl className="mt-6 space-y-4">
                        <div>
                            <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">
                                Name
                            </dt>

                            <dd className="mt-1 text-sm font-medium text-slate-800">
                                {admin?.name || '—'}
                            </dd>
                        </div>

                        <div>
                            <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">
                                Email address
                            </dt>

                            <dd className="mt-1 break-all text-sm font-medium text-slate-800">
                                {admin?.email || '—'}
                            </dd>
                        </div>

                        <div>
                            <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">
                                Role
                            </dt>

                            <dd className="mt-1 text-sm font-medium text-slate-800">
                                {admin?.role || 'Administrator'}
                            </dd>
                        </div>

                        <div>
                            <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">
                                Last login
                            </dt>

                            <dd className="mt-1 text-sm font-medium text-slate-800">
                                {admin?.lastLogin
                                    ? formatLastLogin(admin.lastLogin)
                                    : '—'}
                            </dd>
                        </div>
                    </dl>
                </div>

                <form
                    onSubmit={changePassword}
                    className="admin-password-card rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6"
                >
                    <div className="flex items-start gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                            <LuKeyRound className="h-5 w-5" />
                        </span>

                        <div>
                            <h2 className="text-lg font-semibold text-slate-900">
                                Change password
                            </h2>

                            <p className="mt-1 text-sm text-slate-500">
                                Verify your current password before setting a new one.
                            </p>
                        </div>
                    </div>

                    <div className="mt-6 space-y-4">
                        <label className="block text-sm font-medium text-slate-700">
                            Current password

                            <input
                                required
                                type="password"
                                autoComplete="current-password"
                                value={passwords.currentPassword}
                                onChange={(event) =>
                                    setPasswords({
                                        ...passwords,
                                        currentPassword: event.target.value,
                                    })
                                }
                                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </label>

                        <label className="block text-sm font-medium text-slate-700">
                            New password

                            <input
                                required
                                type="password"
                                minLength={8}
                                autoComplete="new-password"
                                value={passwords.newPassword}
                                onChange={(event) =>
                                    setPasswords({
                                        ...passwords,
                                        newPassword: event.target.value,
                                    })
                                }
                                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />

                            <span className="mt-1.5 block text-xs font-normal text-slate-500">
                                8+ characters, uppercase and lowercase letters, number, and special character.
                            </span>
                        </label>

                        <label className="block text-sm font-medium text-slate-700">
                            Confirm new password

                            <input
                                required
                                type="password"
                                minLength={8}
                                autoComplete="new-password"
                                value={passwords.confirmPassword}
                                onChange={(event) =>
                                    setPasswords({
                                        ...passwords,
                                        confirmPassword: event.target.value,
                                    })
                                }
                                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </label>
                    </div>

                    <button
                        disabled={saving}
                        className="mt-6 w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60 sm:w-auto"
                    >
                        {saving ? 'Saving changes…' : 'Update password'}
                    </button>
                </form>
            </section>
        </div>
    );
};

export default AdminSettings;