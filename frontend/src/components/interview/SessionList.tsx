import { LuMessageSquareText, LuTrash2 } from 'react-icons/lu';

interface InterviewSession {
    _id: string;
    title: string;
    jobRole: string;
    status: string;
    createdAt: string;
}

interface SessionListProps {
    sessions: InterviewSession[];
    selectedSession: InterviewSession | null;
    onSelectSession: (session: InterviewSession) => void;
    onDeleteSession: (id: string) => void;
}

const SessionList = ({
    sessions,
    selectedSession,
    onSelectSession,
    onDeleteSession,
}: SessionListProps) => {
    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-700 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">Practice library</p>
                    <h2 className="mt-1 text-sm font-semibold text-slate-950 dark:text-slate-100">Your sessions</h2>
                </div>
                <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">{sessions.length}</span>
            </div>

            {sessions.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center dark:border-slate-700">
                    <LuMessageSquareText className="mx-auto h-7 w-7 text-slate-400" aria-hidden="true" />
                    <p className="mt-3 text-sm font-medium text-slate-800 dark:text-slate-200">No sessions yet</p>
                    <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">Generate questions from a resume to start practicing.</p>
                </div>
            ) : (
                <div className="max-h-[min(60vh,620px)] space-y-2 overflow-y-auto pr-1">
                    {sessions.map((session) => (
                        <article
                            key={session._id}
                            className={`group rounded-xl border transition duration-200 ${selectedSession?._id === session._id
                                ? 'border-blue-200 bg-blue-50/70 shadow-sm dark:border-blue-500/30 dark:bg-blue-500/10'
                                : 'border-transparent hover:border-slate-200 hover:bg-slate-50 dark:hover:border-slate-700 dark:hover:bg-slate-800/70'
                                }`}
                        >
                            <div className="flex items-start gap-2 p-2.5">
                                <button
                                    type="button"
                                    onClick={() => onSelectSession(session)}
                                    aria-current={selectedSession?._id === session._id ? 'true' : undefined}
                                    className="min-w-0 flex-1 rounded-lg p-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                >
                                    <span className="block truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{session.title}</span>
                                    <span className="mt-1 block truncate text-xs text-slate-500 dark:text-slate-400">{session.jobRole}</span>
                                    <span className="mt-2 flex flex-wrap items-center gap-2">
                                        <span className={`badge ${session.status === 'completed' ? 'bg-green-100 text-green-800 dark:bg-green-500/10 dark:text-green-300' :
                                            session.status === 'in-progress' ? 'bg-blue-100 text-blue-800 dark:bg-blue-500/10 dark:text-blue-300' :
                                                'bg-gray-100 text-gray-800 dark:bg-slate-700 dark:text-slate-200'
                                            }`}>
                                            {session.status}
                                        </span>
                                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                            {new Date(session.createdAt).toLocaleDateString()}
                                        </span>
                                    </span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onDeleteSession(session._id)}
                                    aria-label={`Delete ${session.title}`}
                                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
                                >
                                    <LuTrash2 className="h-4 w-4" aria-hidden="true" />
                                </button>
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </section>
    );
};

export default SessionList;