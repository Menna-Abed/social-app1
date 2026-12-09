import {NextFunction, Request, Response} from "express";
import {inject, injectable} from "tsyringe";
import {TOKENS} from "../../../lib/di/tokens";
import {PostService} from "../service/post.service";
import {CreatePostDto, PaginationDto, UpdatePostDto} from "../dto/post.dto";
import {AppError} from "../../../lib/error/error";

@injectable()
export class PostController {
    constructor(@inject(TOKENS.PostService) private readonly postService: PostService) {
    }

    create = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const post = await this.postService.createPost(this.getUserId(req), req.body as CreatePostDto);
            res.status(201).json({message: "post created", success: true, data: {post}});
        } catch (error) {
            next(error);
        }
    }

    getAll = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const data = await this.postService.getPosts(res.locals.query as PaginationDto);
            res.json({message: "OK", success: true, data});
        } catch (error) {
            next(error);
        }
    }

    getByUser = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const data = await this.postService.getUserPosts(req.params.userId as string, res.locals.query as PaginationDto);
            res.json({message: "OK", success: true, data});
        } catch (error) {
            next(error);
        }
    }

    getOne = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const post = await this.postService.getPostById(req.params.id as string);
            res.json({message: "OK", success: true, data: {post}});
        } catch (error) {
            next(error);
        }
    }

    update = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const post = await this.postService.updatePost(req.params.id as string, this.getUserId(req), req.body as UpdatePostDto);
            res.json({message: "post updated", success: true, data: {post}});
        } catch (error) {
            next(error);
        }
    }

    remove = async (req: Request, res: Response, next: NextFunction) => {
        try {
            await this.postService.deletePost(req.params.id as string, this.getUserId(req));
            res.json({message: "post deleted", success: true});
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
}