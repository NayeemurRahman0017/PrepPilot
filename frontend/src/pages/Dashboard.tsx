import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { LuArrowRight, LuArrowUpRight, LuBriefcaseBusiness, LuCheck, LuFileText, LuMessageSquareText, LuSparkles } from 'react-icons/lu';
import { useAuth } from '../context/useAuth';
import { resumeService } from '../services/resumeService';
import { sessionService } from '../services/sessionService';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';

const Dashboard = () => {
    const { user } = useAuth();
    const [resumes, setResumes] = useState([]);
    const [sessions, setSessions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [stats, setStats] = useState({
        totalResumes: 0,
        totalSessions: 0,
        averageScore: null,
        completedSessions: 0,
    });

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const [resumesRes, sessionsRes] = await Promise.all([
                    resumeService.getAll(),
                    sessionService.getAll(),
                ]);

                const resumesData = resumesRes.data.data || [];
                const sessionsData = sessionsRes.data.data || [];
                setResumes(resumesData);
                setSessions(sessionsData);

                const completed = sessionsData.filter((session) => session.status === 'completed').length;
                const scoredResumes = resumesData.filter((resume) => (
                    resume.atsScore != null && Number.isFinite(Number(resume.atsScore))
                ));
                const averageScore = scoredResumes.length
                    ? scoredResumes.reduce((total, resume) => total + (Number(resume.atsScore) || 0), 0) / scoredResumes.length
                    : null;

                setStats({
                    totalResumes: resumesData.length,
                    totalSessions: sessionsData.length,
                    averageScore: averageScore === null ? null : Math.round(averageScore),
                    completedSessions: completed,
                });
                setError('');
            } catch (err) {
                console.error('Error fetching dashboard data:', err);
                setError('Failed to load dashboard data');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    if (loading) {
        return <LoadingSpinner fullScreen />;
    }

    const scoreTrend = resumes
        .filter((resume) => resume.atsScore != null && Number.isFinite(Number(resume.atsScore)))
        .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
        .slice(-8)
        .map((resume) => ({
            date: new Date(resume.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
            score: Number(resume.atsScore) || 0,
        }));

    return (
        <div className="mx-auto w-full max-w-360 px-[clamp(18px,3.2vw,48px)] pb-12 pt-9 max-[760px]:pt-7">
            <header className="mb-7 flex flex-col items-stretch justify-between gap-4.5 min-[601px]:flex-row min-[601px]:items-end min-[601px]:gap-6">
                <div>
                    <p className="mb-2.25 flex items-center gap-1.75 text-[.72rem] font-bold uppercase tracking-[.09em] text-primary"><LuSparkles className="size-3.5" /> Your career workspace</p>
                    <h1 className="m-0 text-[clamp(1.7rem,3vw,2.15rem)] font-bold leading-[1.15] tracking-tight text-base-content">Good to see you, {user?.name?.split(' ')[0] || 'there'}.</h1>
                    <p className="mt-2.25 text-[.94rem] text-secondary">Small steps add up. Here’s where your preparation stands.</p>
                </div>
                <Link to="/resume" className="btn btn-primary whitespace-nowrap max-[600px]:w-full">
                    <LuFileText className="size-4" aria-hidden="true" /> Build a resume <LuArrowRight className="size-4" aria-hidden="true" />
                </Link>
            </header>

            <ErrorMessage message={error} onDismiss={() => setError('')} />

            <section className="mb-5 grid grid-cols-2 gap-2.5 min-[601px]:gap-4 min-[1101px]:grid-cols-4" aria-label="Career preparation statistics">
                <MetricCard label="Resumes created" value={stats.totalResumes} detail="Your resume library" icon={LuFileText} tone="primary" />
                <MetricCard label="Interview sessions" value={stats.totalSessions} detail="Practice runs started" icon={LuMessageSquareText} tone="accent" />
                <MetricCard
                    label="Average ATS score"
                    value={stats.averageScore === null ? '—' : `${stats.averageScore}%`}
                    detail={stats.averageScore === null
                        ? (stats.totalResumes ? 'No scored resumes yet' : 'Create a resume to get started')
                        : 'Across your scored resumes'}
                    icon={LuSparkles}
                    tone="info"
                />
                <MetricCard label="Sessions completed" value={stats.completedSessions} detail="Interview practice finished" icon={LuCheck} tone="success" />
            </section>

            <section className="mb-4.5 grid gap-4.5 min-[761px]:grid-cols-[minmax(0,1.2fr)_minmax(280px,.8fr)] min-[1101px]:grid-cols-[minmax(0,1.55fr)_minmax(300px,.95fr)]">
                <div className="min-w-0 rounded-2xl border border-base-300 bg-base-100 p-4.25 shadow-sm sm:p-5.5">
                    <div className="flex items-center justify-between gap-4">
                        <div>
                            <p className="mb-1.5 text-[.65rem] font-bold uppercase tracking-[.09em] text-primary">Resume insights</p>
                            <h2 className="m-0 text-base font-semibold tracking-tight text-base-content">ATS score history</h2>
                        </div>
                        <span className="text-xl font-bold text-base-content">{stats.averageScore === null ? '—' : `${stats.averageScore}%`} <small className="text-xs font-medium text-(--text-muted)">average</small></span>
                    </div>
                    {scoreTrend.length > 0 ? (
                        <div className="mb-1.25 mt-4.5 h-59.5 w-full max-[600px]:h-51.25">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={scoreTrend} margin={{ top: 10, right: 8, left: -22, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#0d9488" stopOpacity={0.2} />
                                            <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid vertical={false} stroke="var(--border-color)" strokeDasharray="4 5" />
                                    <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                                    <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                                    <Tooltip
                                        contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border-color)', borderRadius: 12, color: 'var(--text-primary)' }}
                                        formatter={(value) => [`${value}%`, 'ATS score']}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="score"
                                        stroke="#0d9488"
                                        strokeWidth={2.5}
                                        fill="url(#scoreFill)"
                                        activeDot={{ r: 5, fill: '#0d9488', stroke: 'var(--bg-surface)', strokeWidth: 3 }}
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <div className="flex min-h-64.5 flex-col items-center justify-center p-4.5 text-center">
                            <span className="mb-3 grid size-10.5 place-items-center rounded-[13px] bg-primary/10 text-primary"><LuFileText className="size-4.75" /></span>
                            <p className="mb-1 text-[.86rem] font-semibold text-base-content">Your score history will appear here</p>
                            <span className="text-xs text-(--text-muted)">Create or update a resume to see your ATS insights.</span>
                            <Link className="mt-3.25 inline-flex items-center gap-1.5 text-xs font-semibold text-primary no-underline" to="/resume">Open resume studio <LuArrowRight className="size-3.5" /></Link>
                        </div>
                    )}
                    <div className="flex items-center justify-between gap-3 border-t border-base-300 pt-3.5 text-[.71rem] text-(--text-muted)">
                        <span className="inline-flex items-center gap-1.75"><span className="size-1.75 rounded-full bg-primary" /> ATS score by resume</span>
                        <Link className="inline-flex items-center gap-1.75 text-xs font-semibold text-primary no-underline" to="/resume">View resumes <LuArrowRight className="size-3.5" /></Link>
                    </div>
                </div>

                <div className="flex min-w-0 flex-col rounded-2xl border border-base-300 bg-base-100 p-4.25 shadow-sm sm:p-5.5">
                    <div className="mb-4 flex items-center justify-between gap-4">
                        <div>
                            <p className="mb-1.5 text-[.65rem] font-bold uppercase tracking-[.09em] text-primary">Keep moving forward</p>
                            <h2 className="m-0 text-base font-semibold tracking-tight text-base-content">Pick up where you left off</h2>
                        </div>
                    </div>
                    <Link to="/interview" className="flex items-center gap-3 border-t border-base-300 py-3.25 text-base-content no-underline transition-transform hover:translate-x-0.75">
                        <span className="grid size-9.5 flex-[0_0_38px] place-items-center rounded-[11px] bg-primary/10 text-primary"><LuMessageSquareText className="size-4.5" /></span>
                        <span className="grid min-w-0 flex-1 gap-1"><strong className="text-[.79rem] font-semibold">Practice an interview</strong><small className="text-[.69rem] leading-[1.4] text-(--text-muted)">Build confidence with role-specific questions</small></span>
                        <LuArrowRight className="size-3.75 shrink-0 text-(--text-muted)" />
                    </Link>
                    <Link to="/roadmap" className="flex items-center gap-3 border-t border-base-300 py-3.25 text-base-content no-underline transition-transform hover:translate-x-0.75">
                        <span className="grid size-9.5 flex-[0_0_38px] place-items-center rounded-[11px] bg-accent/10 text-accent"><LuSparkles className="size-4.5" /></span>
                        <span className="grid min-w-0 flex-1 gap-1"><strong className="text-[.79rem] font-semibold">Explore your career path</strong><small className="text-[.69rem] leading-[1.4] text-(--text-muted)">Turn your next goal into a clear plan</small></span>
                        <LuArrowRight className="size-3.75 shrink-0 text-(--text-muted)" />
                    </Link>
                    <Link to="/jobs" className="flex items-center gap-3 border-t border-base-300 py-3.25 text-base-content no-underline transition-transform hover:translate-x-0.75">
                        <span className="grid size-9.5 flex-[0_0_38px] place-items-center rounded-[11px] bg-info/10 text-info"><LuBriefcaseBusiness className="size-4.5" /></span>
                        <span className="grid min-w-0 flex-1 gap-1"><strong className="text-[.79rem] font-semibold">Find your next role</strong><small className="text-[.69rem] leading-[1.4] text-(--text-muted)">Discover opportunities that fit your goals</small></span>
                        <LuArrowRight className="size-3.75 shrink-0 text-(--text-muted)" />
                    </Link>
                </div>
            </section>

            <section className="grid grid-cols-1 gap-4.5 min-[761px]:grid-cols-2">
                <div className="min-h-62.5 min-w-0 rounded-2xl border border-base-300 bg-base-100 p-4.25 shadow-sm sm:p-5.5">
                    <div className="mb-3.75 flex items-center justify-between gap-4">
                        <div><p className="mb-1.5 text-[.65rem] font-bold uppercase tracking-[.09em] text-primary">Your documents</p><h2 className="m-0 text-base font-semibold tracking-tight text-base-content">Recent resumes</h2></div>
                        <Link to="/resume" className="inline-flex items-center gap-1.75 text-xs font-semibold text-primary no-underline">View all <LuArrowRight className="size-3.5" /></Link>
                    </div>
                    {resumes.length === 0 ? (
                        <EmptyList message="No resumes yet. Create your first one to get started." />
                    ) : (
                        <div className="grid">
                            {resumes.slice(0, 5).map((resume) => (
                                <Link to="/resume" key={resume._id} className="group flex min-w-0 items-center gap-2.75 border-t border-base-300 py-3 text-base-content no-underline max-[600px]:gap-2">
                                    <span className="grid size-9 flex-[0_0_36px] place-items-center rounded-[10px] bg-primary/10 text-primary"><LuFileText className="size-4.25" /></span>
                                    <span className="grid min-w-0 flex-1 gap-1">
                                        <strong className="overflow-hidden text-ellipsis whitespace-nowrap text-[.79rem] font-semibold group-hover:text-primary">{resume.title || 'Untitled resume'}</strong>
                                        <small className="overflow-hidden text-ellipsis whitespace-nowrap text-[.69rem] text-(--text-muted)">v{resume.version} · {new Date(resume.createdAt).toLocaleDateString()}</small>
                                    </span>
                                    <span className={`badge badge-sm ${(resume.atsScore || 0) >= 70 ? 'badge-success' : 'badge-warning'}`}>{resume.atsScore || 0}%</span>
                                    <LuArrowUpRight className="size-3.5 shrink-0 text-(--text-muted) opacity-0 transition-opacity group-hover:opacity-100 max-[600px]:hidden" />
                                </Link>
                            ))}
                        </div>
                    )}
                </div>

                <div className="min-h-62.5 min-w-0 rounded-2xl border border-base-300 bg-base-100 p-4.25 shadow-sm sm:p-5.5">
                    <div className="mb-3.75 flex items-center justify-between gap-4">
                        <div><p className="mb-1.5 text-[.65rem] font-bold uppercase tracking-[.09em] text-primary">Practice history</p><h2 className="m-0 text-base font-semibold tracking-tight text-base-content">Recent sessions</h2></div>
                        <Link to="/interview" className="inline-flex items-center gap-1.75 text-xs font-semibold text-primary no-underline">View all <LuArrowRight className="size-3.5" /></Link>
                    </div>
                    {sessions.length === 0 ? (
                        <EmptyList message="Your interview practice sessions will show up here." />
                    ) : (
                        <div className="grid">
                            {sessions.slice(0, 5).map((session) => (
                                <Link to="/interview" key={session._id} className="group flex min-w-0 items-center gap-2.75 border-t border-base-300 py-3 text-base-content no-underline max-[600px]:gap-2">
                                    <span className="grid size-9 flex-[0_0_36px] place-items-center rounded-[10px] bg-accent/10 text-accent"><LuMessageSquareText className="size-4.25" /></span>
                                    <span className="grid min-w-0 flex-1 gap-1">
                                        <strong className="overflow-hidden text-ellipsis whitespace-nowrap text-[.79rem] font-semibold group-hover:text-primary">{session.title || 'Interview practice'}</strong>
                                        <small className="overflow-hidden text-ellipsis whitespace-nowrap text-[.69rem] text-(--text-muted)">{session.jobRole || 'General practice'} · {new Date(session.createdAt).toLocaleDateString()}</small>
                                    </span>
                                    <span className={`badge badge-sm ${session.status === 'completed' ? 'badge-success' : session.status === 'in-progress' ? 'badge-info' : 'badge-warning'}`}>{session.status}</span>
                                    <LuArrowUpRight className="size-3.5 shrink-0 text-(--text-muted) opacity-0 transition-opacity group-hover:opacity-100 max-[600px]:hidden" />
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
};

const MetricCard = ({ label, value, detail, icon: Icon, tone }) => (
    <article className="card min-w-0 border border-base-300 bg-base-100 p-3.75 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md sm:p-5">
        <div className={`mb-3.25 grid size-8.5 place-items-center rounded-[11px] min-[601px]:mb-4.25 min-[601px]:size-9.5 ${metricToneClasses[tone]}`}><Icon className="size-4.5" aria-hidden="true" /></div>
        <p className="mb-1.25 text-[.72rem] font-medium text-secondary min-[601px]:text-[.8rem]">{label}</p>
        <strong className="block text-[1.45rem] font-bold leading-tight tracking-tight text-base-content min-[601px]:text-[1.7rem]">{value}</strong>
        <small className="mt-1.75 block text-[.65rem] leading-[1.35] text-(--text-muted) min-[601px]:text-[.72rem]">{detail}</small>
    </article>
);

const EmptyList = ({ message }) => (
    <div className="flex min-h-36.25 flex-col items-center justify-center p-5 text-center">
        <span className="mb-3 grid size-10.5 place-items-center rounded-[13px] bg-primary/10 text-primary"><LuFileText className="size-4.75" /></span>
        <p className="m-0 max-w-65 text-[.78rem] leading-[1.55] text-(--text-muted)">{message}</p>
    </div>
);

const metricToneClasses = {
    primary: 'bg-primary/10 text-primary',
    accent: 'bg-accent/10 text-accent',
    info: 'bg-info/10 text-info',
    success: 'bg-success/10 text-success',
};

export default Dashboard;
