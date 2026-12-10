const lastLoginDateTimeFormatter = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
});

export const formatLastLogin = (value: string | number | Date): string => {
    const parts = lastLoginDateTimeFormatter.formatToParts(new Date(value));

    const datePart = (type: string): string | undefined =>
        parts.find((part) => part.type === type)?.value;

    return `${datePart('day')}/${datePart('month')}/${datePart('year')}, ${datePart('hour')}:${datePart('minute')}:${datePart('second')} ${datePart('dayPeriod')?.toUpperCase()}`;
};