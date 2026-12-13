import { NotificationModel } from "../../DB/models";
import { INotification } from "../interface";
import { MongoDBId } from "../types";
import { DBRepository } from "./base.repository";

export class NotificationRepository extends DBRepository<INotification> {
  constructor() {
    super(NotificationModel);
  }

  async countUnseen({ recipientId }: { recipientId: MongoDBId }) {
    return await this.countDocuments({
      recipientId,
      isSeen: false,
    });
  }

  async deleteForTargets({ targetIds }: { targetIds: MongoDBId[] }) {
    if (targetIds.length === 0) return;
    await this.deleteMany({
      filter: {
        targetId: { $in: targetIds },
      },
    });
  }
}
