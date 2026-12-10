import { useEffect, useState } from 'react';
import { LuLifeBuoy, LuSend, LuSparkles } from 'react-icons/lu';
import adminAxios from '../../services/adminAxios';

const statuses = ['open', 'in_progress', 'answered', 'closed'];
const formatDate = (value) => new Date(value).toLocaleString();

const AdminSupport = () => {
    const [tickets, setTickets] = useState([]);
    const [selectedId, setSelectedId] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [reply, setReply] = useState('');
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        adminAxios.get('/admin/support-tickets', {
            params: { page: 1, limit: 100, status: statusFilter || undefined },
        }).then((response) => {
            if (!cancelled) {
                const records = response.data.data;
                setTickets(records);
                setSelectedId((current) => records.some((item) => item._id === current)
                    ? current
                    : records[0]?._id || '');
            }
        }).catch((requestError) => {
            if (!cancelled) setError(requestError.response?.data?.message || 'Unable to load support requests.');
        }).finally(() => {
            if (!cancelled) setLoading(false);
        });
        return () => { cancelled = true; };
    }, [statusFilter]);

    const selectedTicket = tickets.find((ticket) => ticket._id === selectedId);

    const replaceTicket = (updatedTicket) => {
        setTickets((current) => current.map((ticket) =>
            ticket._id === updatedTicket._id ? updatedTicket : ticket
        ));
    };

    const handleReply = async (event) => {
        event.preventDefault();
        if (!selectedTicket) return;
        setSubmitting(true);
        setError('');
        try {
            const response = await adminAxios.post(
                `/admin/support-tickets/${selectedTicket._id}/replies`,
                { message: reply }
            );
            replaceTicket(response.data.data);
            setReply('');
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Unable to send reply.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleStatusChange = async (event) => {
        if (!selectedTicket) return;
        setSubmitting(true);
        setError('');
        try {
            const response = await adminAxios.put(
                `/admin/support-tickets/${selectedTicket._id}/status`,
                { status: event.target.value }
            );
            replaceTicket(response.data.data);
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Unable to update ticket status.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <header className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <p className="mb-2 flex items-center gap-2 text-sm font-medium text-blue-700">
                        <LuLifeBuoy aria-hidden="true" /> Customer care
                    </p>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Support inbox</h1>
                    <p className="mt-2 text-sm text-slate-500">Review customer requests, prioritize Premium tickets, and reply.</p>
                </div>
                <label className="text-sm font-medium text-slate-600">
                    Filter status
                    <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="input input-bordered w-full mt-1 min-w-40">
                        <option value="">All statuses</option>
                        {statuses.map((status) => <option key={status} value={status}>{status.replace('_', ' ')}</option>)}
                    </select>
                </label>
            </header>

            {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

            <div className="admin-support-grid grid gap-5">
                <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <h2 className="px-1 font-semibold text-slate-900">Requests ({tickets.length})</h2>
                    <div className="mt-3 space-y-2">
                        {loading ? <p className="p-2 text-sm text-slate-500">Loading requests...</p> : tickets.length ? tickets.map((ticket) => (
                            <button
                                key={ticket._id}
                                type="button"
                                onClick={() => setSelectedId(ticket._id)}
                                className={`w-full rounded-xl border p-3 text-left ${selectedId === ticket._id ? 'border-blue-300 bg-blue-50' : 'border-slate-100 hover:border-slate-300'}`}
                            >
                                <span className="flex items-center justify-between gap-2">
                                    <span className="truncate text-sm font-semibold text-slate-800">{ticket.subject}</span>
                                    {ticket.priority === 'priority' && <LuSparkles className="shrink-0 text-amber-500" aria-label="Premium priority" />}
                                </span>
                                <span className="mt-1 block truncate text-xs text-slate-500">{ticket.user?.name} · {ticket.user?.email}</span>
                                <span className="mt-1 block text-xs capitalize text-slate-500">{ticket.status.replace('_', ' ')}</span>
                            </button>
                        )) : <p className="p-2 text-sm text-slate-500">No support requests found.</p>}
                    </div>
                </section>

                <section className="min-h-80 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    {selectedTicket ? (
                        <>
                            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                                <div>
                                    <h2 className="text-lg font-semibold text-slate-900">{selectedTicket.subject}</h2>
                                    <p className="mt-1 text-sm text-slate-500">{selectedTicket.user?.name} · {selectedTicket.user?.email}</p>
                                    {selectedTicket.priority === 'priority' && (
                                        <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                                            <LuSparkles aria-hidden="true" /> Premium priority
                                        </span>
                                    )}
                                </div>
                                <label className="text-xs font-medium text-slate-500">
                                    Status
                                    <select value={selectedTicket.status} disabled={submitting} onChange={handleStatusChange} className="select select-bordered w-full mt-1">
                                        {statuses.map((status) => <option key={status} value={status}>{status.replace('_', ' ')}</option>)}
                                    </select>
                                </label>
                            </div>
                            <div className="max-h-[28rem] space-y-3 overflow-y-auto py-4">
                                {selectedTicket.messages.map((item) => (
                                    <article key={item._id} className={`rounded-xl p-4 ${item.senderType === 'admin' ? 'bg-blue-50' : 'bg-slate-50'}`}>
                                        <div className="flex justify-between gap-3 text-xs">
                                            <strong className="text-slate-800">{item.senderName}</strong>
                                            <time className="text-slate-500">{formatDate(item.createdAt)}</time>
                                        </div>
                                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{item.message}</p>
                                    </article>
                                ))}
                            </div>
                            {selectedTicket.status !== 'closed' && (
                                <form onSubmit={handleReply} className="border-t border-slate-100 pt-4">
                                    <label className="block text-sm font-medium text-slate-700">
                                        Reply to customer
                                        <textarea value={reply} onChange={(event) => setReply(event.target.value)} maxLength={5000} required rows={3} className="input input-bordered w-full mt-1 resize-y" />
                                    </label>
                                    <button disabled={submitting} className="btn btn-primary mt-3 inline-flex items-center gap-2 disabled:opacity-60">
                                        <LuSend aria-hidden="true" /> Send reply
                                    </button>
                                </form>
                            )}
                        </>
                    ) : <div className="flex min-h-64 items-center justify-center text-sm text-slate-500">Select a request to review.</div>}
                </section>
            </div>
        </div>
    );
};

export default AdminSupport;
