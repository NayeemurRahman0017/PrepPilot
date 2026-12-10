import { IoMdClose } from 'react-icons/io';

interface ErrorMessageProps {
    message?: string | null;
    onDismiss?: () => void;
}

const ErrorMessage = ({
    message,
    onDismiss,
}: ErrorMessageProps) => {
    if (!message) return null;

    return (
        <div role="alert" className="alert alert-error mb-4 animate-fade-in">
            <div className="flex flex-1 items-start gap-3">
                <div className="shrink-0">
                    <svg
                        className="h-5 w-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                    </svg>
                </div>

                <p className="flex-1 text-sm">{message}</p>

                {onDismiss && (
                    <button
                        onClick={onDismiss}
                        className="btn btn-ghost btn-xs btn-circle shrink-0"
                        aria-label="Dismiss error"
                    >
                        <IoMdClose className="h-5 w-5" />
                    </button>
                )}
            </div>
        </div>
    );
};

export default ErrorMessage;