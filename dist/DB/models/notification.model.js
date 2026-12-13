"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationModel = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const notificationSchema = new mongoose_1.default.Schema({
    notificationId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        default: () => new mongoose_1.default.Types.ObjectId(),
        required: true,
        unique: true,
    },
    recipientId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "users",
        required: true,
        index: true,
    },
    senderId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "users",
        required: true,
        index: true,
    },
    type: {
        type: String,
        required: true,
        trim: true,
    },
    targetId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        required: true,
    },
    isSeen: {
        type: Boolean,
        required: true,
        default: false,
        index: true,
    },
}, {
    timestamps: true,
    strict: true,
    autoIndex: true,
});
exports.NotificationModel = mongoose_1.default.models.notifications ||
    mongoose_1.default.model("notifications", notificationSchema);
