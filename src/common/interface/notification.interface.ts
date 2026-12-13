import mongoose from "mongoose";

export interface INotification {
  notificationId: mongoose.Types.ObjectId;
  recipientId: mongoose.Types.ObjectId;
  senderId: mongoose.Types.ObjectId;
  type: string;
  targetId: mongoose.Types.ObjectId;
  isSeen: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
