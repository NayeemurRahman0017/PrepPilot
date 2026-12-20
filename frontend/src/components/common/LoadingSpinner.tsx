import PageSkeleton from './PageSkeleton';

const LoadingSpinner = ({ size = 'md', fullScreen = false }) => {
    const sizeClasses = {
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
                className={`${sizeClasses[size]} rounded-full border-t-teal-600 border-b-teal-600 animate-spin`}
                style={{ borderColor: 'transparent', borderTopColor: '#0d9488', borderBottomColor: '#0d9488' }}
            />
        </div>
    );
};

export default LoadingSpinner;