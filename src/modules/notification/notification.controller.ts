import { Request, Router } from "express";
import {
  authenticationMiddleware as authentication,
  responseFormatter,
  validationMiddleware as validation,
} from "../../middleware";
import { notificationIdSchema } from "../../schemas";
import notificationService from "./notification.service";

const router = Router({ strict: true, caseSensitive: true });

// Get User Notifications
router.get(
  "/",
  authentication(),
  responseFormatter(async (req: Request) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const result = await notificationService.getUserNotifications({
      user: req.user!,
      page,
      limit,
    });
    return {
      data: result.data,
      extra: { ...result.meta, unseenCount: result.unseenCount },
    };
  }),
);

// Mark All Notifications as Seen
router.patch(
  "/seen",
  authentication(),
  responseFormatter(async (req: Request) => {
    const result = await notificationService.markAllNotificationsSeen(
      req.user!,
    );
    return {
      message: "All notifications marked as seen",
      data: { updatedCount: result.modifiedCount },
    };
  }),
);

// Mark a Notification as Seen
router.patch(
  "/:notificationId/seen",
  authentication(),
  validation(notificationIdSchema),
  responseFormatter(async (req: Request) => {
    const notification = await notificationService.markNotificationSeen(
      req.validated!.params.notificationId,
      req.user!,
    );
    return {
      message: "Notification marked as seen",
      data: notification,
    };
  }),
);

router.delete(
  "/:notificationId",
  authentication(),
  validation(notificationIdSchema),
  responseFormatter(async (req: Request) => {
    await notificationService.deleteNotification(
      req.validated!.params.notificationId,
      req.user!,
    );
    return { message: "Notification deleted successfully" };
  }),
);

export default router;
