import { useState } from 'react';
import { FaSave } from 'react-icons/fa';

const ProfileInfo = ({ user, onSave }) => {
    const [formData, setFormData] = useState({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        location: user.location || '',
        bio: user.bio || '',
        jobTitle: user.jobTitle || '',
        company: user.company || '',
        website: user.website || '',
        linkedin: user.linkedin || '',
        github: user.github || '',
        twitter: user.twitter || '',
        portfolio: user.portfolio || '',
    });

    const [skillsInput, setSkillsInput] = useState((user.skills || []).join(', '));
    const [languagesInput, setLanguagesInput] = useState((user.languages || []).join(', '));
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const handleChange = (field, value) => {
        setFormData({ ...formData, [field]: value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSaving(true);

        const skills = skillsInput.split(',').map((s) => s.trim()).filter(Boolean);
        const languages = languagesInput.split(',').map((s) => s.trim()).filter(Boolean);

        try {
            await onSave({ ...formData, skills, languages });
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to save');
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6 animate-fade-in">
            {error && (
                <div className="alert alert-error">
                    <span>{error}</span>
                </div>
            )}

            {/* Basic Info */}
            <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="text-lg font-semibold mb-4">Basic Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Full Name *
                        </label>
                        <input
                            type="text"
                            value={formData.name}
                            onChange={(e) => handleChange('name', e.target.value)}
                            className="input input-bordered w-full"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Email *
                        </label>
                        <input
                            type="email"
                            value={formData.email}
                            onChange={(e) => handleChange('email', e.target.value)}
                            className="input input-bordered w-full"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Phone
                        </label>
                        <input
                            type="tel"
                            value={formData.phone}
                            onChange={(e) => handleChange('phone', e.target.value)}
                            className="input input-bordered w-full"
                            placeholder="+880 123456789"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Location
                        </label>
                        <input
                            type="text"
                            value={formData.location}
                            onChange={(e) => handleChange('location', e.target.value)}
                            className="input input-bordered w-full"
                            placeholder="Dhaka, Bangladesh"
                        />
                    </div>
                </div>
            </div>

            {/* Professional Info */}
            <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="text-lg font-semibold mb-4">Professional Information</h3>
                <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Job Title
                            </label>
                            <input
                                type="text"
                                value={formData.jobTitle}
                                onChange={(e) => handleChange('jobTitle', e.target.value)}
                                className="input input-bordered w-full"
                                placeholder="Full Stack Developer"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Company
                            </label>
                            <input
                                type="text"
                                value={formData.company}
                                onChange={(e) => handleChange('company', e.target.value)}
                                className="input input-bordered w-full"
                                placeholder="Company name"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Bio
                        </label>
                        <textarea
                            value={formData.bio}
                            onChange={(e) => handleChange('bio', e.target.value)}
                            rows={4}
                            maxLength={500}
                            className="input input-bordered w-full"
                            placeholder="Tell us about yourself..."
                        />
                        <p className="text-xs text-gray-500 mt-1">{formData.bio.length}/500</p>
                    </div>
                </div>
            </div>

            {/* Social Links */}
            <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="text-lg font-semibold mb-4">Social & Portfolio</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Website
                        </label>
                        <input
                            type="text"
                            value={formData.website}
                            onChange={(e) => handleChange('website', e.target.value)}
                            className="input input-bordered w-full"
                            placeholder="yourwebsite.com"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            LinkedIn
                        </label>
                        <input
                            type="text"
                            value={formData.linkedin}
                            onChange={(e) => handleChange('linkedin', e.target.value)}
                            className="input input-bordered w-full"
                            placeholder="linkedin.com/in/username"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            GitHub
                        </label>
                        <input
                            type="text"
                            value={formData.github}
                            onChange={(e) => handleChange('github', e.target.value)}
                            className="input input-bordered w-full"
                            placeholder="github.com/username"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Twitter
                        </label>
                        <input
                            type="text"
                            value={formData.twitter}
                            onChange={(e) => handleChange('twitter', e.target.value)}
                            className="input input-bordered w-full"
                            placeholder="twitter.com/username"
                        />
                    </div>
                    <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Portfolio
                        </label>
                        <input
                            type="text"
                            value={formData.portfolio}
                            onChange={(e) => handleChange('portfolio', e.target.value)}
                            className="input input-bordered w-full"
                            placeholder="portfolio-url.com"
                        />
                    </div>
                </div>
            </div>

            {/* Skills & Languages */}
            <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="text-lg font-semibold mb-4">Skills & Languages</h3>
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Skills (comma separated)
                        </label>
                        <input
                            type="text"
                            value={skillsInput}
                            onChange={(e) => setSkillsInput(e.target.value)}
                            className="input input-bordered w-full"
                            placeholder="JavaScript, React, Node.js, MongoDB"
                        />
                        <div className="flex flex-wrap gap-2 mt-2">
                            {skillsInput.split(',').map((skill) => skill.trim()).filter(Boolean).map((skill, i) => (
                                <span key={i} className="px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs">
                                    {skill}
                                </span>
                            ))}
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Languages (comma separated)
                        </label>
                        <input
                            type="text"
                            value={languagesInput}
                            onChange={(e) => setLanguagesInput(e.target.value)}
                            className="input input-bordered w-full"
                            placeholder="English, Bengali, Hindi"
                        />
                    </div>
                </div>
            </div>

            {/* Save Button */}
            <div className="flex justify-end gap-3 sticky bottom-4 bg-white p-4 rounded-xl shadow-lg border border-gray-200">
                <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="btn btn-outline btn-neutral"
                    disabled={saving}
                >
                    Reset
                </button>
                <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={saving}
                >
                    {saving ? 'Saving...' : (
                        <>
                            <FaSave className="inline-block mr-2" aria-hidden="true" />
                            Save Changes
                        </>
                    )}
                </button>
            </div>
        </form>
    );
};

export default ProfileInfo;