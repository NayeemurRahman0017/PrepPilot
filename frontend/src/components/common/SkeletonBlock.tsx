export const SkeletonBlock = ({ className = '' }) => (
    <span className={`skeleton ${className}`} aria-hidden="true" />
);

export const TableSkeleton = ({ rows = 5, columns = 5 }) => {
    const rowSlots = Array.from({ length: rows }, (_, index) => index);
    const columnSlots = Array.from({ length: columns }, (_, index) => index);
    const gridStyle = { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` };

    return (
        <div className="grid w-full gap-4.25 py-3" role="status" aria-label="Loading table" aria-busy="true">
            <span className="sr-only">Loading table rows…</span>
            {rowSlots.map((row) => (
                <div className="grid items-center gap-4" key={row} style={gridStyle}>
                    {columnSlots.map((column) => (
                        <SkeletonBlock
                            className={`${row === 0 ? 'h-3.5 bg-base-300' : 'h-3'} ${column % 2 === 1 ? 'w-[92%]' : 'w-[78%]'}`}
                            key={column}
                        />
                    ))}
                </div>
            ))}
        </div>
    );
};
