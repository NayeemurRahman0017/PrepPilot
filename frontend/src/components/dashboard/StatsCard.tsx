// import React from 'react';

const StatsCard = ({ title, value, icon, color, subtitle }) => {
    const colorClasses = {
        teal: 'bg-teal-50 text-teal-600',
        green: 'bg-green-50 text-green-600',
        emerald: 'bg-emerald-50 text-emerald-600',
        orange: 'bg-orange-50 text-orange-600',
        red: 'bg-red-50 text-red-600',
        amber: 'bg-amber-50 text-amber-600',
    };

    return (
        <div className="card p-6">
            <div className="flex items-center">
                <div className={`p-3 rounded-lg ${colorClasses[color] || colorClasses.teal}`}>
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