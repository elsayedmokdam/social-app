import {
  CommentRepository,
  NotificationRepository,
  PostRepository,
} from "../../common/repository";
import { ForbiddenException, IComment, NotFoundException } from "../../common";
import { HComment, HUser } from "../../DB/models";
import { toObjectId } from "../../common/utils";

type CommentThread = ReturnType<HComment["toObject"]> &
  Pick<IComment, "parentId"> & {
    replies: CommentThread[];
  };

export class CommentService {
  private readonly commentRepository = new CommentRepository();
  private readonly postRepository = new PostRepository();
  private readonly notificationRepository = new NotificationRepository();
  // ----------- GET COMMENT AND REPLIES -----------
  private async getCommentAndReplyIds(comment: HComment) {
    const ids = [comment._id];
    const unrepeatedIds = new Set([String(comment._id)]);
    let parentIds = [comment._id];

    while (parentIds.length > 0) {
      const replies = await this.commentRepository.findByParentIds({
        postId: comment.postId,
        parentIds,
      });

      const newIds = replies
        .map((reply) => reply._id)
        .filter((id) => {
          const value = String(id);
          if (unrepeatedIds.has(value)) return false;
          unrepeatedIds.add(value);
          return true;
        });
      ids.push(...newIds);
      // Update parentIds to the newIds for the next iteration
      parentIds = newIds;
    }
    return ids;
  }
  // ------------ CREATE COMMENT ------------
  async createComment(
    user: HUser,
    {
      postId,
      content,
      parentId,
    }: { postId: string; content: string; parentId?: string },
  ): Promise<HComment> {
    const post = await this.postRepository.findById({
      id: toObjectId(postId),
    });
    if (!post) throw new NotFoundException("Post not found");

    // If parentId is provided, check if the parent comment exists and belongs to the same post
    const parent = parentId
      ? await this.commentRepository.findById({ id: toObjectId(parentId) })
      : null;
    if (parentId && (!parent || String(parent.postId) !== String(post._id))) {
      throw new NotFoundException("Parent comment not found on this post");
    }

    // Create the comment
    const comment = await this.commentRepository.createOne({
      data: {
        postId: post._id,
        userId: user._id,
        content,
        parentId: parent?._id ?? null,
      },
    });

    // Handle notification for the comment or reply
    const recipientId = parent?.userId ?? post.userId;
    if (String(recipientId) !== String(user._id)) {
      await this.notificationRepository.createOne({
        data: {
          recipientId,
          senderId: user._id,
          type: parent ? "reply" : "comment",
          targetId: comment._id,
          isSeen: false,
        },
      });
    }
    return comment;
  }
  // ------- GET COMMENTS FOR A POST ---------
  async getPostComments(postId: string) {
    const post = await this.postRepository.findById({
      id: toObjectId(postId),
    });
    if (!post) throw new NotFoundException("Post not found");

    const result = await this.commentRepository.aggregate([
      {
        $match: {
          postId: post._id,
          parentId: null,
        },
      },
      {
        $sort: { createdAt: -1 },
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
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          userId: 0,
          user: {
            password: 0,
            confirmPassword: 0,
            confirmEmail: 0,
            changeCredentialsTime: 0,
          },
        },
      },
    ]);

    //--------- Build the comment tree ---------
    // Handle Replies for each comment recursively
    const roots: CommentThread[] = result.map((comment) =>
      Object.assign(comment, { replies: [] as CommentThread[] }),
    );
    let parents = roots;
    while (parents.length > 0) {
      // Get All Replies For the Current Parent Comments
      const replies = await this.commentRepository.findByParentIds({
        postId: post._id,
        parentIds: parents.map((comment) => comment._id),
      });
      // Create a map (key: parentId, value: parentComment) for quick access
      const parentMap = new Map(
        parents.map((comment) => [String(comment._id), comment]),
      );
      // Prepare each reply to be attached to its parent comment, and initialize its replies array
      const replyNodes: CommentThread[] = replies.map((reply) =>
        Object.assign(reply.toObject(), { replies: [] as CommentThread[] }),
      );
      // Attach replies to their parent comments
      for (const reply of replyNodes) {
        if (reply.parentId) {
          parentMap.get(String(reply.parentId))?.replies.push(reply);
        }
      }
      // Update parents to the current level of replies for the next iteration
      // EX: iteration 1 => Parents (1,2,3) => Replies (4,5,6) => iteration 2 => Parents (4,5,6) => Replies (7,8,9).......
      parents = replyNodes;
    }

    return {
      ...result,
      data: roots,
    };
  }
  // ----------- GET SINGLE COMMENT -----------
  async getComment(commentId: string) {
    const comment = await this.commentRepository.findById({
      id: toObjectId(commentId),
      options: {
        populate: [{ path: "userId", select: "firstName lastName image" }],
      },
    });
    if (!comment) throw new NotFoundException("Comment not found");
    // Just to Format the response Shape
    const { userId, ...data } = comment.toObject();
    return {
      ...data,
      user: userId,
    };
  }
  // ---------- UPDATE COMMENT -----------
  async updateComment(commentId: string, user: HUser, content: string) {
    const comment = await this.commentRepository.findById({
      id: toObjectId(commentId),
    });
    if (!comment) throw new NotFoundException("Comment not found");
    if (String(comment.userId) !== String(user._id)) {
      throw new ForbiddenException(
        "Only the comment owner can update this comment",
      );
    }
    return await this.commentRepository.findByIdAndUpdate({
      id: comment._id,
      update: { content },
    });
  }
  // ---------- DELETE COMMENT -----------
  async deleteComment(commentId: string, user: HUser) {
    const comment = await this.commentRepository.findById({
      id: toObjectId(commentId),
    });
    if (!comment) throw new NotFoundException("Comment not found");

    const post = await this.postRepository.findById({
      id: comment.postId,
    });
    const isCommentOwner = String(comment.userId) === String(user._id);
    const isPostOwner = post ? String(post.userId) === String(user._id) : false;

    if (!isCommentOwner && !isPostOwner) {
      throw new ForbiddenException(
        "Only the comment owner or post owner can delete this comment",
      );
    }

    const commentIds = await this.getCommentAndReplyIds(comment);
    // Delete all notifications related to the comment and its replies
    await this.notificationRepository.deleteForTargets({
      targetIds: commentIds,
    });
    // Delete the comment and its replies
    await this.commentRepository.deleteMany({
      filter: { _id: { $in: commentIds } },
    });
    return comment;
  }
}

export default new CommentService();
