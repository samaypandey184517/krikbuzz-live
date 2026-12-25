import mongoose from 'mongoose';

const aiInteractionSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      trim: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    kind: {
      type: String,
      required: true,
      enum: ['commentary', 'ask_match', 'moderation'],
    },
    ballSeq: {
      type: Number,
      default: null,
    },
    question: {
      type: String,
      default: null,
      maxlength: 300,
    },
    answer: {
      type: String,
      required: true,
    },
    model: {
      type: String,
      default: 'gemini-3.5-flash-lite',
    },
    grounded: {
      type: Boolean,
      default: true,
    },
    status: {
      type: String,
      enum: ['ok', 'fallback', 'refused', 'rejected', 'error'],
      default: 'ok',
    },
    latencyMs: {
      type: Number,
      default: 0,
      min: 0,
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

aiInteractionSchema.index({ matchId: 1, kind: 1, createdAt: -1 });

const AiInteraction = mongoose.model('AiInteraction', aiInteractionSchema);

export default AiInteraction;
