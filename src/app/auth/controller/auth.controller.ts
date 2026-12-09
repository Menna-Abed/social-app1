import {NextFunction, Request, Response} from "express";
import {AuthService} from "../service/auth.service";
import {inject, injectable} from "tsyringe";
import {TOKENS} from "../../../lib/di/tokens";
import {setCookies} from "../utils";


@injectable()
export class AuthController {


    constructor(@inject(TOKENS.AuthService) private readonly authService: AuthService) {
    }

    register = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const user = await this.authService.register(req.body);
            res.status(201).json({message: 'User created successfully', success: true, data: user});
        } catch (error) {
            next(error);
        }
    }

    login = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const {email, password, fcmToken} = req.body;
            const {accessToken, refreshToken} = await this.authService.login({email, password, fcmToken});
            setCookies(res, accessToken, refreshToken);
            res.json({message: 'User logged-in successfully', success: true});

        } catch (error) {
            next(error);
        }
    }
}