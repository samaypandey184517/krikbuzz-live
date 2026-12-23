import mongoose from 'mongoose';

const ballSchema = new mongoose.Schema(
  {
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Match',
      required: true,
    },
    seq: {
      type: Number,
      required: true,
      min: 1,
    },
    innings: {
      type: Number,
      required: true,
      enum: [1, 2],
    },
    overNumber: {
      type: Number,
      required: true,
      min: 0,
    },
    ballInOver: {
      type: Number,
      required: true,
      min: 1,
      max: 6,
    },
    displayOver: {
      type: String,
      required: true,
      trim: true,
    },
    batter: {
      type: String,
      required: true,
      trim: true,
    },
    nonStriker: {
      type: String,
      required: true,
      trim: true,
    },
    bowler: {
      type: String,
      required: true,
      trim: true,
    },
    runsBat: {
      type: Number,
      default: 0,
      min: 0,
      max: 6,
    },
    extras: {
      type: {
        type: String,
        enum: ['none', 'wide', 'noball', 'bye', 'legbye'],
        default: 'none',
      },
      runs: {
        type: Number,
        default: 0,
        min: 0,
      },
    },
    totalRuns: {
      type: Number,
      required: true,
      min: 0,
    },
    isLegalDelivery: {
      type: Boolean,
      required: true,
      default: true,
    },
    isWicket: {
      type: Boolean,
      default: false,
    },
    wicket: {
      kind: {
        type: String,
        enum: ['bowled', 'caught', 'lbw', 'runout', 'stumped', null],
        default: null,
      },
      batterOut: { type: String, default: null },
      fielder: { type: String, default: null },
    },
    isBoundary: {
      type: Boolean,
      default: false,
    },
    eventType: {
      type: String,
      enum: ['ball', 'over_end', 'innings_end', 'match_end'],
      default: 'ball',
    },
    commentary: {
      type: String,
      required: true,
      trim: true,
    },
    aiCommentary: {
      type: String,
      default: null,
    },
    aiStatus: {
      type: String,
      enum: ['none', 'pending', 'ready', 'failed'],
      default: 'none',
    },
    scoreSnapshot: {
      runs: { type: Number, default: 0 },
      wickets: { type: Number, default: 0 },
      legalBalls: { type: Number, default: 0 },
      overs: { type: String, default: '0.0' },
      crr: { type: Number, default: 0 },
      rrr: { type: Number, default: null },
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

ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });
ballSchema.index({ matchId: 1, innings: 1, overNumber: 1 });

const Ball = mongoose.model('Ball', ballSchema);

export default Ball;
