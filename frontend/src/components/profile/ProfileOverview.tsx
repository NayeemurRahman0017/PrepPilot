import { Link } from 'react-router-dom';
import { FaBrain, FaClipboardList, FaComment, FaEnvelope, FaGithub, FaGlobe, FaLinkedinIn, FaMapMarkerAlt, FaMobileAlt, FaPalette, FaThumbtack, FaTwitter } from 'react-icons/fa';
import { FaFileLines } from 'react-icons/fa6';

const panelClassName = 'profile-panel rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6';

const ProfileOverview = ({ user, stats }) => {
    const statCards = [
        { label: 'Resumes', value: stats?.resumes || 0, icon: FaFileLines, iconBg: 'bg-teal-50', iconColor: 'text-teal-600', to: '/resume' },
        { label: 'Interview Sessions', value: stats?.sessions || 0, icon: FaComment, iconBg: 'bg-emerald-50', iconColor: 'text-emerald-600', to: '/interview' },
        { label: 'Saved Jobs', value: stats?.savedJobs || 0, icon: FaThumbtack, iconBg: 'bg-emerald-50', iconColor: 'text-emerald-600', to: '/saved-jobs' },
        { label: 'Applications', value: stats?.applications || 0, icon: FaClipboardList, iconBg: 'bg-orange-50', iconColor: 'text-orange-600', to: '/applications' },
        { label: 'Tests Taken', value: stats?.tests || 0, icon: FaBrain, iconBg: 'bg-teal-50', iconColor: 'text-teal-600', to: '/aptitude' },
    ];

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Stats */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-5">
                {statCards.map((stat) => (
                    <Link
                        key={stat.label}
                        to={stat.to}
                        className="profile-stat-card group flex min-h-36 min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-teal-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 sm:min-h-40 sm:p-5"
                    >
                        <div className={`profile-stat-icon mb-3 flex h-11 w-11 items-center justify-center rounded-xl ${stat.iconBg} ${stat.iconColor} text-lg transition-transform duration-200 group-hover:scale-105`}>
                            <stat.icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div className="mt-auto text-2xl font-bold leading-none tracking-tight text-slate-900 sm:text-3xl">{stat.value}</div>
                        <div className="mt-2 text-xs font-medium leading-5 text-slate-500 sm:text-sm">{stat.label}</div>
                    </Link>
                ))}
            </div>

            {/* Bio Card */}
            {user.bio && (
                <section className={panelClassName}>
                    <h2 className="profile-section-heading mb-3 text-xs font-bold uppercase tracking-[0.14em] text-slate-500">About</h2>
                    <p className="profile-detail-value whitespace-pre-wrap wrap-break-word text-sm leading-6 text-slate-700">{user.bio}</p>
                </section>
            )}

            {/* Contact Info */}
            <section className={panelClassName}>
                <h2 className="profile-section-heading mb-4 text-xs font-bold uppercase tracking-[0.14em] text-slate-500">Contact Information</h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="profile-contact-item flex min-w-0 items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 transition-colors hover:border-teal-100 hover:bg-teal-50/50">
                        <div className="profile-detail-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                            <FaEnvelope aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                            <p className="profile-detail-label text-xs text-slate-500">Email</p>
                            <p className="profile-detail-value break-all text-sm font-semibold text-slate-900">{user.email}</p>
                        </div>
                    </div>
                    {user.phone && (
                        <div className="profile-contact-item flex min-w-0 items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 transition-colors hover:border-emerald-100 hover:bg-emerald-50/50">
                            <div className="profile-detail-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                                <FaMobileAlt aria-hidden="true" />
                            </div>
                            <div className="min-w-0">
                                <p className="profile-detail-label text-xs text-slate-500">Phone</p>
                                <p className="profile-detail-value wrap-break-word text-sm font-semibold text-slate-900">{user.phone}</p>
                            </div>
                        </div>
                    )}
                    {user.location && (
                        <div className="profile-contact-item flex min-w-0 items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 transition-colors hover:border-rose-100 hover:bg-rose-50/50">
                            <div className="profile-detail-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                                <FaMapMarkerAlt aria-hidden="true" />
                            </div>
                            <div className="min-w-0">
                                <p className="profile-detail-label text-xs text-slate-500">Location</p>
                                <p className="profile-detail-value wrap-break-word text-sm font-semibold text-slate-900">{user.location}</p>
                            </div>
                        </div>
                    )}
                    {user.website && (
                        <div className="profile-contact-item flex min-w-0 items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 transition-colors hover:border-emerald-100 hover:bg-emerald-50/50">
                            <div className="profile-detail-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                                <FaGlobe aria-hidden="true" />
                            </div>
                            <div className="min-w-0">
                                <p className="profile-detail-label text-xs text-slate-500">Website</p>
                                <a
                                    href={user.website.startsWith('http') ? user.website : `https://${user.website}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="profile-detail-link break-all text-sm font-semibold text-teal-700 hover:underline"
                                >
                                    {user.website}
                                </a>
                            </div>
                        </div>
                    )}
                </div>
            </section>

            {/* Social Links */}
            {(user.linkedin || user.github || user.twitter || user.portfolio) && (
                <section className={panelClassName}>
                    <h2 className="profile-section-heading mb-4 text-xs font-bold uppercase tracking-[0.14em] text-slate-500">Social Links</h2>
                    <div className="flex flex-wrap gap-2">
                        {user.linkedin && (
                            <a
                                href={user.linkedin.startsWith('http') ? user.linkedin : `https://${user.linkedin}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="profile-social-link inline-flex min-h-10 items-center gap-2 rounded-xl border border-teal-100 bg-teal-50 px-3.5 py-2 text-sm font-medium text-teal-800 transition hover:-translate-y-0.5 hover:bg-teal-100 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
                            >
                                <FaLinkedinIn aria-hidden="true" />
                                <span>LinkedIn</span>
                            </a>
                        )}
                        {user.github && (
                            <a
                                href={user.github.startsWith('http') ? user.github : `https://${user.github}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="profile-social-link inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-800 transition hover:-translate-y-0.5 hover:bg-slate-100 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
                            >
                                <FaGithub aria-hidden="true" />
                                <span>GitHub</span>
                            </a>
                        )}
                        {user.twitter && (
                            <a
                                href={user.twitter.startsWith('http') ? user.twitter : `https://${user.twitter}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="profile-social-link inline-flex min-h-10 items-center gap-2 rounded-xl border border-teal-100 bg-teal-50 px-3.5 py-2 text-sm font-medium text-teal-800 transition hover:-translate-y-0.5 hover:bg-teal-100 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
                            >
                                <FaTwitter className="text-teal-600" aria-hidden="true" />
                                <span>Twitter</span>
                            </a>
                        )}
                        {user.portfolio && (
                            <a
                                href={user.portfolio.startsWith('http') ? user.portfolio : `https://${user.portfolio}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="profile-social-link inline-flex min-h-10 items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-3.5 py-2 text-sm font-medium text-emerald-800 transition hover:-translate-y-0.5 hover:bg-emerald-100 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                            >
                                <FaPalette className="text-emerald-600" aria-hidden="true" />
                                <span>Portfolio</span>
                            </a>
                        )}
                    </div>
                </section>
            )}

            {/* Skills */}
            {user.skills && user.skills.length > 0 && (
                <section className={panelClassName}>
                    <h2 className="profile-section-heading mb-4 text-xs font-bold uppercase tracking-[0.14em] text-slate-500">Skills</h2>
                    <div className="flex flex-wrap gap-2">
                        {user.skills.map((skill, i) => (
                            <span key={`${skill}-${i}`} className="profile-skill rounded-full border border-teal-100 bg-teal-50 px-3 py-1.5 text-sm font-medium text-teal-800">
                                {skill}
                            </span>
                        ))}
                    </div>
                </section>
            )}

            {/* Languages */}
            {user.languages && user.languages.length > 0 && (
                <section className={panelClassName}>
                    <h2 className="profile-section-heading mb-4 text-xs font-bold uppercase tracking-[0.14em] text-slate-500">Languages</h2>
                    <div className="flex flex-wrap gap-2">
                        {user.languages.map((lang, i) => (
                            <span key={`${lang}-${i}`} className="profile-skill profile-language rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-800">
                                {lang}
                            </span>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
};

export default ProfileOverview;