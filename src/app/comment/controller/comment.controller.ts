import {NextFunction, Request, Response} from "express";
import {inject, injectable} from "tsyringe";
import {TOKENS} from "../../../lib/di/tokens";
import {CommentService} from "../service/comment.service";
import {CreateCommentDto, PaginationDto, UpdateCommentDto} from "../dto/comment.dto";
import {AppError} from "../../../lib/error/error";

const MAX_LIMIT = 50;

@injectable()
export class CommentController {
    constructor(@inject(TOKENS.CommentService) private readonly commentService: CommentService) {
    }

    create = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const comment = await this.commentService.createComment(this.getUserId(req), req.body as CreateCommentDto);
            res.status(201).json({message: "comment created", success: true, data: {comment}});
        } catch (error) {
            next(error);
        }
    }

    getByPost = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const data = await this.commentService.getPostComments(req.params.postId as string, this.getPagination(req));
            res.json({message: "OK", success: true, data});
        } catch (error) {
            next(error);
        }
    }

    getReplies = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const data = await this.commentService.getReplies(req.params.id as string, this.getPagination(req));
            res.json({message: "OK", success: true, data});
        } catch (error) {
            next(error);
        }
    }

    getOne = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const comment = await this.commentService.getCommentById(req.params.id as string);
            res.json({message: "OK", success: true, data: {comment}});
        } catch (error) {
            next(error);
        }
    }

    update = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const comment = await this.commentService.updateComment(req.params.id as string, this.getUserId(req), req.body as UpdateCommentDto);
            res.json({message: "comment updated", success: true, data: {comment}});
        } catch (error) {
            next(error);
        }
    }

    remove = async (req: Request, res: Response, next: NextFunction) => {
        try {
            await this.commentService.deleteComment(req.params.id as string, this.getUserId(req));
            res.json({message: "comment deleted", success: true});
        } catch (error) {
            next(error);
        }
    }

    // JWT payload is signed as {sub, userName} in auth.service
    private getUserId(req: Request): string {
        const userId = req.user?.sub;
        if (!userId) throw new AppError('Unauthorized', 401);
        return userId;
    }

    // no query validation by design: parse + clamp here
    private getPagination(req: Request): PaginationDto {
        const page = Math.max(1, Math.floor(Number(req.query.page)) || 1);
        const limit = Math.min(MAX_LIMIT, Math.max(1, Math.floor(Number(req.query.limit)) || 10));
        return {page, limit};
    }
}