import mongoose from 'mongoose';

const chatSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      trim: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    role: {
      type: String,
      enum: ['fan', 'admin'],
      default: 'fan',
    },
    message: {
      type: String,
      required: [true, 'Chat message cannot be empty.'],
      trim: true,
      minlength: 1,
      maxlength: 300,
    },
    moderationStatus: {
      type: String,
      enum: ['approved'],
      default: 'approved',
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        ret.text = ret.message;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

chatSchema.index({ matchId: 1, createdAt: -1 });

const Chat = mongoose.model('Chat', chatSchema);

export default Chat;
