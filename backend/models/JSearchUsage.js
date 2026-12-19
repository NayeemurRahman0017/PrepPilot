import mongoose from 'mongoose';

const jSearchUsageSchema = new mongoose.Schema(
    {
        periodStart: {
            type: Date,
            required: true,
            unique: true,
        },
        requestCount: {
            type: Number,
            default: 0,
            min: 0,
        },
        searchRequestCount: {
            type: Number,
            default: 0,
            min: 0,
        },
        detailRequestCount: {
            type: Number,
            default: 0,
            min: 0,
        },
    },
    { timestamps: true }
);

const JSearchUsage = mongoose.model('JSearchUsage', jSearchUsageSchema);
export default JSearchUsage;
