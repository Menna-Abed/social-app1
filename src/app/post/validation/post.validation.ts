import {z} from "zod";

const content = z.string().trim().min(1).max(200);

export const createPostSchema = z.strictObject({
    content,
    allowsComments: z.boolean().optional(),
});

export const updatePostSchema = z.strictObject({
    content: content.optional(),
    allowsComments: z.boolean().optional(),
}).refine(
    (data) => {
        return !!(data.content || data.allowsComments);
    },
    {
        message: 'At least one field (content, allowsComments) is required',
    });