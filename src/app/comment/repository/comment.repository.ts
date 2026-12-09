import {QueryFilter, Types} from "mongoose";
import {injectable} from "tsyringe";
import {AbstractRepository} from "../../../lib/db/abstract.repository";
import {Comment, CommentDocument} from "../model/comment.model";
import {IComment} from "../interface/comment.interface";

export type CommentCounter = 'reactionsCount';

const authorPopulate = {path: 'userId', select: 'userName profilePicturePath'};

@injectable()
export class CommentRepository extends AbstractRepository<IComment> {
    constructor() {
        super(Comment);
    }

    async findById(id: string, withAuthor = false): Promise<CommentDocument | null> {
        const query = Comment.findById(id);
        if (withAuthor) query.populate(authorPopulate);
        return query.exec();
    }

    async findPaginated(filter: QueryFilter<IComment>, page: number, limit: number, newestFirst = true): Promise<{ comments: CommentDocument[]; total: number }> {
        const [comments, total] = await Promise.all([
            this.getMany(filter, {
                sort: {createdAt: newestFirst ? -1 : 1},
                skip: (page - 1) * limit,
                limit,
                populate: authorPopulate,
            }),
            this.count(filter),
        ]);
        return {comments, total};
    }

    /**
     * Hard-deletes a comment and its whole reply subtree (any depth).
     * Descendant ids are collected level by level, then removed with one deleteMany.
     * @returns number of comments actually deleted (used to adjust post.commentsCount)
     */
    async deleteWithDescendants(commentId: string): Promise<number> {
        const ids: Types.ObjectId[] = [new Types.ObjectId(commentId)];
        let level: Types.ObjectId[] = [...ids];
        while (level.length) {
            const children = await Comment.find({parentId: {$in: level}}).select('_id').lean();
            level = children.map((c) => c._id as Types.ObjectId);
            ids.push(...level);
        }
        const result = await Comment.deleteMany({_id: {$in: ids}});
        return result.deletedCount;
    }

    // used later by the reaction feature
    async incrementCounter(commentId: string, field: CommentCounter, by: 1 | -1): Promise<CommentDocument | null> {
        return this.update({_id: commentId}, {$inc: {[field]: by}}, {new: true});
    }
}