"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommentService = void 0;
const repository_1 = require("../../common/repository");
const common_1 = require("../../common");
const utils_1 = require("../../common/utils");
class CommentService {
    commentRepository = new repository_1.CommentRepository();
    postRepository = new repository_1.PostRepository();
    notificationRepository = new repository_1.NotificationRepository();
    async getCommentAndReplyIds(comment) {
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
                if (unrepeatedIds.has(value))
                    return false;
                unrepeatedIds.add(value);
                return true;
            });
            ids.push(...newIds);
            parentIds = newIds;
        }
        return ids;
    }
    async createComment(user, { postId, content, parentId, }) {
        const post = await this.postRepository.findById({
            id: (0, utils_1.toObjectId)(postId),
        });
        if (!post)
            throw new common_1.NotFoundException("Post not found");
        const parent = parentId
            ? await this.commentRepository.findById({ id: (0, utils_1.toObjectId)(parentId) })
            : null;
        if (parentId && (!parent || String(parent.postId) !== String(post._id))) {
            throw new common_1.NotFoundException("Parent comment not found on this post");
        }
        const comment = await this.commentRepository.createOne({
            data: {
                postId: post._id,
                userId: user._id,
                content,
                parentId: parent?._id ?? null,
            },
        });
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
    async getPostComments(postId) {
        const post = await this.postRepository.findById({
            id: (0, utils_1.toObjectId)(postId),
        });
        if (!post)
            throw new common_1.NotFoundException("Post not found");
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
        const roots = result.map((comment) => Object.assign(comment, { replies: [] }));
        let parents = roots;
        while (parents.length > 0) {
            const replies = await this.commentRepository.findByParentIds({
                postId: post._id,
                parentIds: parents.map((comment) => comment._id),
            });
            const parentMap = new Map(parents.map((comment) => [String(comment._id), comment]));
            const replyNodes = replies.map((reply) => Object.assign(reply.toObject(), { replies: [] }));
            for (const reply of replyNodes) {
                if (reply.parentId) {
                    parentMap.get(String(reply.parentId))?.replies.push(reply);
                }
            }
            parents = replyNodes;
        }
        return {
            ...result,
            data: roots,
        };
    }
    async getComment(commentId) {
        const comment = await this.commentRepository.findById({
            id: (0, utils_1.toObjectId)(commentId),
            options: {
                populate: [{ path: "userId", select: "firstName lastName image" }],
            },
        });
        if (!comment)
            throw new common_1.NotFoundException("Comment not found");
        const { userId, ...data } = comment.toObject();
        return {
            ...data,
            user: userId,
        };
    }
    async updateComment(commentId, user, content) {
        const comment = await this.commentRepository.findById({
            id: (0, utils_1.toObjectId)(commentId),
        });
        if (!comment)
            throw new common_1.NotFoundException("Comment not found");
        if (String(comment.userId) !== String(user._id)) {
            throw new common_1.ForbiddenException("Only the comment owner can update this comment");
        }
        return await this.commentRepository.findByIdAndUpdate({
            id: comment._id,
            update: { content },
        });
    }
    async deleteComment(commentId, user) {
        const comment = await this.commentRepository.findById({
            id: (0, utils_1.toObjectId)(commentId),
        });
        if (!comment)
            throw new common_1.NotFoundException("Comment not found");
        const post = await this.postRepository.findById({
            id: comment.postId,
        });
        const isCommentOwner = String(comment.userId) === String(user._id);
        const isPostOwner = post ? String(post.userId) === String(user._id) : false;
        if (!isCommentOwner && !isPostOwner) {
            throw new common_1.ForbiddenException("Only the comment owner or post owner can delete this comment");
        }
        const commentIds = await this.getCommentAndReplyIds(comment);
        await this.notificationRepository.deleteForTargets({
            targetIds: commentIds,
        });
        await this.commentRepository.deleteMany({
            filter: { _id: { $in: commentIds } },
        });
        return comment;
    }
}
exports.CommentService = CommentService;
exports.default = new CommentService();
