import { useEffect, useState } from 'react';
import { LuLifeBuoy, LuMessageSquareText, LuSend, LuSparkles } from 'react-icons/lu';
import { supportService } from '../services/supportService';

const formatDate = (value) => new Date(value).toLocaleString();

const Support = () => {
    const [tickets, setTickets] = useState([]);
    const [selectedId, setSelectedId] = useState('');
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');
    const [reply, setReply] = useState('');
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;
        supportService.getTickets()
            .then((response) => {
                if (!cancelled) {
                    const records = response.data.data;
                    setTickets(records);
                    setSelectedId(records[0]?._id || '');
                }
            })
            .catch((requestError) => {
                if (!cancelled) setError(requestError.response?.data?.message || 'Unable to load your support tickets.');
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => { cancelled = true; };
    }, []);

    const selectedTicket = tickets.find((ticket) => ticket._id === selectedId);

    const handleCreate = async (event) => {
        event.preventDefault();
        setSubmitting(true);
        setError('');
        try {
            const response = await supportService.createTicket({ subject, message });
            const ticket = response.data.data;
            setTickets((current) => [ticket, ...current]);
            setSelectedId(ticket._id);
            setSubject('');
            setMessage('');
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Unable to submit your support request.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleReply = async (event) => {
        event.preventDefault();
        if (!selectedTicket) return;
        setSubmitting(true);
        setError('');
        try {
            const response = await supportService.replyToTicket(selectedTicket._id, reply);
            const updatedTicket = response.data.data;
            setTickets((current) => current.map((ticket) =>
                ticket._id === updatedTicket._id ? updatedTicket : ticket
            ));
            setReply('');
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Unable to send your reply.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
            <header>
                <p className="mb-2 flex items-center gap-2 text-sm font-medium text-teal-700">
                    <LuLifeBuoy aria-hidden="true" /> PrepPilot support
                </p>
                <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">How can we help?</h1>
                <p className="mt-2 text-sm text-slate-500">Submit a request and follow replies from the support team here.</p>
            </header>

            {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

            <div className="grid gap-5 lg:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.2fr)]">
                <section className="space-y-5">
                    <form onSubmit={handleCreate} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div>
                            <h2 className="font-semibold text-slate-900">New support request</h2>
                            <p className="mt-1 text-xs leading-5 text-slate-500">Premium requests are marked for priority handling.</p>
                        </div>
                        <label className="block text-sm font-medium text-slate-700">
                            Subject
                            <input
                                value={subject}
                                onChange={(event) => setSubject(event.target.value)}
                                maxLength={120}
                                required
                                className="input input-bordered w-full mt-1"
                                placeholder="What do you need help with?"
                            />
                        </label>
                        <label className="block text-sm font-medium text-slate-700">
                            Message
                            <textarea
                                value={message}
                                onChange={(event) => setMessage(event.target.value)}
                                maxLength={5000}
                                required
                                rows={5}
                                className="input input-bordered w-full mt-1 resize-y"
                                placeholder="Describe the issue or question..."
                            />
                        </label>
                        <button disabled={submitting} className="btn btn-primary inline-flex items-center gap-2 disabled:opacity-60">
                            <LuSend aria-hidden="true" /> Submit request
                        </button>
                    </form>

                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <h2 className="font-semibold text-slate-900">Your requests</h2>
                        <div className="mt-4 space-y-2">
                            {loading ? <p className="text-sm text-slate-500">Loading requests...</p> : tickets.length ? tickets.map((ticket) => (
                                <button
                                    key={ticket._id}
                                    type="button"
                                    onClick={() => setSelectedId(ticket._id)}
                                    className={`w-full rounded-xl border p-3 text-left transition ${selectedId === ticket._id ? 'border-teal-300 bg-teal-50' : 'border-slate-100 hover:border-slate-300'}`}
                                >
                                    <span className="flex items-center justify-between gap-2">
                                        <span className="truncate text-sm font-medium text-slate-800">{ticket.subject}</span>
                                        {ticket.priority === 'priority' && <LuSparkles className="shrink-0 text-amber-500" aria-label="Priority support" />}
                                    </span>
                                    <span className="mt-1 block text-xs capitalize text-slate-500">{ticket.status.replace('_', ' ')}</span>
                                </button>
                            )) : <p className="text-sm text-slate-500">You haven’t submitted a support request yet.</p>}
                        </div>
                    </section>
                </section>

                <section className="min-h-80 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    {selectedTicket ? (
                        <>
                            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                                <div>
                                    <h2 className="text-lg font-semibold text-slate-900">{selectedTicket.subject}</h2>
                                    <p className="mt-1 text-xs capitalize text-slate-500">Status: {selectedTicket.status.replace('_', ' ')}</p>
                                </div>
                                {selectedTicket.priority === 'priority' && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                                        <LuSparkles aria-hidden="true" /> Priority support
                                    </span>
                                )}
                            </div>
                            <div className="max-h-112 space-y-3 overflow-y-auto py-4">
                                {selectedTicket.messages.map((item) => (
                                    <article key={item._id} className={`rounded-xl p-4 ${item.senderType === 'admin' ? 'bg-teal-50' : 'bg-slate-50'}`}>
                                        <div className="flex justify-between gap-3 text-xs">
                                            <strong className="text-slate-800">{item.senderType === 'admin' ? 'PrepPilot support' : 'You'}</strong>
                                            <time className="text-slate-500">{formatDate(item.createdAt)}</time>
                                        </div>
                                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{item.message}</p>
                                    </article>
                                ))}
                            </div>
                            {selectedTicket.status !== 'closed' ? (
                                <form onSubmit={handleReply} className="border-t border-slate-100 pt-4">
                                    <label className="block text-sm font-medium text-slate-700">
                                        Reply
                                        <textarea
                                            value={reply}
                                            onChange={(event) => setReply(event.target.value)}
                                            maxLength={5000}
                                            required
                                            rows={3}
                                            className="input input-bordered w-full mt-1 resize-y"
                                            placeholder="Add more details or respond to the team..."
                                        />
                                    </label>
                                    <button disabled={submitting} className="btn btn-primary mt-3 inline-flex items-center gap-2 disabled:opacity-60">
                                        <LuSend aria-hidden="true" /> Send reply
                                    </button>
                                </form>
                            ) : <p className="border-t border-slate-100 pt-4 text-sm text-slate-500">This request is closed.</p>}
                        </>
                    ) : (
                        <div className="flex h-full min-h-64 flex-col items-center justify-center text-center">
                            <LuMessageSquareText className="h-8 w-8 text-slate-300" aria-hidden="true" />
                            <p className="mt-3 text-sm text-slate-500">Choose a request to view its conversation.</p>
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
};

export default Support;
