import { useState } from 'react';
import { FaExclamationTriangle, FaTrash } from 'react-icons/fa';

interface DangerZoneProps {
    onDelete: (password: string) => Promise<void>;
}

const DangerZone = ({ onDelete }: DangerZoneProps) => {
    const [showModal, setShowModal] = useState(false);
    const [password, setPassword] = useState('');
    const [confirmText, setConfirmText] = useState('');
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState('');

    const handleDelete = async () => {
        if (confirmText !== 'DELETE') {
            setError('Please type DELETE to confirm');
            return;
        }

        if (!password) {
            setError('Password is required');
            return;
        }

        setDeleting(true);
        setError('');

        try {
            await onDelete(password);
        } catch (err: unknown) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Failed to delete account'
            );

            setDeleting(false);
        }
    };

    return (
        <div className="max-w-2xl animate-fade-in">
            <div className="bg-white rounded-xl shadow-sm border-2 border-red-200 p-6">
                <div className="flex items-start space-x-3 mb-4">
                    <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center text-2xl">
                        <FaExclamationTriangle className="text-red-600" aria-hidden="true" />
                    </div>

                    <div>
                        <h2 className="text-lg font-semibold text-red-900">Danger Zone</h2>
                        <p className="text-sm text-red-600">Irreversible actions. Please be careful.</p>
                    </div>
                </div>

                <div className="border-t border-red-200 pt-4">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div>
                            <p className="font-medium text-gray-900">Delete Account</p>
                            <p className="text-sm text-gray-500 mt-1">
                                Permanently delete your account and all associated data (resumes, sessions, tests, applications)
                            </p>
                        </div>

                        <button
                            onClick={() => setShowModal(true)}
                            className="btn bg-red-600 hover:bg-red-700 text-white border-none"
                        >
                            <FaTrash className="mr-2" aria-hidden="true" />
                            Delete Account
                        </button>
                    </div>
                </div>
            </div>

            {/* Confirmation Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
                        <div className="text-center mb-4">
                            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center text-3xl mx-auto mb-3">
                                <FaExclamationTriangle className="text-red-600" aria-hidden="true" />
                            </div>

                            <h3 className="text-xl font-bold text-gray-900">Delete Account?</h3>

                            <p className="text-sm text-gray-600 mt-2">
                                This action cannot be undone. All your data will be permanently deleted.
                            </p>
                        </div>

                        {error && (
                            <div className="alert alert-error mb-4">
                                <span>{error}</span>
                            </div>
                        )}

                        <div className="space-y-3 mb-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Confirm your password
                                </label>

                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="input input-bordered w-full"
                                    placeholder="Enter your password"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Type <code className="bg-gray-100 px-1.5 py-0.5 rounded">DELETE</code> to confirm
                                </label>

                                <input
                                    type="text"
                                    value={confirmText}
                                    onChange={(e) => setConfirmText(e.target.value)}
                                    className="input input-bordered w-full"
                                    placeholder="DELETE"
                                />
                            </div>
                        </div>

                        <div className="flex gap-2">
                            <button
                                onClick={() => {
                                    setShowModal(false);
                                    setPassword('');
                                    setConfirmText('');
                                    setError('');
                                }}
                                className="btn btn-ghost flex-1"
                                disabled={deleting}
                            >
                                Cancel
                            </button>

                            <button
                                onClick={handleDelete}
                                disabled={deleting || confirmText !== 'DELETE' || !password}
                                className="btn bg-red-600 hover:bg-red-700 text-white border-none flex-1"
                            >
                                {deleting ? 'Deleting...' : 'Delete Permanently'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DangerZone;