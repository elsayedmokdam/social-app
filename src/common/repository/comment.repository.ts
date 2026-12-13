import { CommentModel } from "../../DB/models";
import { IComment } from "../interface";
import { MongoDBId } from "../types";
import { DBRepository } from "./base.repository";

export class CommentRepository extends DBRepository<IComment> {
  constructor() {
    super(CommentModel);
  }

  // Get all comments by postId, only return _id field.
  async findAllByPostId({ postId }: { postId: MongoDBId }) {
    return await this.find({
      filter: { postId },
      projection: { _id: 1 },
    });

    /* return await CommentModel.find()
      .where("postId")
      .equals(postId)
      .select("_id")
      .exec(); */
  }

  // Get Replies Of a Comment by postId and parentIds
  async findByParentIds({
    postId,
    parentIds,
  }: {
    postId: MongoDBId;
    parentIds: MongoDBId[];
  }) {
    if (parentIds.length === 0) return [];

    return await this.aggregate([
      {
        $match: {
          postId,
          parentId: { $in: parentIds },
        },
      },
      {
        $sort: { createdAt: 1 },
      },
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "user",
        },
      },
      {
        $unwind: {
          path: "$user",
        },
      },
    ]);

    /* return await this.find({
      filter: {
        postId,
        parentId: { $in: parentIds },
      },
      options: {
        sort: { createdAt: 1 },
        populate: {
          path: "userId",
          select: "firstName lastName image",
        },
      },
    }); */

    /* return await CommentModel.find()
      .where("postId")
      .equals(postId)
      .where("parentId")
      .in(parentIds)
      .sort({ createdAt: 1 })
      .populate({ path: "userId", select: "firstName lastName image" })
      .exec(); */
  }
}
