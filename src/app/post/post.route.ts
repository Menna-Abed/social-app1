import {Router} from "express";
import container from "../../lib/di/container";
import {TOKENS} from "../../lib/di/tokens";
import {PostController} from "./controller/post.controller";
import {authGuard} from "../../lib/auth/authGuard";
import {validate} from "../../lib/validation/validate";
import {withCache} from "../../lib/cache/withCache";
import {createPostSchema, updatePostSchema} from "./validation/post.validation";

const postController = container.resolve<PostController>(TOKENS.PostController);

export const postRouter = Router();

// all post endpoints require an authenticated user
postRouter.use(authGuard);

postRouter.post('/', validate(createPostSchema), postController.create);
postRouter.get('/', postController.getAll);
postRouter.get('/user/:userId', postController.getByUser);
postRouter.get('/:id', withCache(300), postController.getOne);
postRouter.patch('/:id', validate(updatePostSchema), postController.update);
postRouter.delete('/:id', postController.remove);