import {Router} from "express";
import container from "../../lib/di/container";
import {TOKENS} from "../../lib/di/tokens";
import {AuthController} from "./controller/auth.controller";

const authController = container.resolve<AuthController>(TOKENS.AuthController);

export const authRouter = Router();
authRouter.post('/register', authController.register);
authRouter.post('/login', authController.login);