import mongoose from 'mongoose';

const aptitudeTestSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    questions: [
      {
        id: Number,
        question: String,
        options: [String],
        correctAnswer: String,
        category: String,
        difficulty: String,
        explanation: String,
        userAnswer: String,
        isCorrect: Boolean,
      },
    ],
    score: {
      type: Number,
      default: 0,
    },
    totalQuestions: {
      type: Number,
      default: 0,
    },
    percentage: {
      type: Number,
      default: 0,
    },
    categoryBreakdown: {
      type: mongoose.Schema.Types.Mixed,
    },
    strongAreas: [String],
    improvementAreas: [String],
    careerPaths: [
      {
        title: String,
        matchPercentage: Number,
        description: String,
        recommendedRoles: [String],
      },
    ],
    recommendations: [String],
    aiInsightsGenerated: {
      type: Boolean,
      default: false,
    },
    aiInsightsError: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'in-progress', 'completed'],
      default: 'pending',
    },
    completedAt: Date,
  },
  {
    timestamps: true,
  }
);

// Index for efficient queries
aptitudeTestSchema.index({ user: 1, createdAt: -1 });

const AptitudeTest = mongoose.model('AptitudeTest', aptitudeTestSchema);
export default AptitudeTest;