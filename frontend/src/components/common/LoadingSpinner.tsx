import PageSkeleton from './PageSkeleton';

type LoadingSpinnerSize = 'sm' | 'md' | 'lg';

interface LoadingSpinnerProps {
    size?: LoadingSpinnerSize;
    fullScreen?: boolean;
}

const LoadingSpinner = ({
    size = 'md',
    fullScreen = false,
}: LoadingSpinnerProps) => {
    const sizeClasses: Record<LoadingSpinnerSize, string> = {
        sm: 'w-6 h-6 border-2',
        md: 'w-10 h-10 border-3',
        lg: 'w-16 h-16 border-4',
    };

    if (fullScreen) {
        return <PageSkeleton />;
    }

    return (
        <div className="flex justify-center items-center">
            <div
                className={`${sizeClasses[size]} rounded-full border-t-blue-600 border-b-blue-600 animate-spin`}
                style={{
                    borderColor: 'transparent',
                    borderTopColor: '#2563eb',
                    borderBottomColor: '#2563eb',
                }}
            />
        </div>
    );
};

export default LoadingSpinner;
