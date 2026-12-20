import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import { createPortal } from 'react-dom';
import { LuBot, LuChevronDown, LuClock3, LuMessageCircle, LuMessageSquarePlus, LuPanelLeftOpen, LuPlus, LuSearch, LuSend, LuSparkles, LuTrash2, LuX } from 'react-icons/lu';
import { careerChatService } from '../../services/careerChatService';

const suggestedPrompts = [
    'What can you help me with?',
    'How can I make my resume stronger?',
    'Help me prepare for a job interview.',
    'How should I approach a career change?',
];

const getErrorMessage = (error, fallback) => (
    error.response?.data?.message || fallback
);

const formatConversationDate = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';

    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    const sameDay = (left, right) => (
        left.getFullYear() === right.getFullYear()
        && left.getMonth() === right.getMonth()
        && left.getDate() === right.getDate()
    );

    if (sameDay(date, today)) return 'Today';
    if (sameDay(date, yesterday)) return 'Yesterday';
    return new Intl.DateTimeFormat(undefined, {
        month: 'short',
        day: 'numeric',
        ...(date.getFullYear() !== today.getFullYear() ? { year: 'numeric' } : {}),
    }).format(date);
};

const PrepPilotChatWidget = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [conversations, setConversations] = useState([]);
    const [conversationId, setConversationId] = useState(null);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);
    const [isSending, setIsSending] = useState(false);
    const [error, setError] = useState('');
    const [isHistoryExpanded, setIsHistoryExpanded] = useState(false);
    const [historySearch, setHistorySearch] = useState('');
    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);
    const requestInFlightRef = useRef(false);

    const refreshConversations = useCallback(async () => {
        const response = await careerChatService.getConversations();
        setConversations(response.data.data || []);
    }, []);

    useEffect(() => {
        if (!isOpen) return undefined;

        let isMounted = true;
        const loadHistory = async () => {
            setIsLoadingHistory(true);
            setError('');
            try {
                const response = await careerChatService.getConversations();
                if (isMounted) {
                    const recentConversations = response.data.data || [];
                    setConversations(recentConversations);
                    setIsHistoryExpanded(false);
                }
            } catch (loadError) {
                if (isMounted) {
                    setError(getErrorMessage(loadError, 'Could not load your conversation history.'));
                }
            } finally {
                if (isMounted) setIsLoadingHistory(false);
            }
        };

        loadHistory();
        const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 150);
        return () => {
            isMounted = false;
            window.clearTimeout(focusTimer);
        };
    }, [isOpen]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, [messages, isSending]);

    const startNewConversation = () => {
        setError('');
        setConversationId(null);
        setMessages([]);
        setHistorySearch('');
        setIsHistoryExpanded(false);
        inputRef.current?.focus();
    };

    const openConversation = async (id) => {
        setError('');
        setIsLoadingHistory(true);
        try {
            const response = await careerChatService.getConversation(id);
            const conversation = response.data.data;
            setConversationId(conversation._id);
            setMessages(conversation.messages || []);
            setIsHistoryExpanded(false);
        } catch (loadError) {
            setError(getErrorMessage(loadError, 'Could not open this conversation.'));
        } finally {
            setIsLoadingHistory(false);
        }
    };

    const deleteConversation = async (id) => {
        const selectedConversation = conversations.find((item) => item._id === id);
        const title = selectedConversation?.title || 'this conversation';
        if (!window.confirm(`Delete "${title}" and its chat history?`)) return;

        setError('');
        try {
            await careerChatService.clearConversation(id);
            setConversations((current) => current.filter((item) => item._id !== id));
            if (conversationId === id) {
                setConversationId(null);
                setMessages([]);
            }
        } catch (deleteError) {
            setError(getErrorMessage(deleteError, 'Could not delete this conversation.'));
        }
    };

    const sendMessage = async (event?: FormEvent<HTMLFormElement>) => {
        event?.preventDefault();
        const content = input.trim();
        if (!content || requestInFlightRef.current) return;

        requestInFlightRef.current = true;
        setIsSending(true);
        setError('');
        setInput('');
        const localUserMessage = {
            _id: `local-${Date.now()}`,
            role: 'user',
            content,
            createdAt: new Date().toISOString(),
        };
        setMessages((current) => [...current, localUserMessage]);

        try {
            let activeConversationId = conversationId;
            if (!activeConversationId) {
                const created = await careerChatService.createConversation();
                const conversation = created.data.data;
                activeConversationId = conversation._id;
                setConversationId(activeConversationId);
            }

            const response = await careerChatService.sendMessage(activeConversationId, content);
            const { userMessage, assistantMessage, title } = response.data.data;
            setMessages((current) => [
                ...current.filter((item) => item._id !== localUserMessage._id),
                userMessage,
                assistantMessage,
            ]);
            setConversations((current) => {
                const existing = current.find((item) => item._id === activeConversationId);
                const updated = {
                    ...(existing || {}),
                    _id: activeConversationId,
                    title,
                    updatedAt: assistantMessage.createdAt,
                };
                return [updated, ...current.filter((item) => item._id !== activeConversationId)];
            });
        } catch (sendError) {
            setError(getErrorMessage(sendError, 'The assistant could not respond. Please try again.'));
            try {
                await refreshConversations();
            } catch (historyError) {
                console.error('Refresh career chat history failed:', historyError);
            }
        } finally {
            requestInFlightRef.current = false;
            setIsSending(false);
            inputRef.current?.focus();
        }
    };

    const handleInputKeyDown = (event) => {
        if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            sendMessage();
        }
    };

    const filteredConversations = conversations.filter((conversation) => (
        (conversation.title || 'New conversation')
            .toLowerCase()
            .includes(historySearch.trim().toLowerCase())
    ));

    return createPortal(
        <div className="font-(--font-family-ui) text-(--text-primary)">
            {isOpen && (
                <section
                    className="fixed bottom-23.5 right-6 z-1199 flex h-[min(680px,calc(100dvh-126px))] min-h-90 w-[calc(100vw-32px)] max-w-110 flex-col overflow-hidden rounded-[22px] border border-(--border-color) bg-(--bg-surface) shadow-[0_20px_60px_rgba(15,23,42,0.24)] max-[600px]:right-2.5 max-[600px]:bottom-20.5 max-[600px]:h-[min(680px,calc(100dvh-96px))] max-[600px]:w-[calc(100vw-20px)] max-[600px]:min-h-[min(360px,calc(100dvh-96px))] max-[600px]:rounded-[18px]"
                    aria-label="PrepPilot Assistant chat"
                    aria-live="polite"
                >
                    <header className="flex min-h-18.75 items-center justify-between gap-3 border-b border-(--border-color) bg-[radial-gradient(circle_at_85%_0,rgba(16, 185, 129,0.12),transparent_38%),var(--bg-surface)] px-4.25 py-3.5 max-[380px]:min-h-17 max-[380px]:px-3">
                        <div className="flex min-w-0 items-center gap-2.75">
                            <span className="grid size-10.75 shrink-0 place-items-center rounded-[14px] bg-linear-to-br from-[#14b8a6] to-[#10b981] text-white max-[380px]:size-9.75"><LuBot className="size-5.75" aria-hidden="true" /></span>
                            <span className="flex min-w-0 flex-col items-start gap-1">
                                <strong className="max-w-60 overflow-hidden text-ellipsis whitespace-nowrap text-[.94rem] font-bold text-(--text-primary) max-[380px]:max-w-43.75 max-[380px]:text-[.86rem]">PrepPilot Assistant</strong>
                                <small className="inline-flex items-center gap-1.5 text-[.69rem] text-(--text-muted)"><span className="size-1.75 rounded-full bg-green-500 shadow-[0_0_0_3px_rgba(34,197,94,0.12)]" /> Read-only career chat</small>
                            </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                className="grid size-8.75 place-items-center rounded-[10px] text-(--text-muted) hover:bg-(--bg-surface-2) hover:text-(--text-primary) disabled:cursor-not-allowed disabled:opacity-50"
                                onClick={startNewConversation}
                                disabled={isSending}
                                aria-label="New conversation"
                                title="New conversation"
                            >
                                <LuMessageSquarePlus className="size-4.5" aria-hidden="true" />
                            </button>
                            <button
                                type="button"
                                className="grid size-8.75 place-items-center rounded-[10px] text-(--text-muted) hover:bg-(--bg-surface-2) hover:text-(--text-primary)"
                                onClick={() => setIsOpen(false)}
                                aria-label="Close chat"
                                title="Close chat"
                            >
                                <LuX className="size-4.5" aria-hidden="true" />
                            </button>
                        </div>
                    </header>

                    <div className="mx-3.75 mb-1.75 mt-3 flex gap-1.25 rounded-xl border border-(--border-color) bg-(--bg-surface-2) p-1" aria-label="Assistant mode">
                        <button type="button" className="flex min-h-8.5 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-[9px] bg-(--bg-surface) px-2 py-1.5 text-[.72rem] font-semibold text-[#14b8a6] shadow-sm" aria-pressed="true">
                            <LuMessageCircle className="size-3.75" aria-hidden="true" /> Chat Mode
                        </button>
                        <button
                            type="button"
                            className="flex min-h-8.5 min-w-0 flex-1 cursor-not-allowed items-center justify-center gap-1.5 rounded-[9px] px-2 py-1.5 text-[.72rem] font-semibold text-(--text-muted) disabled:opacity-100 max-[380px]:gap-1 max-[380px]:px-1.25 max-[380px]:text-[.66rem]"
                            disabled
                            title="Agent Mode is coming soon."
                            aria-label="Agent Mode. Coming soon."
                        >
                            <LuSparkles className="size-3.75" aria-hidden="true" /> Agent Mode
                            <span className="whitespace-nowrap rounded-full bg-emerald-500/10 px-1.5 py-0.75 text-[.55rem] font-bold text-emerald-500 max-[380px]:px-1 max-[380px]:text-[.5rem]">Coming soon</span>
                        </button>
                    </div>

                    <div className="flex min-h-10.5 items-center justify-between gap-2 border-b border-(--border-color) px-4 py-1.5 max-[380px]:px-3">
                        <button
                            type="button"
                            className="inline-flex min-w-0 items-center gap-2 text-left text-[.75rem] font-semibold text-(--text-primary) hover:text-[#14b8a6]"
                            onClick={() => setIsHistoryExpanded((expanded) => !expanded)}
                            aria-expanded={isHistoryExpanded}
                            aria-controls="career-chat-history-list"
                        >
                            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-(--bg-surface-2) text-(--text-muted)">
                                <LuClock3 className="size-4" aria-hidden="true" />
                            </span>
                            <span className="truncate">Recent chats</span>
                            <span className="rounded-full bg-(--bg-surface-2) px-2 py-0.5 text-[.64rem] font-medium text-(--text-muted)">
                                {conversations.length}
                            </span>
                            <LuPanelLeftOpen className="size-4 shrink-0 text-(--text-muted)" aria-hidden="true" />
                        </button>
                        <div className="flex items-center gap-1">
                            <button type="button" className="inline-flex items-center gap-1 rounded-lg border border-teal-500/20 bg-teal-500/5 px-2.5 py-1.5 text-[.68rem] font-semibold text-[#14b8a6] hover:bg-teal-500/10 disabled:cursor-not-allowed disabled:opacity-50" onClick={startNewConversation} disabled={isSending}>
                                <LuPlus className="size-3.5" aria-hidden="true" /> New chat
                            </button>
                        </div>
                    </div>

                    <button
                        type="button"
                        tabIndex={isHistoryExpanded ? 0 : -1}
                        className={`absolute inset-0 z-20 bg-slate-950/45 transition-opacity duration-300 ${isHistoryExpanded ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
                        onClick={() => setIsHistoryExpanded(false)}
                        aria-label="Close recent conversations"
                    />
                    <aside
                        id="career-chat-history-list"
                        className={`absolute inset-y-0 left-0 z-30 flex w-64 max-w-[72%] flex-col border-r border-(--border-color) bg-(--bg-surface) shadow-2xl transition-transform duration-300 ease-out ${isHistoryExpanded ? 'translate-x-0' : '-translate-x-full'}`}
                        aria-label="Recent conversations"
                        aria-hidden={!isHistoryExpanded}
                        inert={!isHistoryExpanded}
                    >
                        <header className="flex min-h-19 items-center justify-between gap-3 border-b border-(--border-color) px-4 py-3">
                            <div className="flex min-w-0 items-center gap-3">
                                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-teal-500/10 text-[#14b8a6]">
                                    <LuMessageCircle className="size-5" aria-hidden="true" />
                                </span>
                                <span className="flex min-w-0 flex-col gap-1">
                                    <strong className="text-sm font-bold text-(--text-primary)">Your conversations</strong>
                                    <span className="text-[.68rem] text-(--text-muted)">{conversations.length} saved chats</span>
                                </span>
                            </div>
                            <button
                                type="button"
                                className="grid size-9 shrink-0 place-items-center rounded-lg text-(--text-muted) hover:bg-(--bg-surface-2) hover:text-(--text-primary)"
                                onClick={() => setIsHistoryExpanded(false)}
                                aria-label="Close recent conversations"
                                title="Close"
                            >
                                <LuX className="size-4.5" aria-hidden="true" />
                            </button>
                        </header>

                        <div className="border-b border-(--border-color) p-3">
                            <label className="flex h-10 items-center gap-2 rounded-xl border border-(--border-color) bg-(--bg-surface-2) px-3 text-(--text-secondary) focus-within:border-teal-400">
                                <LuSearch className="size-4 shrink-0" aria-hidden="true" />
                                <input
                                    className="min-w-0! flex-1! border-0! bg-transparent! text-xs! text-(--text-primary)! shadow-none! outline-none! placeholder:text-(--text-secondary)! [&::-webkit-search-cancel-button]:hidden"
                                    type="search"
                                    value={historySearch}
                                    onChange={(event) => setHistorySearch(event.target.value)}
                                    placeholder="Search conversations"
                                    aria-label="Search recent conversations"
                                />
                                {historySearch && (
                                    <button
                                        type="button"
                                        className="grid size-6 shrink-0 place-items-center rounded-md hover:bg-(--bg-surface)"
                                        onClick={() => setHistorySearch('')}
                                        aria-label="Clear conversation search"
                                    >
                                        <LuX className="size-3.5" aria-hidden="true" />
                                    </button>
                                )}
                            </label>
                        </div>

                        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-2.5 scrollbar-thin">
                            <p className="mb-2 mt-1 px-2 text-[.64rem] font-semibold uppercase tracking-[.08em] text-(--text-muted)">
                                Recent
                            </p>
                            {filteredConversations.length > 0 ? (
                                <nav className="flex flex-col gap-1" aria-label="Saved conversations">
                                    {filteredConversations.map((conversation) => (
                                        <div
                                            className={`group flex min-w-0 items-center gap-1 rounded-xl border p-1 transition-colors ${conversation._id === conversationId ? 'border-teal-500/25 bg-teal-500/[0.07]' : 'border-transparent hover:border-(--border-color) hover:bg-(--bg-surface-2)'}`}
                                            key={conversation._id}
                                        >
                                            <button
                                                type="button"
                                                className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-1.5 py-2 text-left disabled:cursor-not-allowed"
                                                onClick={() => openConversation(conversation._id)}
                                                disabled={isSending || isLoadingHistory}
                                                aria-current={conversation._id === conversationId ? 'true' : undefined}
                                            >
                                                <span className={`grid size-8 shrink-0 place-items-center rounded-[10px] ${conversation._id === conversationId ? 'bg-teal-500/15 text-[#14b8a6]' : 'bg-(--bg-surface-2) text-(--text-muted)'}`}>
                                                    <LuMessageCircle className="size-4" aria-hidden="true" />
                                                </span>
                                                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                                                    <span className={`truncate text-xs font-medium ${conversation._id === conversationId ? 'text-[#14b8a6]' : 'text-(--text-primary)'}`}>
                                                        {conversation.title || 'New conversation'}
                                                    </span>
                                                    <span className="text-[.64rem] text-(--text-muted)">
                                                        {formatConversationDate(conversation.updatedAt || conversation.createdAt)}
                                                    </span>
                                                </span>
                                            </button>
                                            <button
                                                type="button"
                                                className="grid size-8 shrink-0 place-items-center rounded-lg text-(--text-muted) opacity-0 transition hover:bg-red-500/10 hover:text-red-500 focus-visible:opacity-100 group-hover:opacity-100 max-[600px]:opacity-100"
                                                onClick={() => deleteConversation(conversation._id)}
                                                disabled={isSending}
                                                aria-label={`Delete ${conversation.title || 'conversation'}`}
                                                title="Delete conversation"
                                            >
                                                <LuTrash2 className="size-3.5" aria-hidden="true" />
                                            </button>
                                        </div>
                                    ))}
                                </nav>
                            ) : (
                                <div className="mx-1 rounded-xl border border-dashed border-(--border-color) px-3 py-8 text-center">
                                    <span className="mx-auto mb-2 grid size-10 place-items-center rounded-xl bg-(--bg-surface-2) text-(--text-muted)">
                                        <LuMessageCircle className="size-5" aria-hidden="true" />
                                    </span>
                                    <p className="m-0 text-xs font-semibold text-(--text-primary)">
                                        {historySearch ? 'No matching conversations' : 'No conversations yet'}
                                    </p>
                                    <p className="mb-0 mt-1 text-[.68rem] text-(--text-muted)">
                                        {historySearch ? 'Try another search term.' : 'Start a new chat to see it here.'}
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="border-t border-(--border-color) p-3">
                            <button
                                type="button"
                                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#14b8a6] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0d9488] disabled:cursor-not-allowed disabled:opacity-50"
                                onClick={startNewConversation}
                                disabled={isSending}
                            >
                                <LuPlus className="size-4" aria-hidden="true" /> New conversation
                            </button>
                        </div>
                    </aside>

                    <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto overscroll-contain px-4 py-4.25 [scrollbar-color:var(--border-color)_transparent] scrollbar-thin" role="log" aria-label="Messages">
                        {isLoadingHistory ? (
                            <div className="flex min-h-full flex-col items-center justify-center px-1 py-3.75 text-center">
                                <span className="mb-2.5 size-5.75 animate-spin rounded-full border-2 border-(--border-color) border-t-[#14b8a6]" aria-hidden="true" />
                                <p className="m-0 max-w-77.5 text-[.78rem] leading-relaxed text-(--text-muted)">Loading your conversations…</p>
                            </div>
                        ) : messages.length === 0 ? (
                            <div className="flex min-h-full flex-col items-center justify-center px-1 py-3.75 text-center">
                                <span className="mb-3 grid size-12 place-items-center rounded-2xl border border-teal-500/15 bg-teal-500/10 text-[#14b8a6]"><LuSparkles className="size-6" aria-hidden="true" /></span>
                                <h2 className="mb-1.75 mt-0 text-[.98rem] font-bold text-(--text-primary)">Let's move your career forward</h2>
                                <p className="m-0 max-w-77.5 text-[.78rem] leading-relaxed text-(--text-muted)">Ask about your resume, assessments, interviews, or next career step.</p>
                                <div className="mt-5 flex w-full max-w-85 flex-col items-stretch gap-1.75">
                                    {suggestedPrompts.map((prompt) => (
                                        <button
                                            type="button"
                                            key={prompt}
                                            className="rounded-[11px] border border-(--border-color) bg-(--bg-surface) px-2.75 py-2.25 text-left text-[.73rem] text-(--text-primary) hover:border-teal-400/50 hover:bg-teal-500/5"
                                            onClick={() => {
                                                setInput(prompt);
                                                inputRef.current?.focus();
                                            }}
                                        >
                                            {prompt}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            messages.map((message, index) => (
                                <article
                                    className={`flex max-w-full items-end gap-2 ${message.role === 'assistant' ? 'justify-start' : 'justify-end'}`}
                                    key={message._id || `${message.role}-${message.createdAt}-${index}`}
                                >
                                    {message.role === 'assistant' && (
                                        <span className="grid size-6.75 shrink-0 place-items-center rounded-[9px] bg-teal-500/10 text-[#14b8a6]"><LuBot className="size-4" aria-hidden="true" /></span>
                                    )}
                                    <div className={`max-w-[84%] wrap-anywhere rounded-[15px] border border-(--border-color) bg-(--bg-surface-2) px-3 py-2.5 text-[.8rem] leading-relaxed text-(--text-primary) [&_a]:text-[#14b8a6] [&_a]:underline [&_h1]:mb-1 [&_h1]:mt-2 [&_h1]:font-bold [&_h2]:mb-1 [&_h2]:mt-2 [&_h2]:font-bold [&_h3]:mb-1 [&_h3]:mt-2 [&_h3]:font-bold [&_li+li]:mt-1 [&_ol]:my-1 [&_ol]:pl-5 [&_p]:my-1 [&_pre]:max-w-full [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-slate-900/10 [&_pre]:p-2 [&_ul]:my-1 [&_ul]:pl-5 ${message.role === 'assistant' ? 'rounded-bl-sm' : 'rounded-bl-[15px] rounded-br-sm border-transparent bg-linear-to-br from-[#14b8a6] to-[#0d9488] text-white [&_a]:text-white'}`}>
                                        {message.role === 'assistant' ? (
                                            <ReactMarkdown>{message.content}</ReactMarkdown>
                                        ) : (
                                            <p>{message.content}</p>
                                        )}
                                    </div>
                                </article>
                            ))
                        )}
                        {isSending && (
                            <div className="ml-8.75 flex w-fit items-center gap-1 rounded-[14px] rounded-bl-sm border border-(--border-color) bg-(--bg-surface-2) px-3.25 py-2.75" role="status" aria-label="Assistant is responding">
                                <span className="size-1.5 animate-bounce rounded-full bg-(--text-muted)" />
                                <span className="size-1.5 animate-bounce rounded-full bg-(--text-muted) [animation-delay:140ms]" />
                                <span className="size-1.5 animate-bounce rounded-full bg-(--text-muted) [animation-delay:280ms]" />
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {error && (
                        <div className="mx-3.5 mb-2.25 flex items-start justify-between gap-2 rounded-[10px] border border-red-500/25 bg-red-500/10 px-2.5 py-2.25 text-[.72rem] leading-snug text-red-600" role="alert">
                            <span>{error}</span>
                            <button className="grid size-5 shrink-0 place-items-center" type="button" onClick={() => setError('')} aria-label="Dismiss error">
                                <LuX className="size-3.5" aria-hidden="true" />
                            </button>
                        </div>
                    )}

                    <form className="m-0 flex flex-col gap-1 border-t border-(--border-color) bg-(--bg-surface) px-3.5 pb-2.5 pt-2.75 max-[380px]:px-2.5" onSubmit={sendMessage}>
                        <div className="flex items-end gap-2">
                            <textarea
                                ref={inputRef}
                                value={input}
                                onChange={(event) => setInput(event.target.value)}
                                onKeyDown={handleInputKeyDown}
                                placeholder="Ask a career question…"
                                aria-label="Your message"
                                className="block min-h-10.75 max-h-28 w-full flex-1 resize-none rounded-[13px] border border-(--border-color) bg-(--bg-surface-2) px-3.25 py-3 text-[.78rem] leading-relaxed text-(--text-primary) placeholder:text-(--text-muted) focus:outline-none"
                                maxLength={4000}
                                rows={1}
                                disabled={isSending}
                            />
                            <button
                                type="submit"
                                className="grid size-10.75 shrink-0 place-items-center rounded-[13px] bg-[#14b8a6] text-white hover:bg-[#0d9488] disabled:cursor-not-allowed disabled:opacity-50"
                                aria-label="Send message"
                                disabled={!input.trim() || isSending}
                            >
                                <LuSend className="size-4.5" aria-hidden="true" />
                            </button>
                        </div>
                        <small className="self-end pr-12.75 text-[.62rem] leading-tight text-(--text-muted) max-[380px]:pr-12.25 max-[380px]:text-[.56rem]">
                            Enter to send · Shift+Enter for newline
                        </small>
                    </form>
                </section>
            )}

            <button
                type="button"
                className={`fixed bottom-6 right-6 z-1200 inline-flex items-center justify-center rounded-full transition focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-teal-400 max-[600px]:bottom-4 max-[600px]:right-4 ${isOpen
                    ? 'size-10.5 min-w-10.5 bg-linear-to-br from-[#14b8a6] to-[#10b981] p-0 text-white shadow-md hover:translate-y-0 max-[600px]:size-9.5 max-[600px]:min-w-9.5'
                    : 'h-14.5 min-w-14.5 gap-2.25 bg-linear-to-br from-[#14b8a6] to-[#10b981] px-4.75 text-[.88rem] font-bold text-white shadow-[0_10px_28px_rgba(13, 148, 136,0.34)] hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(13, 148, 136,0.4)] max-[600px]:h-13.5 max-[600px]:px-4 animate-bounce'}`}
                onClick={() => setIsOpen((open) => !open)}
                aria-label={isOpen ? 'Close PrepPilot Assistant' : 'Open PrepPilot Assistant'}
                aria-expanded={isOpen}
            >
                {isOpen ? <LuChevronDown className="size-5" aria-hidden="true" /> : <LuSparkles className="size-5.25" aria-hidden="true" />}
                {!isOpen && <span>Ask PrepPilot</span>}
            </button>
        </div>,
        document.body
    );
};

export default PrepPilotChatWidget;