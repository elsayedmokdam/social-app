"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationService = exports.NotificationService = void 0;
const app_1 = require("firebase-admin/app");
const messaging_1 = require("firebase-admin/messaging");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const cache_service_1 = require("./cache.service");
class NotificationService {
    client;
    cacheService;
    constructor() {
        this.client = (0, app_1.getApps)().length
            ? (0, app_1.getApp)()
            : (0, app_1.initializeApp)({
                credential: (0, app_1.cert)(JSON.parse((0, node_fs_1.readFileSync)((0, node_path_1.resolve)("./src/config/social-app-c15c4-firebase-adminsdk-fbsvc-4ff64755e7.json"), "utf-8"))),
            });
        this.cacheService = cache_service_1.cacheService;
    }
    async sendNotification({ token, notification, }) {
        return await (0, messaging_1.getMessaging)(this.client).send({
            token,
            notification,
        });
    }
    async sendNotifications({ tokens, notification, }) {
        return await Promise.allSettled(tokens.map((token) => this.sendNotification({ token, notification })));
    }
    fcmKey({ userId }) {
        return `user:FCM:${userId.toString()}`;
    }
    async addFCM({ userId, fcmToken }) {
        return await this.cacheService.sAdd({
            key: this.fcmKey({ userId }),
            value: fcmToken,
        });
    }
    async removeFCM({ userId, fcmToken, }) {
        return await this.cacheService.sRem({
            key: this.fcmKey({ userId }),
            value: fcmToken,
        });
    }
    async getFCMs({ userId }) {
        return await this.cacheService.sMembers({ key: this.fcmKey({ userId }) });
    }
    async hasFCMs({ userId }) {
        return ((await this.cacheService.sCard({ key: this.fcmKey({ userId }) })) > 0);
    }
    async removeFCMUser({ userId }) {
        return await this.cacheService.del({ key: this.fcmKey({ userId }) });
    }
}
exports.NotificationService = NotificationService;
exports.notificationService = new NotificationService();
