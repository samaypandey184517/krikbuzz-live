import mongoose from 'mongoose';

const batterEntrySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    runs: { type: Number, default: 0, min: 0 },
    balls: { type: Number, default: 0, min: 0 },
    fours: { type: Number, default: 0, min: 0 },
    sixes: { type: Number, default: 0, min: 0 },
    isOut: { type: Boolean, default: false },
    dismissal: { type: String, default: '' },
  },
  { _id: false }
);

const bowlerEntrySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    legalBalls: { type: Number, default: 0, min: 0 },
    maidens: { type: Number, default: 0, min: 0 },
    runs: { type: Number, default: 0, min: 0 },
    wickets: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const inningsSchema = new mongoose.Schema(
  {
    inningsNumber: { type: Number, required: true, enum: [1, 2] },
    battingTeam: { type: String, required: true, trim: true },
    bowlingTeam: { type: String, required: true, trim: true },
    runs: { type: Number, default: 0, min: 0 },
    wickets: { type: Number, default: 0, min: 0, max: 10 },
    legalBalls: { type: Number, default: 0, min: 0 },
    extras: {
      total: { type: Number, default: 0, min: 0 },
      wides: { type: Number, default: 0, min: 0 },
      noBalls: { type: Number, default: 0, min: 0 },
      byes: { type: Number, default: 0, min: 0 },
      legByes: { type: Number, default: 0, min: 0 },
    },
    striker: { type: batterEntrySchema, default: null },
    nonStriker: { type: batterEntrySchema, default: null },
    currentBowler: { type: bowlerEntrySchema, default: null },
    nextBatterIndex: { type: Number, default: 2, min: 0 },
    nextBowlerIndex: { type: Number, default: 1, min: 0 },
    battingCard: { type: [batterEntrySchema], default: [] },
    bowlingCard: { type: [bowlerEntrySchema], default: [] },
    fallOfWickets: {
      type: [
        {
          wicketNumber: Number,
          runs: Number,
          legalBalls: Number,
          batter: String,
        },
      ],
      default: [],
    },
    completedOvers: {
      type: [
        {
          overNumber: Number,
          runs: Number,
          wickets: Number,
          hasBoundary: Boolean,
          summary: [String],
        },
      ],
      default: [],
    },
    currentOver: {
      overNumber: { type: Number, default: 0 },
      runs: { type: Number, default: 0 },
      wickets: { type: Number, default: 0 },
      hasBoundary: { type: Boolean, default: false },
      summary: { type: [String], default: [] },
    },
  },
  { _id: false }
);

const teamSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    shortName: { type: String, required: true, trim: true, uppercase: true, maxlength: 6 },
    players: { type: [String], default: [] },
    bowlers: { type: [String], default: [] },
  },
  { _id: false }
);

const matchSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
      sparse: true,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
    title: {
      type: String,
      required: [true, 'Match title is required.'],
      trim: true,
      maxlength: 160,
    },
    format: {
      type: String,
      enum: ['T20', 'T10', 'ODI', 'CUSTOM'],
      default: 'T20',
    },
    totalOvers: {
      type: Number,
      required: true,
      min: 1,
      max: 50,
      default: 20,
    },
    venue: {
      type: String,
      required: [true, 'Venue is required.'],
      trim: true,
      maxlength: 160,
    },
    status: {
      type: String,
      enum: ['scheduled', 'live', 'innings_break', 'paused', 'completed'],
      default: 'scheduled',
    },
    teams: {
      home: { type: teamSchema, required: true },
      away: { type: teamSchema, required: true },
    },
    toss: {
      winner: { type: String, default: null },
      decision: { type: String, enum: ['bat', 'bowl', null], default: null },
    },
    currentInnings: {
      type: Number,
      enum: [1, 2],
      default: 1,
    },
    latestSeq: {
      type: Number,
      default: 0,
      min: 0,
    },
    matchCycle: {
      type: Number,
      default: 1,
      min: 1,
    },
    target: {
      type: Number,
      default: null,
      min: 1,
    },
    result: {
      type: String,
      default: null,
    },
    innings: {
      type: [inningsSchema],
      default: [],
    },
    simulator: {
      active: { type: Boolean, default: false },
      intervalMs: { type: Number, default: 3000, min: 50 },
      seed: { type: String, default: null },
      lastTickAt: { type: Date, default: null },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret.slug || String(ret._id);
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

matchSchema.index({ status: 1, createdAt: -1 });

const Match = mongoose.model('Match', matchSchema);

export default Match;
