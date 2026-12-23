import mongoose from 'mongoose';

export const ALLOWED_BUCKETS = ['0-5', '6-10', '11+'];

const predictionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    matchId: {
      type: String,
      required: true,
      trim: true,
    },
    matchCycle: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
    },
    innings: {
      type: Number,
      required: true,
      enum: [1, 2],
    },
    over: {
      type: Number,
      required: true,
      min: 1,
      max: 50,
      default() {
        return this.targetOver;
      },
    },
    // Compatibility alias
    targetOver: {
      type: Number,
      min: 1,
      max: 50,
    },
    bucket: {
      type: String,
      required: true,
      enum: ALLOWED_BUCKETS,
    },
    actualRuns: {
      type: Number,
      default: null,
      min: 0,
    },
    actualBucket: {
      type: String,
      enum: [...ALLOWED_BUCKETS, null],
      default: null,
    },
    isCorrect: {
      type: Boolean,
      default: false,
    },
    pointsAwarded: {
      type: Number,
      default: 0,
      min: 0,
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

predictionSchema.pre('validate', function syncOverAliases(next) {
  if (this.over === undefined && this.targetOver !== undefined) {
    this.over = this.targetOver;
  } else if (this.targetOver === undefined && this.over !== undefined) {
    this.targetOver = this.over;
  }
  next();
});

predictionSchema.index(
  { userId: 1, matchId: 1, matchCycle: 1, innings: 1, over: 1 },
  { unique: true }
);
predictionSchema.index({ matchId: 1, matchCycle: 1, innings: 1, over: 1, status: 1 });
predictionSchema.index({ matchId: 1, status: 1 });

const Prediction = mongoose.model('Prediction', predictionSchema);

export default Prediction;
