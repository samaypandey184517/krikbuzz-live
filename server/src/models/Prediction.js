import mongoose from 'mongoose';

const predictionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Match',
      required: true,
    },
    innings: {
      type: Number,
      required: true,
      enum: [1, 2],
    },
    targetOver: {
      type: Number,
      required: true,
      min: 1,
      max: 50,
    },
    predictedRuns: {
      type: Number,
      required: true,
      min: 0,
      max: 36,
    },
    predictedWickets: {
      type: Number,
      required: true,
      min: 0,
      max: 10,
    },
    predictedBoundary: {
      type: Boolean,
      required: true,
    },
    actual: {
      runs: { type: Number, default: null },
      wickets: { type: Number, default: null },
      hasBoundary: { type: Boolean, default: null },
    },
    pointsAwarded: {
      type: Number,
      default: 0,
      min: 0,
    },
    breakdown: {
      runsPoints: { type: Number, default: 0 },
      wicketPoints: { type: Number, default: 0 },
      boundaryPoints: { type: Number, default: 0 },
    },
    status: {
      type: String,
      enum: ['pending', 'settled', 'void'],
      default: 'pending',
    },
    settledAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

predictionSchema.index(
  { userId: 1, matchId: 1, innings: 1, targetOver: 1 },
  { unique: true }
);
predictionSchema.index({ matchId: 1, innings: 1, targetOver: 1, status: 1 });

const Prediction = mongoose.model('Prediction', predictionSchema);

export default Prediction;
