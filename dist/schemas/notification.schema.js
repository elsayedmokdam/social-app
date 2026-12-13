"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationIdSchema = void 0;
const zod_1 = require("zod");
const validation_1 = require("../common/validation");
const notificationIdSchema = (lang) => zod_1.z.object({
    params: zod_1.z.object({
        notificationId: validation_1.generalValidationFields.mongooId(lang),
    }),
});
exports.notificationIdSchema = notificationIdSchema;
