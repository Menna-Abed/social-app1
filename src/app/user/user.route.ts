import {Router} from "express";
import {multerUploadSingle} from "../../lib/media/multer";
import container from "../../lib/di/container";
import {TOKENS} from "../../lib/di/tokens";
import {UserController} from "./controller/user.controller";
import {authGuard} from "../../lib/auth/authGuard";

const userController = container.resolve<UserController>(TOKENS.UserController);

export const userRouter = Router();
userRouter.post('/upload-profile-pic', multerUploadSingle('pp'), userController.uploadProfilePicture)
userRouter.post('/get-presigned-url', userController.generatePresignedUrl);
userRouter.delete('/delete-profile-pic', userController.deleteProfilePic);
userRouter.post('/create-friend-request', authGuard, userController.createFriendRequest);
userRouter.post('/accept-friend-request/:requestId', authGuard, userController.acceptRequest);
userRouter.post('/decline-friend-request/:requestId', authGuard, userController.declineRequest);
userRouter.post('/block-user', authGuard, userController.blockUser);