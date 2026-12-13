"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middleware_1 = require("../../middleware");
const schemas_1 = require("../../schemas");
const notification_service_1 = __importDefault(require("./notification.service"));
const router = (0, express_1.Router)({ strict: true, caseSensitive: true });
router.get("/", (0, middleware_1.authenticationMiddleware)(), (0, middleware_1.responseFormatter)(async (req) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const result = await notification_service_1.default.getUserNotifications({
        user: req.user,
        page,
        limit,
    });
    return {
        data: result.data,
        extra: { ...result.meta, unseenCount: result.unseenCount },
    };
}));
router.patch("/seen", (0, middleware_1.authenticationMiddleware)(), (0, middleware_1.responseFormatter)(async (req) => {
    const result = await notification_service_1.default.markAllNotificationsSeen(req.user);
    return {
        message: "All notifications marked as seen",
        data: { updatedCount: result.modifiedCount },
    };
}));
router.patch("/:notificationId/seen", (0, middleware_1.authenticationMiddleware)(), (0, middleware_1.validationMiddleware)(schemas_1.notificationIdSchema), (0, middleware_1.responseFormatter)(async (req) => {
    const notification = await notification_service_1.default.markNotificationSeen(req.validated.params.notificationId, req.user);
    return {
        message: "Notification marked as seen",
        data: notification,
    };
}));
router.delete("/:notificationId", (0, middleware_1.authenticationMiddleware)(), (0, middleware_1.validationMiddleware)(schemas_1.notificationIdSchema), (0, middleware_1.responseFormatter)(async (req) => {
    await notification_service_1.default.deleteNotification(req.validated.params.notificationId, req.user);
    return { message: "Notification deleted successfully" };
}));
exports.default = router;
