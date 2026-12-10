import { useState } from 'react';
import { FaCheckCircle, FaEye, FaEyeSlash, FaLock, FaShieldAlt } from 'react-icons/fa';
import { validateStrongPassword } from '../../utils/passwordValidation';

const PasswordChange = ({ onSave }) => {
    const [formData, setFormData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
    });
    const [showPasswords, setShowPasswords] = useState({
        current: false,
        new: false,
        confirm: false,
    });
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const getPasswordStrength = (password) => {
        let score = 0;
        if (password.length >= 8) score++;
        if (password.length >= 12) score++;
        if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
        if (/\d/.test(password)) score++;
        if (/[^a-zA-Z0-9]/.test(password)) score++;
        return score;
    };

    const strength = getPasswordStrength(formData.newPassword);
    const strengthLabel = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong', 'Very Strong'][strength];
    const strengthColor = ['bg-red-500', 'bg-red-400', 'bg-yellow-500', 'bg-yellow-400', 'bg-green-500', 'bg-green-600'][strength];

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!formData.currentPassword || !formData.newPassword || !formData.confirmPassword) {
            setError('Please fill in all fields');
            return;
        }

        const passwordError = validateStrongPassword(formData.newPassword);
        if (passwordError) {
            setError(passwordError);
            return;
        }

        if (formData.newPassword !== formData.confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        if (formData.currentPassword === formData.newPassword) {
            setError('New password must be different from current password');
            return;
        }

        setSaving(true);
        const success = await onSave({
            currentPassword: formData.currentPassword,
            newPassword: formData.newPassword,
        });

        if (success) {
            setFormData({ currentPassword: '', newPassword: '', confirmPassword: '' });
        }
        setSaving(false);
    };

    return (
        <div className="max-w-2xl animate-fade-in">
            <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-center space-x-3 mb-6">
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-2xl">
                        <FaLock className="text-blue-600" aria-hidden="true" />
                    </div>
                    <div>
                        <h2 className="text-lg font-semibold text-gray-900">Change Password</h2>
                        <p className="text-sm text-gray-500">Update your account password</p>
                    </div>
                </div>

                {error && (
                    <div className="alert alert-error mb-4">
                        <span>{error}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Current Password *
                        </label>
                        <div className="relative">
                            <input
                                type={showPasswords.current ? 'text' : 'password'}
                                value={formData.currentPassword}
                                onChange={(e) => setFormData({ ...formData, currentPassword: e.target.value })}
                                className="input input-bordered w-full pr-12"
                                placeholder="Enter current password"
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setShowPasswords({ ...showPasswords, current: !showPasswords.current })}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                            >
                                {showPasswords.current ? <FaEye aria-hidden="true" /> : <FaEyeSlash aria-hidden="true" />}
                            </button>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            New Password *
                        </label>
                        <div className="relative">
                            <input
                                type={showPasswords.new ? 'text' : 'password'}
                                value={formData.newPassword}
                                onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
                                className="input input-bordered w-full pr-12"
                                placeholder="Enter new password"
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setShowPasswords({ ...showPasswords, new: !showPasswords.new })}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                            >
                                {showPasswords.new ? <FaEye aria-hidden="true" /> : <FaEyeSlash aria-hidden="true" />}
                            </button>
                        </div>
                        {formData.newPassword && (
                            <div className="mt-2">
                                <div className="flex justify-between items-center mb-1">
                                    <span className="text-xs text-gray-500">Password strength</span>
                                    <span className="text-xs font-medium">{strengthLabel}</span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-1.5">
                                    <div
                                        className={`h-1.5 rounded-full transition-all ${strengthColor}`}
                                        style={{ width: `${(strength / 5) * 100}%` }}
                                    />
                                </div>
                            </div>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Confirm New Password *
                        </label>
                        <div className="relative">
                            <input
                                type={showPasswords.confirm ? 'text' : 'password'}
                                value={formData.confirmPassword}
                                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                                className="input input-bordered w-full pr-12"
                                placeholder="Confirm new password"
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                            >
                                {showPasswords.confirm ? <FaEye aria-hidden="true" /> : <FaEyeSlash aria-hidden="true" />}
                            </button>
                        </div>
                        {formData.confirmPassword && formData.newPassword !== formData.confirmPassword && (
                            <p className="text-xs text-red-500 mt-1">Passwords do not match</p>
                        )}
                    </div>

                    {/* Password Tips */}
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <p className="text-sm font-medium text-blue-900 mb-2">Password Requirements:</p>
                        <ul className="text-xs text-blue-700 space-y-1">
                            <li className="flex items-center">
                                {formData.newPassword.length >= 8
                                    ? <FaCheckCircle className="mr-2 text-green-600" aria-hidden="true" />
                                    : <span className="w-3 h-3 mr-2 border border-blue-400 rounded-full" aria-hidden="true" />}
                                At least 8 characters
                            </li>
                            <li className="flex items-center">
                                {/[a-z]/.test(formData.newPassword) && /[A-Z]/.test(formData.newPassword)
                                    ? <FaCheckCircle className="mr-2 text-green-600" aria-hidden="true" />
                                    : <span className="w-3 h-3 mr-2 border border-blue-400 rounded-full" aria-hidden="true" />}
                                Uppercase and lowercase letters
                            </li>
                            <li className="flex items-center">
                                {/\d/.test(formData.newPassword)
                                    ? <FaCheckCircle className="mr-2 text-green-600" aria-hidden="true" />
                                    : <span className="w-3 h-3 mr-2 border border-blue-400 rounded-full" aria-hidden="true" />}
                                At least one number
                            </li>
                            <li className="flex items-center">
                                {/[^a-zA-Z0-9]/.test(formData.newPassword)
                                    ? <FaCheckCircle className="mr-2 text-green-600" aria-hidden="true" />
                                    : <span className="w-3 h-3 mr-2 border border-blue-400 rounded-full" aria-hidden="true" />}
                                At least one special character
                            </li>
                        </ul>
                    </div>

                    <button
                        type="submit"
                        disabled={saving}
                        className="btn btn-primary w-full"
                    >
                        {saving ? 'Updating...' : (
                            <>
                                <FaLock className="inline-block mr-2" aria-hidden="true" />
                                Update Password
                            </>
                        )}
                    </button>
                </form>
            </div>

            {/* Security Info */}
            <div className="bg-white rounded-xl shadow-sm p-6 mt-6">
                <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                    <FaShieldAlt className="mr-2 text-blue-600" aria-hidden="true" />
                    Security Tips
                </h3>
                <ul className="space-y-2 text-sm text-gray-600">
                    <li className="flex items-start">
                        <span className="mr-2">•</span>
                        Never share your password with anyone
                    </li>
                    <li className="flex items-start">
                        <span className="mr-2">•</span>
                        Use a unique password for this account
                    </li>
                    <li className="flex items-start">
                        <span className="mr-2">•</span>
                        Change your password regularly
                    </li>
                    <li className="flex items-start">
                        <span className="mr-2">•</span>
                        Use a password manager to store passwords securely
                    </li>
                </ul>
            </div>
        </div>
    );
};

export default PasswordChange;