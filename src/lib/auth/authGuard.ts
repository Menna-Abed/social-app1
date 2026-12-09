import {AppError} from "../error/error";
import jwt, {JwtPayload} from "jsonwebtoken";
import {env} from "../config/env";
import {NextFunction, Request, Response} from "express";

export const graphQlAuthGuard = (context: any) => {
    const authorization = context.headers.authorization;
    if (!authorization) throw new AppError("Authorization required", 403);
    const token = authorization.split(' ')[1];
    if (!token) throw new AppError('Token required', 403);

    const payload = jwt.verify(token, env.jwt.accessSecret) as JwtPayload;
    return payload;
}
export function authGuard(req: Request, res: Response, next: NextFunction) {
    try {
        // logic of check token
        const token = req.cookies?.access_token;
        if (!token) throw new AppError('no token provided', 401);
        req.user = jwt.verify(token, env.jwt.accessSecret) as JwtPayload;
        next();
    } catch (error) {
        next(error);
    }
}