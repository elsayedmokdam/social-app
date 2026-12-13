import { NotFoundException } from "../../common";
import { NotificationRepository } from "../../common/repository";
import { HUser } from "../../DB/models";
import { toObjectId } from "../../common/utils";

export class UserNotificationService {
  private readonly notificationRepository = new NotificationRepository();

  async getUserNotifications({
    user,
    page = 1,
    limit = 10,
  }: {
    user: HUser;
    page?: number;
    limit?: number;
  }) {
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

  async markNotificationSeen(notificationId: string, user: HUser) {
    const notification = await this.notificationRepository.findOneAndUpdate({
      filter: {
        notificationId: toObjectId(notificationId),
        recipientId: user._id,
      },
      update: { isSeen: true },
    });
    if (!notification) throw new NotFoundException("Notification not found");
    return notification;
  }

  async markAllNotificationsSeen(user: HUser) {
    return await this.notificationRepository.updateMany({
      filter: {
        recipientId: user._id,
        isSeen: false,
      },
      update: { isSeen: true },
    });
  }

  async deleteNotification(notificationId: string, user: HUser) {
    const notification = await this.notificationRepository.findOneAndDelete({
      filter: {
        notificationId: toObjectId(notificationId),
        recipientId: user._id,
      },
    });
    if (!notification) throw new NotFoundException("Notification not found");
    return notification;
  }
}

export default new UserNotificationService();
