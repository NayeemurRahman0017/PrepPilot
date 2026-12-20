import { useState, useEffect } from 'react';
import { roadmapService } from '../services/roadmapService';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import {
    LuArrowRight, LuAward, LuBookOpen, LuBriefcaseBusiness, LuCheck,
    LuCircleCheck, LuClock3, LuLightbulb, LuMap, LuPlus, LuSparkles,
    LuTarget, LuTrash2, LuX,
} from 'react-icons/lu';

const ProgressBarChart = ({ percentage }) => {
    const progress = Math.min(Math.max(Number(percentage) || 0, 0), 100);

    return (
        <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-label="Roadmap progress"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
        >
            <div
                className="h-full rounded-full bg-teal-600 transition-[width] duration-500"
                style={{ width: `${progress}%` }}
            />
        </div>
    );
};

const ProgressDonutChart = ({ percentage }) => {
    const progress = Math.min(Math.max(Number(percentage) || 0, 0), 100);
    const data = [
        { name: 'Completed', value: progress },
        { name: 'Remaining', value: 100 - progress },
    ];

    return (
        <div className="relative h-28 w-28" aria-label={`${progress}% complete`}>
            <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                    <Pie
                        data={data}
                        dataKey="value"
                        startAngle={90}
                        endAngle={-270}
                        innerRadius="68%"
                        outerRadius="92%"
                        paddingAngle={0}
                        stroke="none"
                        isAnimationActive={false}
                    >
                        <Cell fill="#0d9488" />
                        <Cell fill="#e5e7eb" />
                    </Pie>
                </PieChart>
            </ResponsiveContainer>
            <span className="absolute inset-0 flex items-center justify-center text-lg font-bold text-teal-600">
                {progress}%
            </span>
        </div>
    );
};

const getTotalRoadmapItems = (roadmapData) => {
    let count = 0;

    Object.values(roadmapData.roadmap || {}).forEach((month) => {
        count += month.actions?.length || 0;
    });

    return count;
};

const Roadmap = () => {
    const [roadmaps, setRoadmaps] = useState([]);
    const [selectedRoadmap, setSelectedRoadmap] = useState(null);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState({
        currentRole: '',
        targetRole: '',
        currentSkills: '',
        currentExperience: '',
        targetCompany: '',
    });

    useEffect(() => {
        roadmapService.getAll()
            .then((response) => {
                const roadmapData = response.data.data;
                setRoadmaps(roadmapData);
                if (roadmapData.length > 0) {
                    setSelectedRoadmap(roadmapData[0]);
                }
                setError('');
            })
            .catch((err) => {
                console.error('Error fetching roadmaps:', err);
                setError('Failed to load roadmaps');
            })
            .finally(() => setLoading(false));
    }, []);

    const handleGenerate = async (e) => {
        e.preventDefault();

        if (!formData.targetRole) {
            setError('Please enter a target role');
            return;
        }

        try {
            setGenerating(true);
            setError('');
            const response = await roadmapService.generate(formData);
            const newRoadmap = response.data.data;
            setRoadmaps([newRoadmap, ...roadmaps]);
            setSelectedRoadmap(newRoadmap);
            setShowForm(false);
            setFormData({
                currentRole: '',
                targetRole: '',
                currentSkills: '',
                currentExperience: '',
                targetCompany: '',
            });
        } catch (err) {
            console.error('Error generating roadmap:', err);
            setError(err.response?.data?.message || 'Failed to generate roadmap');
        } finally {
            setGenerating(false);
        }
    };

    const handleUpdateProgress = async (completedItems) => {
        if (!selectedRoadmap) return;

        const previousRoadmap = selectedRoadmap;
        const totalItems = getTotalRoadmapItems(selectedRoadmap.roadmapData);
        const progressPercentage = totalItems
            ? Math.round((completedItems.length / totalItems) * 100)
            : 0;
        const optimisticRoadmap = {
            ...selectedRoadmap,
            progress: {
                ...selectedRoadmap.progress,
                completedItems,
                progressPercentage,
            },
        };

        setSelectedRoadmap(optimisticRoadmap);
        setRoadmaps((currentRoadmaps) =>
            currentRoadmaps.map((roadmap) =>
                roadmap._id === optimisticRoadmap._id ? optimisticRoadmap : roadmap
            )
        );

        try {
            setLoading(true);
            const response = await roadmapService.updateProgress(
                selectedRoadmap._id,
                completedItems
            );
            const updatedRoadmap = response.data.data.roadmap;
            setSelectedRoadmap(updatedRoadmap);
            setRoadmaps((currentRoadmaps) =>
                currentRoadmaps.map((roadmap) =>
                    roadmap._id === updatedRoadmap._id
                        ? updatedRoadmap
                        : roadmap
                )
            );
            setError('');
        } catch (err) {
            console.error('Error updating progress:', err);
            setSelectedRoadmap(previousRoadmap);
            setRoadmaps((currentRoadmaps) =>
                currentRoadmaps.map((roadmap) =>
                    roadmap._id === previousRoadmap._id ? previousRoadmap : roadmap
                )
            );
            setError('Failed to update progress');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this roadmap?')) return;

        try {
            setLoading(true);
            await roadmapService.delete(id);
            const updatedRoadmaps = roadmaps.filter(r => r._id !== id);
            setRoadmaps(updatedRoadmaps);
            if (selectedRoadmap?._id === id) {
                setSelectedRoadmap(updatedRoadmaps[0] || null);
            }
            setError('');
        } catch (err) {
            console.error('Error deleting roadmap:', err);
            setError('Failed to delete roadmap');
        } finally {
            setLoading(false);
        }
    };

    if (loading && roadmaps.length === 0) {
        return <LoadingSpinner fullScreen />;
    }

    return (
        <div className="roadmap-page mx-auto w-full max-w-360 px-4 py-6 sm:px-6 sm:py-9 lg:px-8">
            <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                <div className="max-w-2xl">
                    <p className="mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-teal-700">
                        Your next chapter
                    </p>
                    <h1 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">Career roadmap</h1>
                    <p className="mt-2 text-sm leading-6 text-slate-600 sm:text-base">
                        Turn your career goal into a clear, achievable plan.
                    </p>
                </div>
                <button
                    onClick={() => setShowForm(true)}
                    className="btn btn-primary inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl px-4 sm:self-auto"
                >
                    <LuPlus aria-hidden="true" />
                    <span>New roadmap</span>
                </button>
            </header>

            <ErrorMessage message={error} onDismiss={() => setError('')} />

            <div className="grid min-w-0 grid-cols-1 items-start gap-5 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-7">
                <aside className="min-w-0">
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_8px_28px_rgba(15,23,42,0.04)] sm:p-5 lg:sticky lg:top-6">
                        <div className="mb-4 flex items-center justify-between gap-3">
                            <div>
                                <h2 className="text-sm font-semibold text-slate-900">Your roadmaps</h2>
                                <p className="mt-1 text-xs text-slate-500">
                                    {roadmaps.length} {roadmaps.length === 1 ? 'plan' : 'plans'}
                                </p>
                            </div>
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                                <LuMap aria-hidden="true" />
                            </span>
                        </div>
                        {roadmaps.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-5 text-center dark:border-slate-700 dark:bg-slate-950/50">
                                <p className="text-sm font-medium text-slate-700">Start with a goal</p>
                                <p className="mt-1 text-xs leading-5 text-slate-500">Build a personalized plan for the role you want.</p>
                                <button
                                    type="button"
                                    onClick={() => setShowForm(true)}
                                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-800"
                                >
                                    Create roadmap <LuArrowRight aria-hidden="true" />
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-2" role="list" aria-label="Saved roadmaps">
                                {roadmaps.map((roadmap) => (
                                    <div key={roadmap._id} role="listitem" className={`group flex items-start gap-1 rounded-xl border p-2 transition-colors ${selectedRoadmap?._id === roadmap._id
                                        ? 'border-teal-200 bg-teal-50/70 dark:border-teal-500/30 dark:bg-teal-500/10'
                                        : 'border-transparent hover:border-slate-200 hover:bg-slate-50 dark:hover:border-slate-700 dark:hover:bg-slate-800/70'
                                        }`}>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedRoadmap(roadmap)}
                                            aria-pressed={selectedRoadmap?._id === roadmap._id}
                                            className="min-w-0 flex-1 rounded-lg p-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
                                        >
                                            <span className="block truncate text-sm font-semibold text-slate-900">
                                                {roadmap.targetRole}
                                            </span>
                                            <span className="mt-1 flex items-center justify-between gap-2">
                                                <span className="truncate text-xs text-slate-500">
                                                    {roadmap.currentRole || 'Starting role'}
                                                </span>
                                                <span className="shrink-0 text-xs font-semibold tabular-nums text-teal-700">
                                                    {roadmap.progress.progressPercentage || 0}%
                                                </span>
                                            </span>
                                            <span className="mt-3 block">
                                                <ProgressBarChart percentage={roadmap.progress.progressPercentage} />
                                            </span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDelete(roadmap._id)}
                                            aria-label={`Delete ${roadmap.targetRole} roadmap`}
                                            className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
                                        >
                                            <LuTrash2 aria-hidden="true" className="h-4 w-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </aside>

                <main className="min-w-0">
                    {selectedRoadmap ? (
                        <RoadmapDetail
                            key={selectedRoadmap._id}
                            roadmap={selectedRoadmap}
                            onUpdateProgress={handleUpdateProgress}
                        />
                    ) : (
                        <div className="flex min-h-90 flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white px-6 py-12 text-center shadow-[0_8px_28px_rgba(15,23,42,0.04)] sm:px-12">
                            <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                                <LuTarget className="h-7 w-7" aria-hidden="true" />
                            </span>
                            <h2 className="text-lg font-semibold text-slate-900">Choose your next destination</h2>
                            <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                                Create a roadmap to see the skills, milestones, and practical steps that can take you there.
                            </p>
                            <button
                                type="button"
                                onClick={() => setShowForm(true)}
                                className="btn btn-primary mt-6 inline-flex items-center gap-2 rounded-xl"
                            >
                                <LuPlus aria-hidden="true" /> Create your first roadmap
                            </button>
                        </div>
                    )}
                </main>
            </div>

            {/* Create Roadmap Modal */}
            {showForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4 backdrop-blur-sm">
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="create-roadmap-title"
                        className="my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_24px_80px_rgba(15,23,42,0.22)] animate-slide-up sm:p-8"
                    >
                        <div className="mb-7 flex items-start justify-between gap-4">
                            <div>
                                <span className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                                    <LuTarget aria-hidden="true" />
                                </span>
                                <h2 id="create-roadmap-title" className="text-xl font-semibold tracking-tight text-slate-950 sm:text-2xl">Create a career roadmap</h2>
                                <p className="mt-1 text-sm text-slate-500">Share where you are and where you want to go.</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowForm(false)}
                                aria-label="Close create roadmap form"
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
                            >
                                <LuX aria-hidden="true" />
                            </button>
                        </div>

                        <form onSubmit={handleGenerate} className="grid gap-5 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <label htmlFor="current-role" className="block text-sm font-medium text-slate-700">
                                    Current Role
                                </label>
                                <input
                                    id="current-role"
                                    type="text"
                                    value={formData.currentRole}
                                    onChange={(e) => setFormData({ ...formData, currentRole: e.target.value })}
                                    className="input input-bordered w-full"
                                    placeholder="e.g., Junior Developer"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label htmlFor="target-role" className="block text-sm font-medium text-slate-700">
                                    Target Role *
                                </label>
                                <input
                                    id="target-role"
                                    type="text"
                                    value={formData.targetRole}
                                    onChange={(e) => setFormData({ ...formData, targetRole: e.target.value })}
                                    className="input input-bordered w-full"
                                    placeholder="e.g., Senior Full Stack Developer"
                                    required
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label htmlFor="current-skills" className="block text-sm font-medium text-slate-700">
                                    Current Skills (comma separated)
                                </label>
                                <input
                                    id="current-skills"
                                    type="text"
                                    value={formData.currentSkills}
                                    onChange={(e) => setFormData({ ...formData, currentSkills: e.target.value })}
                                    className="input input-bordered w-full"
                                    placeholder="e.g., JavaScript, React, Node.js"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label htmlFor="current-experience" className="block text-sm font-medium text-slate-700">
                                    Years of Experience
                                </label>
                                <input
                                    id="current-experience"
                                    type="number"
                                    value={formData.currentExperience}
                                    onChange={(e) => setFormData({ ...formData, currentExperience: e.target.value })}
                                    className="input input-bordered w-full"
                                    placeholder="3"
                                    min="0"
                                    max="50"
                                />
                            </div>

                            <div className="space-y-1.5 sm:col-span-2">
                                <label htmlFor="target-company" className="block text-sm font-medium text-slate-700">
                                    Target Company (Optional)
                                </label>
                                <input
                                    id="target-company"
                                    type="text"
                                    value={formData.targetCompany}
                                    onChange={(e) => setFormData({ ...formData, targetCompany: e.target.value })}
                                    className="input input-bordered w-full"
                                    placeholder="e.g., Google, Microsoft"
                                />
                            </div>

                            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:col-span-2 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => setShowForm(false)}
                                    className="btn btn-outline btn-neutral rounded-xl"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={generating}
                                    className="btn btn-primary inline-flex items-center justify-center rounded-xl"
                                >
                                    {generating ? (
                                        <>
                                            <LoadingSpinner size="sm" />
                                            <span className="ml-2">Generating...</span>
                                        </>
                                    ) : (
                                        'Generate Roadmap'
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

// Roadmap Detail Component
const RoadmapDetail = ({ roadmap, onUpdateProgress }) => {
    const [completedItems, setCompletedItems] = useState(
        roadmap.progress?.completedItems || []
    );
    const [saving, setSaving] = useState(false);
    const data = roadmap.roadmapData;
    const totalItems = getTotalRoadmapItems(data);
    const progress = Math.min(Math.max(Number(roadmap.progress?.progressPercentage) || 0, 0), 100);
    const milestoneEntries = Object.entries(data.milestones || {});

    const toggleItem = (item) => {
        const index = completedItems.indexOf(item);
        if (index > -1) {
            setCompletedItems(completedItems.filter(i => i !== item));
        } else {
            setCompletedItems([...completedItems, item]);
        }
    };

    const saveProgress = async () => {
        setSaving(true);
        try {
            await onUpdateProgress(completedItems);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-5 sm:space-y-6">
            <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-linear-to-br from-white via-white to-teal-50/70 p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)] sm:p-7 dark:border-slate-700 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800">
                <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                    <div className="min-w-0">
                        <p className="mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-teal-700">
                            <LuBriefcaseBusiness aria-hidden="true" /> Career path
                        </p>
                        <h2 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">{data.title}</h2>
                        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{data.summary}</p>
                        <div className="mt-5 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600">
                            <span className="rounded-full border border-slate-200 bg-white/80 px-3 py-1.5 dark:border-slate-700 dark:bg-slate-800">
                                {roadmap.currentRole || 'Your starting point'}
                            </span>
                            <LuArrowRight className="text-slate-400" aria-hidden="true" />
                            <span className="rounded-full border border-teal-100 bg-teal-50 px-3 py-1.5 text-teal-800 dark:border-teal-500/30 dark:bg-teal-500/10 dark:text-teal-300">
                                {roadmap.targetRole}
                            </span>
                            {roadmap.targetCompany && (
                                <span className="rounded-full border border-slate-200 bg-white/80 px-3 py-1.5 dark:border-slate-700 dark:bg-slate-800">
                                    {roadmap.targetCompany}
                                </span>
                            )}
                        </div>
                    </div>
                    <div className="flex items-center gap-4 rounded-xl border border-slate-200/80 bg-white/80 p-4 sm:flex-col sm:gap-1 sm:border-0 sm:bg-transparent sm:p-0 dark:border-slate-700 dark:bg-slate-800 sm:dark:bg-transparent">
                        <ProgressDonutChart percentage={progress} />
                        <div className="sm:text-center">
                            <p className="text-sm font-semibold text-slate-900">Overall progress</p>
                            <p className="mt-1 text-xs text-slate-500">
                                {completedItems.length} of {totalItems} action{totalItems === 1 ? '' : 's'} complete
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Skill Gap Analysis */}
            {data.skillGap && (
                <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)] sm:p-6">
                    <div className="mb-5">
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-700">Know your focus</p>
                        <h3 className="mt-1 text-lg font-semibold text-slate-950">Skill gap analysis</h3>
                    </div>
                    <div className="grid gap-3 md:grid-cols-2">
                        <SkillGroup
                            title="Skills you have"
                            skills={data.skillGap.existingSkills}
                            tone="emerald"
                            icon={LuCircleCheck}
                        />
                        <SkillGroup
                            title="Skills to build"
                            skills={data.skillGap.skillGap}
                            tone="teal"
                            icon={LuTarget}
                        />
                    </div>
                    {data.skillGap.prioritySkills?.length > 0 && (
                        <div className="mt-4 rounded-xl border border-amber-100 bg-amber-50/70 p-4 dark:border-amber-500/20 dark:bg-amber-500/5">
                            <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-amber-900">
                                <LuSparkles aria-hidden="true" /> Priority skills
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {data.skillGap.prioritySkills?.map((skill, i) => (
                                    <span key={i} className="rounded-full border border-amber-200/80 bg-white px-3 py-1.5 text-xs font-medium text-amber-900 dark:border-amber-500/20 dark:bg-slate-900 dark:text-amber-200">
                                        {skill}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </section>
            )}

            {/* Roadmap Timeline */}
            {data.roadmap && (
                <section className="space-y-4">
                    <div className="flex flex-wrap items-end justify-between gap-3 px-1">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-700">One step at a time</p>
                            <h3 className="mt-1 text-xl font-semibold tracking-tight text-slate-950">Your journey</h3>
                        </div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
                            <LuClock3 aria-hidden="true" /> {Object.keys(data.roadmap).length} stages
                        </span>
                    </div>
                    <div className="relative space-y-3 before:absolute before:bottom-8 before:left-4.75 before:top-8 before:w-px before:bg-teal-100 sm:before:left-5.75 dark:before:bg-teal-500/30">
                        {Object.keys(data.roadmap).map((month, index) => {
                            const monthData = data.roadmap[month];
                            const monthName = month.replace(/([A-Z])/g, ' $1').trim();
                            const actions = monthData.actions || [];
                            const stageCompleted = actions.filter((action) => completedItems.includes(action)).length;
                            return (
                                <article key={month} className="relative rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_8px_28px_rgba(15,23,42,0.035)] sm:p-6 dark:border-slate-700 dark:bg-slate-900">
                                    <div className="flex items-start gap-3 sm:gap-4">
                                        <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-4 border-white bg-teal-600 text-sm font-semibold text-white shadow-sm sm:h-12 sm:w-12 dark:border-slate-900">
                                            {index + 1}
                                        </div>
                                        <div className="min-w-0 flex-1 pt-1">
                                            <div className="flex flex-wrap items-start justify-between gap-2">
                                                <div>
                                                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-teal-700">Stage {index + 1}</p>
                                                    <h4 className="mt-1 text-base font-semibold text-slate-950 sm:text-lg">
                                                        {monthData.title || monthName}
                                                    </h4>
                                                </div>
                                                {actions.length > 0 && (
                                                    <span className="rounded-full bg-slate-50 px-2.5 py-1 text-xs font-medium tabular-nums text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
                                                        {stageCompleted}/{actions.length} complete
                                                    </span>
                                                )}
                                            </div>

                                            {monthData.skills && (
                                                <div className="mt-4">
                                                    <p className="text-xs font-semibold text-slate-500">Focus areas</p>
                                                    <div className="mt-2 flex flex-wrap gap-2">
                                                        {monthData.skills.map((skill, i) => (
                                                            <span key={i} className="rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
                                                                {skill}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {monthData.actions && (
                                                <div className="mt-5">
                                                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Action items</p>
                                                    <ul className="space-y-2">
                                                        {monthData.actions.map((action, i) => (
                                                            <li key={`${month}-${i}`}>
                                                                <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors ${completedItems.includes(action)
                                                                    ? 'border-emerald-100 bg-emerald-50/60 dark:border-emerald-500/20 dark:bg-emerald-500/10'
                                                                    : 'border-slate-100 bg-slate-50/70 hover:border-teal-100 hover:bg-teal-50/40 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-teal-500/30 dark:hover:bg-teal-500/5'
                                                                    }`}>
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={completedItems.includes(action)}
                                                                        onChange={() => toggleItem(action)}
                                                                        className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                                                                    />
                                                                    <span className={`text-sm leading-5 ${completedItems.includes(action) ? 'text-slate-500 line-through' : 'text-slate-700'}`}>
                                                                        {action}
                                                                    </span>
                                                                </label>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            )}

                                            {monthData.resources && (
                                                <div className="mt-4 rounded-xl bg-teal-50/60 p-3 dark:bg-teal-500/5">
                                                    <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-teal-900 dark:text-teal-300"><LuBookOpen aria-hidden="true" /> Resources</p>
                                                    <ul className="space-y-1.5">
                                                        {monthData.resources.map((resource, i) => (
                                                            <li key={i} className="text-sm leading-5 text-teal-800 dark:text-teal-200">
                                                                {resource}
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            )}

                                            {monthData.projects && (
                                                <div className="mt-4">
                                                    <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-600"><LuBriefcaseBusiness aria-hidden="true" /> Practice projects</p>
                                                    <ul className="space-y-1.5">
                                                        {monthData.projects.map((project, i) => (
                                                            <li key={i} className="flex items-start gap-2 text-sm leading-5 text-slate-700">
                                                                <LuArrowRight className="mt-0.5 shrink-0 text-teal-600" aria-hidden="true" />
                                                                {project}
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                </section>
            )}

            {/* Certifications */}
            {data.certifications && (
                <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)] sm:p-6">
                    <SectionHeading icon={LuAward} title="Certifications" detail="Credentials worth considering" />
                    <div className="mt-5 grid gap-4 md:grid-cols-2">
                        <div>
                            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-emerald-700">Recommended</p>
                            <ul className="space-y-2">
                                {data.certifications.recommended?.map((cert, i) => (
                                    <li key={i} className="flex items-start gap-2 text-sm leading-5 text-slate-700">
                                        <LuCheck className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" />
                                        {cert}
                                    </li>
                                ))}
                            </ul>
                        </div>
                        {data.certifications.optional && (
                            <div>
                                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Optional</p>
                                <ul className="space-y-2">
                                    {data.certifications.optional.map((cert, i) => (
                                        <li key={i} className="flex items-start gap-2 text-sm leading-5 text-slate-600">
                                            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-400" />
                                            {cert}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                </section>
            )}

            {/* Learning Resources */}
            {data.learningResources && (
                <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)] sm:p-6">
                    <SectionHeading icon={LuBookOpen} title="Learning resources" detail="Ideas to keep building your skills" />
                    <div className="mt-5 grid gap-4 md:grid-cols-2">
                        {data.learningResources.courses && data.learningResources.courses.length > 0 && (
                            <div className="rounded-xl bg-teal-50/60 p-4 dark:bg-teal-500/5">
                                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-teal-800 dark:text-teal-300">Courses</p>
                                <ul className="space-y-2">
                                    {data.learningResources.courses.map((course, i) => (
                                        <li key={i} className="text-sm leading-5 text-slate-700">
                                            {course}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                        {data.learningResources.books && data.learningResources.books.length > 0 && (
                            <div className="rounded-xl bg-emerald-50/60 p-4 dark:bg-emerald-500/5">
                                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">Books</p>
                                <ul className="space-y-2">
                                    {data.learningResources.books.map((book, i) => (
                                        <li key={i} className="text-sm leading-5">
                                            <span className="break-all font-medium text-emerald-800 dark:text-emerald-300">
                                                {book}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                </section>
            )}

            {/* Interview Preparation */}
            {data.interviewPrep && (
                <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)] sm:p-6">
                    <SectionHeading icon={LuBriefcaseBusiness} title="Interview preparation" detail="Get ready to tell your story" />
                    <div className="mt-5 grid gap-5 md:grid-cols-2">
                        <div>
                            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-teal-700">Topics to master</p>
                            <div className="flex flex-wrap gap-2">
                                {data.interviewPrep.topics?.map((topic, i) => (
                                    <span key={i} className="rounded-full border border-teal-100 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-800 dark:border-teal-500/30 dark:bg-teal-500/10 dark:text-teal-300">
                                        {topic}
                                    </span>
                                ))}
                            </div>
                        </div>
                        {data.interviewPrep.commonQuestions && (
                            <div>
                                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Common questions</p>
                                <ul className="space-y-2">
                                    {data.interviewPrep.commonQuestions.map((q, i) => (
                                        <li key={i} className="flex items-start gap-2 text-sm leading-5 text-slate-700">
                                            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-emerald-500" />
                                            {q}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                </section>
            )}

            {/* Milestones */}
            {milestoneEntries.length > 0 && (
                <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)] sm:p-6">
                    <SectionHeading icon={LuTarget} title="Milestones" detail="Meaningful checkpoints along the way" />
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                        {milestoneEntries.map(([key, milestone], index) => {
                            const label = key.replace(/([A-Z])/g, ' $1').trim();
                            return (
                                <div key={key} className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/70">
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-xs font-semibold text-teal-700 dark:bg-teal-500/10 dark:text-teal-300">
                                        {String(index + 1).padStart(2, '0')}
                                    </span>
                                    <div>
                                        <p className="text-sm font-semibold text-slate-900">{milestone.title || label}</p>
                                        <p className="mt-1 text-sm leading-5 text-slate-600">{milestone.description}</p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>
            )}

            {/* Motivation Tips */}
            {
                data.motivationTips && (
                    <section className="rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50 to-white p-5 sm:p-6 dark:border-slate-700 dark:from-slate-900 dark:to-slate-800">
                        <SectionHeading icon={LuLightbulb} title="A little perspective" detail="Keep the momentum going" />
                        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                            {data.motivationTips.map((tip, i) => (
                                <li key={i} className="flex items-start gap-2 rounded-xl bg-white/80 p-3 text-sm leading-5 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                    <LuSparkles className="mt-0.5 shrink-0 text-teal-600" aria-hidden="true" />
                                    {tip}
                                </li>
                            ))}
                        </ul>
                    </section>
                )
            }

            <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_8px_28px_rgba(15,23,42,0.04)] sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                        <LuCircleCheck aria-hidden="true" />
                    </span>
                    <div>
                        <p className="text-sm font-semibold text-slate-900">Progress is yours to shape</p>
                        <p className="mt-1 text-xs leading-5 text-slate-500">
                            {completedItems.length} of {totalItems} action{totalItems === 1 ? '' : 's'} marked complete
                        </p>
                    </div>
                </div>
                <button
                    onClick={saveProgress}
                    disabled={saving}
                    className="btn btn-primary inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5"
                >
                    {saving ? (
                        <>
                            <LoadingSpinner size="sm" />
                            <span>Saving...</span>
                        </>
                    ) : (
                        <><LuCheck aria-hidden="true" /><span>Save progress</span></>
                    )}
                </button>
            </div>
        </div>
    );
};

const SectionHeading = ({ icon: Icon, title, detail }) => (
    <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <Icon aria-hidden="true" />
        </span>
        <div>
            <h3 className="text-base font-semibold text-slate-950">{title}</h3>
            <p className="mt-1 text-sm text-slate-500">{detail}</p>
        </div>
    </div>
);

const SkillGroup = ({ title, skills = [], tone, icon: Icon }) => {
    const tones = {
        emerald: {
            wrapper: 'border-emerald-100 bg-emerald-50/50 dark:border-emerald-500/20 dark:bg-emerald-500/5',
            icon: 'bg-white text-emerald-700 dark:bg-slate-800 dark:text-emerald-300',
            pill: 'border-emerald-100 bg-white text-emerald-800 dark:border-emerald-500/20 dark:bg-slate-900 dark:text-emerald-300',
        },
        teal: {
            wrapper: 'border-teal-100 bg-teal-50/50 dark:border-teal-500/20 dark:bg-teal-500/5',
            icon: 'bg-white text-teal-700 dark:bg-slate-800 dark:text-teal-300',
            pill: 'border-teal-100 bg-white text-teal-800 dark:border-teal-500/20 dark:bg-slate-900 dark:text-teal-300',
        },
    };
    const style = tones[tone];

    return (
        <div className={`rounded-xl border p-4 ${style.wrapper}`}>
            <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800">
                <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${style.icon}`}>
                    <Icon aria-hidden="true" />
                </span>
                {title}
            </p>
            {skills.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                    {skills.map((skill, index) => (
                        <span key={`${skill}-${index}`} className={`rounded-full border px-3 py-1.5 text-xs font-medium ${style.pill}`}>
                            {skill}
                        </span>
                    ))}
                </div>
            ) : (
                <p className="text-sm text-slate-500">No skills listed yet.</p>
            )}
        </div>
    );
};

export default Roadmap;