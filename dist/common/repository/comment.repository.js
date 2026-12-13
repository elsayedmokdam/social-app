"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommentRepository = void 0;
const models_1 = require("../../DB/models");
const base_repository_1 = require("./base.repository");
class CommentRepository extends base_repository_1.DBRepository {
    constructor() {
        super(models_1.CommentModel);
    }
    async findAllByPostId({ postId }) {
        return await this.find({
            filter: { postId },
            projection: { _id: 1 },
        });
    }
    async findByParentIds({ postId, parentIds, }) {
        if (parentIds.length === 0)
            return [];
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
    }
}
exports.CommentRepository = CommentRepository;
