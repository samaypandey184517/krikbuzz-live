import mongoose from 'mongoose';

const ballSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      trim: true,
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
    over: {
      type: Number,
      required: true,
      min: 0,
      default() {
        return this.overNumber;
      },
    },
    ballNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 6,
      default() {
        return this.ballInOver;
      },
    },
    // Compatibility aliases used across replay/docs
    overNumber: {
      type: Number,
      min: 0,
    },
    ballInOver: {
      type: Number,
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
      default: '',
      trim: true,
    },
    bowler: {
      type: String,
      required: true,
      trim: true,
    },
    runs: {
      type: Number,
      required: true,
      min: 0,
      default() {
        return this.totalRuns;
      },
    },
    runsBat: {
      type: Number,
      default: 0,
      min: 0,
      max: 6,
    },
    extras: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    extrasType: {
      type: String,
      required: true,
      enum: ['none', 'wide', 'noball', 'bye', 'legbye'],
      default: 'none',
    },
    totalRuns: {
      type: Number,
      min: 0,
    },
    isLegal: {
      type: Boolean,
      required: true,
      default() {
        return this.isLegalDelivery !== undefined ? this.isLegalDelivery : true;
      },
    },
    isLegalDelivery: {
      type: Boolean,
      default: true,
    },
    wicket: {
      type: Boolean,
      required: true,
      default() {
        return this.isWicket !== undefined ? this.isWicket : false;
      },
    },
    isWicket: {
      type: Boolean,
      default: false,
    },
    wicketDetails: {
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
    isDemo: {
      type: Boolean,
      default: false,
    },
    eventType: {
      type: String,
      enum: ['ball', 'over_end', 'innings_end', 'match_end'],
      default: 'ball',
    },
    badge: {
      type: String,
      default: '0',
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

ballSchema.pre('validate', function syncBallAliases(next) {
  if (this.over === undefined && this.overNumber !== undefined) {
    this.over = this.overNumber;
  } else if (this.overNumber === undefined && this.over !== undefined) {
    this.overNumber = this.over;
  }

  if (this.ballNumber === undefined && this.ballInOver !== undefined) {
    this.ballNumber = this.ballInOver;
  } else if (this.ballInOver === undefined && this.ballNumber !== undefined) {
    this.ballInOver = this.ballNumber;
  }

  if (this.runs === undefined && this.totalRuns !== undefined) {
    this.runs = this.totalRuns;
  } else if (this.totalRuns === undefined && this.runs !== undefined) {
    this.totalRuns = this.runs;
  }

  if (this.isLegal === undefined && this.isLegalDelivery !== undefined) {
    this.isLegal = this.isLegalDelivery;
  } else if (this.isLegalDelivery === undefined && this.isLegal !== undefined) {
    this.isLegalDelivery = this.isLegal;
  }

  if (this.wicket === undefined && this.isWicket !== undefined) {
    this.wicket = this.isWicket;
  } else if (this.isWicket === undefined && this.wicket !== undefined) {
    this.isWicket = this.wicket;
  }

  next();
});

ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });
ballSchema.index({ matchId: 1, innings: 1, over: 1 });

const Ball = mongoose.model('Ball', ballSchema);

export default Ball;
