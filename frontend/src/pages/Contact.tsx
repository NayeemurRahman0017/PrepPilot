import { useState, type ChangeEvent, type FormEvent } from 'react';
import { FaEnvelope, FaLocationDot, FaPaperPlane } from 'react-icons/fa6';

interface ContactFormData {
    name: string;
    email: string;
    subject: string;
    message: string;
}

const initialFormData: ContactFormData = {
    name: '',
    email: '',
    subject: '',
    message: '',
};

const Contact = () => {
    const [formData, setFormData] = useState<ContactFormData>(initialFormData);
    const [submitted, setSubmitted] = useState(false);

    const handleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setSubmitted(false);

        setFormData({
            ...formData,
            [event.target.name]: event.target.value,
        });
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const mailtoUrl = `mailto:support@careerai.com?subject=${encodeURIComponent(formData.subject)}&body=${encodeURIComponent(
            `Name: ${formData.name}\nEmail: ${formData.email}\n\n${formData.message}`
        )}`;

        window.location.href = mailtoUrl;
        setSubmitted(true);
        setFormData(initialFormData);
    };

    return (
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
            <div className="mx-auto grid max-w-6xl grid-cols-1 items-stretch gap-4 md:grid-cols-[minmax(260px,0.82fr)_minmax(0,1.18fr)] md:gap-5 lg:gap-6">
                <section className="relative flex min-h-72 flex-col overflow-hidden rounded-3xl border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-6 sm:p-8 md:min-h-full">
                    <div className="relative z-10">
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">
                            Get in touch
                        </p>

                        <h1 className="mt-3 max-w-sm text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                            We’re here to help.
                        </h1>

                        <p className="mt-4 max-w-md text-sm leading-7 text-slate-600 sm:text-base">
                            Have a question about CareerAI, or an idea that would make your preparation better? Send us a note.
                        </p>

                        <div className="mt-8 space-y-3 text-sm sm:mt-10">
                            <a
                                href="mailto:support@careerai.com"
                                className="flex items-center gap-3 rounded-xl border border-white/80 bg-white/75 px-3.5 py-3 text-slate-700 shadow-sm transition hover:border-blue-200 hover:text-blue-700"
                            >
                                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                                    <FaEnvelope aria-hidden="true" />
                                </span>

                                <span className="min-w-0 break-all">
                                    support@careerai.com
                                </span>
                            </a>

                            <div className="flex items-center gap-3 rounded-xl border border-white/80 bg-white/75 px-3.5 py-3 text-slate-700 shadow-sm">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                                    <FaLocationDot aria-hidden="true" />
                                </span>

                                <span>Available online, wherever you are</span>
                            </div>
                        </div>
                    </div>

                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-24 -right-20 h-64 w-64 rounded-full bg-blue-200/40 blur-3xl"
                    />
                </section>

                <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
                    <div className="mb-6">
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-700">
                            Contact support
                        </p>

                        <h2 className="mt-2 text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
                            Send us a message
                        </h2>

                        <p className="mt-2 text-sm text-slate-600">
                            Tell us how we can make your experience better.
                        </p>
                    </div>

                    {submitted && (
                        <div
                            role="status"
                            className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
                        >
                            Your email client should open shortly. Thanks for reaching out.
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
                            <div>
                                <label
                                    htmlFor="contact-name"
                                    className="block text-sm font-medium text-gray-700 mb-1"
                                >
                                    Name
                                </label>

                                <input
                                    id="contact-name"
                                    name="name"
                                    type="text"
                                    value={formData.name}
                                    onChange={handleChange}
                                    className="input input-bordered w-full"
                                    placeholder="Your name"
                                    required
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="contact-email"
                                    className="block text-sm font-medium text-gray-700 mb-1"
                                >
                                    Email
                                </label>

                                <input
                                    id="contact-email"
                                    name="email"
                                    type="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    className="input input-bordered w-full"
                                    placeholder="you@example.com"
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label
                                htmlFor="contact-subject"
                                className="block text-sm font-medium text-gray-700 mb-1"
                            >
                                Subject
                            </label>

                            <input
                                id="contact-subject"
                                name="subject"
                                type="text"
                                value={formData.subject}
                                onChange={handleChange}
                                className="input input-bordered w-full"
                                placeholder="How can we help?"
                                required
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="contact-message"
                                className="block text-sm font-medium text-gray-700 mb-1"
                            >
                                Message
                            </label>

                            <textarea
                                id="contact-message"
                                name="message"
                                value={formData.message}
                                onChange={handleChange}
                                className="textarea textarea-bordered w-full min-h-36 resize-y"
                                placeholder="Write your message here..."
                                required
                            />
                        </div>

                        <div className="flex justify-end">
                            <button
                                type="submit"
                                className="btn btn-primary inline-flex items-center gap-2"
                            >
                                <FaPaperPlane />
                                <span>Open Email</span>
                            </button>
                        </div>
                    </form>
                </section>
            </div>
        </div>
    );
};

export default Contact;