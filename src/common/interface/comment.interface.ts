import mongoose from "mongoose";

export interface IComment {
  postId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  parentId?: mongoose.Types.ObjectId | null;
  content: string;
  createdAt?: Date;
  updatedAt?: Date;
}
