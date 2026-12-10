import type { ReactNode } from 'react';

// import React from 'react';

interface StatsCardProps {
    title: string;
    value: string | number;
    icon: ReactNode;
    color: string;
    subtitle?: string;
}

const StatsCard = ({ title, value, icon, color, subtitle }: StatsCardProps) => {
    const colorClasses: Record<string, string> = {
        blue: 'bg-blue-50 text-blue-600',
        green: 'bg-green-50 text-green-600',
        purple: 'bg-purple-50 text-purple-600',
        orange: 'bg-orange-50 text-orange-600',
        red: 'bg-red-50 text-red-600',
        indigo: 'bg-indigo-50 text-indigo-600',
    };

    return (
        <div className="card p-6">
            <div className="flex items-center">
                <div className={`p-3 rounded-lg ${colorClasses[color] || colorClasses.blue}`}>
                    {icon}
                </div>
                <div className="ml-4">
                    <p className="text-sm text-gray-500">{title}</p>
                    <p className="text-2xl font-bold text-gray-900">{value}</p>
                    {subtitle && (
                        <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default StatsCard;