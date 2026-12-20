import { LuCompass } from 'react-icons/lu';

interface BrandMarkProps {
    className?: string;
}

const BrandMark = ({
    className = 'size-8 rounded-xl bg-teal-600 text-white shadow-md',
}: BrandMarkProps) => (
    <span
        aria-hidden="true"
        className={`grid shrink-0 place-items-center ${className}`}
    >
        <LuCompass className="size-4" />
    </span>
);

export default BrandMark;
