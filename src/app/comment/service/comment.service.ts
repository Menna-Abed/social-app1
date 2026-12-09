import {inject, injectable} from "tsyringe";
import {isValidObjectId, Types} from "mongoose";
import {TOKENS} from "../../../lib/di/tokens";
import {CommentRepository} from "../repository/comment.repository";
import {PostRepository} from "../../post/repository/post.repository";
import {CommentDocument} from "../model/comment.model";
import {CreateCommentDto, PaginatedComments, PaginationDto, UpdateCommentDto} from "../dto/comment.dto";
import {
    commentNotFound,
    commentsDisabled,
    invalidParentComment,
    notAllowedToDeleteComment,
    notCommentOwner
} from "../errors";
import {postNotFound} from "../../post/errors";
import {postCacheKey} from "../../post/service/post.service";
import {ICacheProvider} from "../../../pkg/cache/cache.interface";

@injectable()
export class CommentService {

    constructor(@inject(TOKENS.CommentRepository) private readonly commentRepository: CommentRepository,
                @inject(TOKENS.PostRepository) private readonly postRepository: PostRepository,
                @inject(TOKENS.CacheProvider) private readonly cacheProvider: ICacheProvider) {
    }

    createComment = async (userId: string, dto: CreateCommentDto): Promise<CommentDocument> => {
        const post = await this.findActivePost(dto.postId);
        if (!post.allowsComments) throw commentsDisabled;

        if (dto.parentId) {
            const parent = isValidObjectId(dto.parentId) ? await this.commentRepository.findById(dto.parentId) : null;
            if (!parent || parent.postId.toString() !== dto.postId) throw invalidParentComment;
        }

        const comment = await this.commentRepository.create({
            content: dto.content,
            userId: new Types.ObjectId(userId),
            postId: post._id,
            parentId: dto.parentId ? new Types.ObjectId(dto.parentId) : null,
        });
        await this.postRepository.incrementCounter(dto.postId, 'commentsCount', 1);
        await this.cacheProvider.del(postCacheKey(dto.postId));
        return comment;
    }

    getCommentById = async (commentId: string): Promise<CommentDocument> => {
        return this.findComment(commentId, true);
    }

    getPostComments = async (postId: string, pagination: PaginationDto): Promise<PaginatedComments<CommentDocument>> => {
        const post = await this.findActivePost(postId);
        return this.paginate({postId: post._id, parentId: null}, pagination, true);
    }

    getReplies = async (commentId: string, pagination: PaginationDto): Promise<PaginatedComments<CommentDocument>> => {
        const comment = await this.findComment(commentId);
        return this.paginate({parentId: comment._id}, pagination, false);
    }

    updateComment = async (commentId: string, userId: string, dto: UpdateCommentDto): Promise<CommentDocument> => {
        const comment = await this.findComment(commentId);
        if (comment.userId.toString() !== userId) throw notCommentOwner;
        const updated = await this.commentRepository.update(
            {_id: commentId},
            {$set: {content: dto.content}},
            {new: true, runValidators: true}
        );
        if (!updated) throw commentNotFound;
        return updated;
    }

    deleteComment = async (commentId: string, userId: string): Promise<void> => {
        const comment = await this.findComment(commentId);
        const post = await this.postRepository.findActiveById(comment.postId.toString());
        const isCommentOwner = comment.userId.toString() === userId;
        const isPostOwner = !!post && post.userId.toString() === userId;
        if (!isCommentOwner && !isPostOwner) throw notAllowedToDeleteComment;

        const deleted = await this.commentRepository.deleteWithDescendants(commentId);
        if (post && deleted > 0) {
            await this.postRepository.incrementCounter(post._id.toString(), 'commentsCount', -deleted);
            await this.cacheProvider.del(postCacheKey(post._id.toString()));
        }
    }

    private findComment = async (commentId: string, withAuthor = false): Promise<CommentDocument> => {
        if (!isValidObjectId(commentId)) throw commentNotFound;
        const comment = await this.commentRepository.findById(commentId, withAuthor);
        if (!comment) throw commentNotFound;
        return comment;
    }

    private findActivePost = async (postId: string) => {
        if (!isValidObjectId(postId)) throw postNotFound;
        const post = await this.postRepository.findActiveById(postId);
        if (!post) throw postNotFound;
        return post;
    }

    private paginate = async (filter: Record<string, unknown>, {page, limit}: PaginationDto, newestFirst: boolean): Promise<PaginatedComments<CommentDocument>> => {
        const {comments, total} = await this.commentRepository.findPaginated(filter, page, limit, newestFirst);
        return {comments, page, limit, total, totalPages: Math.ceil(total / limit)};
    }
}