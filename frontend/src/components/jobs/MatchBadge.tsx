import {
    FaCheckCircle,
    FaExclamationTriangle,
    FaTimesCircle,
} from 'react-icons/fa';

interface MatchBadgeProps {
    score: number;
    size?: 'sm' | 'md' | 'lg';
}

const MatchBadge = ({ score, size = 'md' }: MatchBadgeProps) => {
    const getStyle = () => {
        if (score >= 80)
            return {
                color: 'bg-green-500',
                label: 'Excellent',
                icon: FaCheckCircle,
            };

        if (score >= 60)
            return {
                color: 'bg-blue-500',
                label: 'Good',
                icon: FaCheckCircle,
            };

        if (score >= 40)
            return {
                color: 'bg-yellow-500',
                label: 'Moderate',
                icon: FaExclamationTriangle,
            };

        return {
            color: 'bg-red-500',
            label: 'Low',
            icon: FaTimesCircle,
        };
    };

    const style = getStyle();
    const Icon = style.icon;

    const sizeClasses =
        size === 'lg'
            ? 'text-xl px-4 py-2'
            : 'text-sm px-3 py-1';

    return (
        <div className={`inline-flex items-center space-x-1 ${style.color} text-white rounded-full ${sizeClasses} font-semibold shadow`}>
            <Icon className="w-4 h-4" />
            <span>{score}% Match</span>
        </div>
    );
};

export default MatchBadge;