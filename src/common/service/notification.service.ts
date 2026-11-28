import { App, cert, getApp, getApps, initializeApp } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { MongoDBId } from "../types";
import { cacheService, CacheService } from "./cache.service";

export class NotificationService {
  private client: App;
  private cacheService: CacheService;

  constructor() {
    this.client = getApps().length
      ? getApp()
      : initializeApp({
          credential: cert(
            JSON.parse(
              readFileSync(
                resolve(
                  "./src/config/social-app-c15c4-firebase-adminsdk-fbsvc-4ff64755e7.json",
                ),
                "utf-8",
              ),
            ),
          ),
        });
    this.cacheService = cacheService;
  }

  // --------- Send Notification ----------
  async sendNotification({
    token,
    notification,
  }: {
    token: string;
    notification: {
      title: string;
      body: string;
      imageUrl?: string;
    };
  }) {
    return await getMessaging(this.client).send({
      token,
      notification,
    });
  }

  // --------- Send Notifications ----------
  async sendNotifications({
    tokens,
    notification,
  }: {
    tokens: string[];
    notification: {
      title: string;
      body: string;
      imageUrl?: string;
    };
  }) {
    return await Promise.allSettled(
      tokens.map((token) => this.sendNotification({ token, notification })),
    );
  }

  // --------- FCM Management ----------
  fcmKey({ userId }: { userId: MongoDBId }) {
    return `user:FCM:${userId.toString()}`;
  }

  async addFCM({ userId, fcmToken }: { userId: MongoDBId; fcmToken: string }) {
    return await this.cacheService.sAdd({
      key: this.fcmKey({ userId }),
      value: fcmToken,
    });
  }

  async removeFCM({
    userId,
    fcmToken,
  }: {
    userId: MongoDBId;
    fcmToken: string;
  }) {
    return await this.cacheService.sRem({
      key: this.fcmKey({ userId }),
      value: fcmToken,
    });
  }

  async getFCMs({ userId }: { userId: MongoDBId }) {
    return await this.cacheService.sMembers({ key: this.fcmKey({ userId }) });
  }

  async hasFCMs({ userId }: { userId: MongoDBId }) {
    return (
      (await this.cacheService.sCard({ key: this.fcmKey({ userId }) })) > 0
    );
  }

  async removeFCMUser({ userId }: { userId: MongoDBId }) {
    return await this.cacheService.del({ key: this.fcmKey({ userId }) });
  }
}

export const notificationService = new NotificationService();
