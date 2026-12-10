import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import LoadingSpinner from '../common/LoadingSpinner';

interface SessionFormData {
    title: string;
    jobRole: string;
    jobDescription: string;
    company: string;
    experience: string;
}

interface SessionFormProps {
    onSubmit: (formData: SessionFormData) => void;
    onClose: () => void;
    loading: boolean;
}

const SessionForm = ({
    onSubmit,
    onClose,
    loading,
}: SessionFormProps) => {
    const [formData, setFormData] = useState<SessionFormData>({
        title: '',
        jobRole: '',
        jobDescription: '',
        company: '',
        experience: '',
    });

    const [error, setError] = useState('');

    const handleChange = (
        e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
    ) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        const { title, jobRole, jobDescription } = formData;

        if (!title || !jobRole || !jobDescription) {
            setError('Please fill in all required fields');
            return;
        }

        onSubmit(formData);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl p-8 mx-4 max-h-[90vh] overflow-y-auto animate-slide-up">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-gray-900">Create Interview Session</h2>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {error && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Session Title *
                        </label>
                        <input
                            type="text"
                            name="title"
                            value={formData.title}
                            onChange={handleChange}
                            className="input input-bordered w-full"
                            placeholder="e.g., Frontend Developer Interview"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Job Role *
                        </label>
                        <input
                            type="text"
                            name="jobRole"
                            value={formData.jobRole}
                            onChange={handleChange}
                            className="input input-bordered w-full"
                            placeholder="e.g., Senior Full Stack Developer"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Company (Optional)
                        </label>
                        <input
                            type="text"
                            name="company"
                            value={formData.company}
                            onChange={handleChange}
                            className="input input-bordered w-full"
                            placeholder="e.g., Google, Microsoft"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Job Description *
                        </label>
                        <textarea
                            name="jobDescription"
                            value={formData.jobDescription}
                            onChange={handleChange}
                            rows={6}
                            className="textarea textarea-bordered w-full"
                            placeholder="Paste the job description here..."
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Experience Level (Optional)
                        </label>
                        <select
                            name="experience"
                            value={formData.experience}
                            onChange={handleChange}
                            className="select select-bordered w-full"
                        >
                            <option value="">Select experience level</option>
                            <option value="entry">Entry Level (0-2 years)</option>
                            <option value="mid">Mid Level (3-5 years)</option>
                            <option value="senior">Senior Level (6+ years)</option>
                            <option value="lead">Lead/Manager</option>
                        </select>
                    </div>

                    <div className="flex justify-end space-x-3 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="btn btn-outline btn-neutral"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="btn btn-primary flex items-center"
                        >
                            {loading ? (
                                <>
                                    <LoadingSpinner size="sm" />
                                    <span className="ml-2">Creating...</span>
                                </>
                            ) : (
                                'Create Session'
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default SessionForm;