import {z} from "zod";
import {objectIdSchema} from "../../../lib/validation/validate";

const content = z.string().trim().min(1).max(200);

export const createCommentSchema = z.strictObject({
    postId: objectIdSchema,
    content,
    parentId: objectIdSchema.optional(),
});

export const updateCommentSchema = z.strictObject({
    content,
});