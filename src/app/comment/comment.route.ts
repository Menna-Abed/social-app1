import {Router} from "express";
import container from "../../lib/di/container";
import {TOKENS} from "../../lib/di/tokens";
import {CommentController} from "./controller/comment.controller";
import {authGuard} from "../../lib/auth/authGuard";
import {validate} from "../../lib/validation/validate";
import {createCommentSchema, updateCommentSchema} from "./validation/comment.validation";

const commentController = container.resolve<CommentController>(TOKENS.CommentController);
export const commentRouter = Router();

commentRouter.use(authGuard);

commentRouter.post('/', validate(createCommentSchema), commentController.create);
commentRouter.get('/post/:postId', commentController.getByPost);
commentRouter.get('/:id/replies', commentController.getReplies);
commentRouter.get('/:id', commentController.getOne);
commentRouter.patch('/:id', validate(updateCommentSchema), commentController.update);
commentRouter.delete('/:id', commentController.remove);