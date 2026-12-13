"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationRepository = void 0;
const models_1 = require("../../DB/models");
const base_repository_1 = require("./base.repository");
class NotificationRepository extends base_repository_1.DBRepository {
    constructor() {
        super(models_1.NotificationModel);
    }
    async countUnseen({ recipientId }) {
        return await this.countDocuments({
            recipientId,
            isSeen: false,
        });
    }
    async deleteForTargets({ targetIds }) {
        if (targetIds.length === 0)
            return;
        await this.deleteMany({
            filter: {
                targetId: { $in: targetIds },
            },
        });
    }
}
exports.NotificationRepository = NotificationRepository;
