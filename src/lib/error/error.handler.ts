import {AppError} from "./error";
import {NextFunction, Request, Response} from "express";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

function normalizeError(err: unknown): AppError | null {
    if (err instanceof AppError) return err;

    if (err instanceof jwt.TokenExpiredError) return new AppError('token expired', 401);
    if (err instanceof jwt.JsonWebTokenError) return new AppError('invalid token', 401);

    if (err instanceof mongoose.Error.CastError) return new AppError(`invalid ${err.path}`, 400);
    if (err instanceof mongoose.Error.ValidationError) {
        const message = Object.values(err.errors).map((e) => e.message).join(', ');
        return new AppError(message, 400);
    }
    if (typeof err === 'object' && err !== null && (err as { code?: number }).code === 11000) {
        return new AppError('duplicate value', 409);
    }

    const status = (err as { status?: number; statusCode?: number })?.status
        ?? (err as { statusCode?: number })?.statusCode;
    if ((err as { expose?: boolean })?.expose && typeof status === 'number' && status >= 400 && status < 500) {
        return new AppError((err as Error).message, status);
    }

    return null;
}

export function globalErrorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
    const appError = normalizeError(err);

    if (appError?.isOperational) {
        return res.status(appError.statusCode).json({
            message: appError.message,
            success: false,
        });
    }

    console.error(err);
    return res.status(500).json({
        message: 'Something went wrong', success: false,
    });
}