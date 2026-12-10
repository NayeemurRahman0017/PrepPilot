import { SkeletonBlock } from './SkeletonBlock';

const metricSlots = [0, 1, 2, 3];
const contentRows = [0, 1, 2, 3];

const PageSkeleton = () => (
    <div
        className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-base-200 px-[clamp(16px,4vw,52px)] py-[clamp(24px,5vh,56px)]"
        role="status"
        aria-label="Loading page content"
        aria-busy="true"
    >
        <span className="sr-only">Loading page content…</span>

        <div className="m-auto w-full max-w-[1220px]">
            <header className="mb-[26px] flex items-end justify-between gap-5 max-[480px]:items-start">
                <div className="grid w-full max-w-[460px] gap-[11px]">
                    <SkeletonBlock className="h-[9px] w-[108px] rounded-full" />
                    <SkeletonBlock className="h-7 w-full max-w-[280px]" />
                    <SkeletonBlock className="h-3 w-full max-w-[360px]" />
                </div>

                <SkeletonBlock className="h-[42px] w-[142px] rounded-[10px] max-[480px]:h-9 max-[480px]:w-11" />
            </header>

            <div className="mb-4 grid grid-cols-2 gap-2.5 min-[761px]:grid-cols-4 min-[761px]:gap-[14px]">
                {metricSlots.map((slot) => (
                    <div
                        className="grid min-h-[116px] content-start gap-3 rounded-[15px] border border-base-300 bg-base-100 p-[14px] shadow-sm min-[481px]:min-h-[132px] min-[481px]:p-[18px]"
                        key={slot}
                    >
                        <SkeletonBlock className="size-[34px] rounded-[10px]" />
                        <SkeletonBlock className="h-[9px] w-[92px]" />
                        <SkeletonBlock className="h-[23px] w-[62px]" />
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 gap-4 min-[761px]:grid-cols-[minmax(0,1.35fr)_minmax(280px,.85fr)]">
                <section className="min-h-[250px] rounded-[15px] border border-base-300 bg-base-100 p-4 shadow-sm min-[481px]:p-5">
                    <SkeletonBlock className="mb-[18px] h-[14px] w-[150px]" />
                    <SkeletonBlock className="mb-4 h-[148px] w-full rounded-[10px]" />

                    <div className="grid gap-3">
                        {contentRows.slice(0, 2).map((slot) => (
                            <SkeletonBlock
                                className="h-3 w-full even:w-[82%]"
                                key={slot}
                            />
                        ))}
                    </div>
                </section>

                <section className="min-h-[250px] rounded-[15px] border border-base-300 bg-base-100 p-4 shadow-sm min-[481px]:p-5">
                    <SkeletonBlock className="mb-[18px] h-[14px] w-[150px]" />

                    <div className="grid gap-3">
                        {contentRows.map((slot) => (
                            <SkeletonBlock
                                className="h-3 w-full even:w-[82%]"
                                key={slot}
                            />
                        ))}
                    </div>
                </section>
            </div>
        </div>
    </div>
);

export default PageSkeleton;