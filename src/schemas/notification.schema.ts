import { z } from "zod";
import { LanguageEnum } from "../common";
import { generalValidationFields } from "../common/validation";

export const notificationIdSchema = (lang: LanguageEnum) =>
  z.object({
    params: z.object({
      notificationId: generalValidationFields.mongooId(lang),
    }),
  });
