"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserNotificationService = void 0;
const common_1 = require("../../common");
const repository_1 = require("../../common/repository");
const utils_1 = require("../../common/utils");
class UserNotificationService {
    notificationRepository = new repository_1.NotificationRepository();
    async getUserNotifications({ user, page = 1, limit = 10, }) {
        const [result, unseenCount] = await Promise.all([
            this.notificationRepository.find({
                filter: { recipientId: user._id },
                options: {
                    page,
                    limit,
                    sort: { createdAt: -1 },
                    populate: [{ path: "senderId", select: "firstName lastName image" }],
                },
            }),
            this.notificationRepository.countUnseen({ recipientId: user._id }),
        ]);
        return { ...result, unseenCount };
    }
    async markNotificationSeen(notificationId, user) {
        const notification = await this.notificationRepository.findOneAndUpdate({
            filter: {
                notificationId: (0, utils_1.toObjectId)(notificationId),
                recipientId: user._id,
            },
            update: { isSeen: true },
        });
        if (!notification)
            throw new common_1.NotFoundException("Notification not found");
        return notification;
    }
    async markAllNotificationsSeen(user) {
        return await this.notificationRepository.updateMany({
            filter: {
                recipientId: user._id,
                isSeen: false,
            },
            update: { isSeen: true },
        });
    }
    async deleteNotification(notificationId, user) {
        const notification = await this.notificationRepository.findOneAndDelete({
            filter: {
                notificationId: (0, utils_1.toObjectId)(notificationId),
                recipientId: user._id,
            },
        });
        if (!notification)
            throw new common_1.NotFoundException("Notification not found");
        return notification;
    }
}
exports.UserNotificationService = UserNotificationService;
exports.default = new UserNotificationService();
