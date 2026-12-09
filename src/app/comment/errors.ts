import {AppError} from "../../lib/error/error";

export const commentNotFound =
    new AppError('Comment Not Found.', 404);// 404
export const notCommentOwner =
    new AppError('You are not allowed to modify this comment.', 403);// 403
export const notAllowedToDeleteComment =
    new AppError('Only the comment owner or the post owner can delete this comment.', 403);// 403
export const commentsDisabled =
    new AppError('Comments are disabled for this post.', 403);// 403
export const invalidParentComment =
    new AppError('Invalid parent comment.', 400);// 400