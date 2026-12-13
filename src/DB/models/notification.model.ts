import mongoose from "mongoose";
import { INotification } from "../../common";

const notificationSchema = new mongoose.Schema<INotification>(
  {
    notificationId: {
      type: mongoose.Schema.Types.ObjectId,
      default: () => new mongoose.Types.ObjectId(),
      required: true,
      unique: true,
    },

    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: true,
      index: true,
    },

    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: true,
      index: true,
    },

    type: {
      type: String,
      required: true,
      trim: true,
    },

    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    isSeen: {
      type: Boolean,
      required: true,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
    strict: true,
    autoIndex: true,
  },
);

export const NotificationModel =
  mongoose.models.notifications ||
  mongoose.model<INotification>("notifications", notificationSchema);

export type HNotification = mongoose.HydratedDocument<INotification>;
