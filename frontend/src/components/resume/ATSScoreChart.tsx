import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import {
    LuChartNoAxesColumnIncreasing,
    LuChevronDown,
} from 'react-icons/lu';

import { useTheme } from '../../context/ThemeContext';

type ChartSize = 'sm' | 'md' | 'lg';

interface ATSScoreChartProps {
    score?: number;
    size?: ChartSize;
    breakdown?: Record<string, number>;
    breakdownMax?: Record<string, number>;
}

const BREAKDOWN_LABELS: Record<string, string> = {
    contact: 'Contact details',
    structure: 'Standard sections',
    experience: 'Experience details',
    skills: 'Skills inventory',
    education: 'Education details',
    achievements: 'Achievements',
    formatting: 'Text formatting',
    readability: 'Resume length',
};

const ATSScoreChart = ({
    score = 0,
    size = 'md',
    breakdown,
    breakdownMax,
}: ATSScoreChartProps) => {
    const { isDark } = useTheme();

    // Determine color based on score
    const getColor = (value: number): string => {
        if (value >= 80) return '#10b981';
        if (value >= 60) return '#3b82f6';
        if (value >= 40) return '#f59e0b';

        return '#ef4444';
    };

    // Determine background color
    const getBgColor = (value: number): string => {
        if (value >= 80) return 'bg-green-50 dark:bg-green-500/10';
        if (value >= 60) return 'bg-blue-50 dark:bg-blue-500/10';
        if (value >= 40) return 'bg-amber-50 dark:bg-amber-500/10';

        return 'bg-red-50 dark:bg-red-500/10';
    };

    // Determine text color
    const getTextColor = (value: number): string => {
        if (value >= 80) return 'text-green-600 dark:text-green-400';
        if (value >= 60) return 'text-blue-600 dark:text-blue-400';
        if (value >= 40) return 'text-amber-600 dark:text-amber-400';

        return 'text-red-600 dark:text-red-400';
    };

    // Size configurations
    const sizeConfig: Record<
        ChartSize,
        { height: number; percentage: string }
    > = {
        sm: { height: 120, percentage: 'text-lg' },
        md: { height: 160, percentage: 'text-2xl' },
        lg: { height: 200, percentage: 'text-3xl' },
    };

    const config = sizeConfig[size] || sizeConfig.md;
    const color = getColor(score);
    const remainingScore = 100 - score;

    const breakdownItems = Object.entries(breakdown || {})
        .filter(
            ([name]) =>
                BREAKDOWN_LABELS[name] &&
                Number(breakdownMax?.[name]) > 0
        )
        .map(([name, value]) => ({
            name,
            value: Number(value) || 0,
            max: Number(breakdownMax![name]),
        }));

    // Data for half pie chart
    const data = [
        { name: 'Score', value: score },
        { name: 'Remaining', value: remainingScore },
    ];

    return (
        <div
            className={`flex flex-col items-center justify-center rounded-lg p-4 ${getBgColor(score)}`}
        >
            <div style={{ width: '100%', height: config.height }}>
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={data}
                            cx="50%"
                            cy="50%"
                            startAngle={180}
                            endAngle={0}
                            innerRadius={50}
                            outerRadius={75}
                            paddingAngle={0}
                            dataKey="value"
                        >
                            <Cell fill={color} />
                            <Cell fill={isDark ? '#334155' : 'lightgray'} />
                            <Cell fill={isDark ? '#475569' : 'gray'} />
                        </Pie>
                    </PieChart>
                </ResponsiveContainer>
            </div>

            <div className="text-center -mt-18">
                <p
                    className={`${config.percentage} font-bold ${getTextColor(score)} text-2xl`}
                >
                    {Math.round(score)}%
                </p>

                <p className="mt-1 text-sm text-gray-600 dark:text-slate-400">
                    ATS Readiness
                </p>
            </div>

            {breakdownItems.length > 0 && (
                <details className="group mt-4 w-full border-t border-slate-200/80 pt-2 dark:border-slate-700/80">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white/80 px-3 py-2.5 shadow-sm transition hover:border-blue-200 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-900/70 dark:hover:border-blue-500/40 dark:hover:bg-slate-900">
                        <span className="flex min-w-0 items-center gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-300">
                                <LuChartNoAxesColumnIncreasing
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                            </span>

                            <span className="whitespace-nowrap text-sm font-semibold text-slate-800 dark:text-slate-100">
                                Score breakdown
                            </span>
                        </span>

                        <span className="flex shrink-0 items-center gap-1.5">
                            <LuChevronDown
                                aria-hidden="true"
                                className="h-4 w-4 text-slate-500 transition-transform duration-200 group-open:rotate-180 dark:text-slate-400"
                            />
                        </span>
                    </summary>

                    <div className="mt-2 space-y-3 rounded-xl border border-slate-200 bg-white/80 p-3 shadow-sm dark:border-slate-700 dark:bg-slate-900/70">
                        {breakdownItems.map(({ name, value, max }) => {
                            const percentage = Math.min(
                                100,
                                Math.round((value / max) * 100)
                            );

                            const barColor =
                                percentage >= 80
                                    ? 'bg-emerald-500'
                                    : percentage >= 60
                                      ? 'bg-blue-500'
                                      : percentage >= 40
                                        ? 'bg-amber-500'
                                        : 'bg-rose-500';

                            return (
                                <div key={name}>
                                    <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                                        <span className="min-w-0 truncate font-medium text-slate-600 dark:text-slate-300">
                                            {BREAKDOWN_LABELS[name]}
                                        </span>

                                        <span className="shrink-0 font-semibold tabular-nums text-slate-800 dark:text-slate-100">
                                            {value}
                                            <span className="font-normal text-slate-400">
                                                {' '} / {max}
                                            </span>
                                        </span>
                                    </div>

                                    <div
                                        className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
                                        role="progressbar"
                                        aria-label={BREAKDOWN_LABELS[name]}
                                        aria-valuemin={0}
                                        aria-valuemax={max}
                                        aria-valuenow={Math.min(max, value)}
                                    >
                                        <div
                                            className={`h-full rounded-full transition-[width] duration-300 ${barColor}`}
                                            style={{
                                                width: `${percentage}%`,
                                            }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </details>
            )}

            <p className="mt-3 text-center text-xs leading-5 text-slate-500 dark:text-slate-400">
                General readiness estimate; ATS systems and employer criteria vary.
            </p>
        </div>
    );
};

export default ATSScoreChart;