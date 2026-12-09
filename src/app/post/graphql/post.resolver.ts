// role >> resolve >> 3 positional args
// parent
// args >> combine {body,params,query}
// context >> metadata - headers
import container from "../../../lib/di/container";
import {TOKENS} from "../../../lib/di/tokens";
import {PostService} from "../service/post.service";
import {CreatePostDto} from "../dto/post.dto";
import {graphQlAuthGuard} from "../../../lib/auth/authGuard";

const postService = container.resolve<PostService>(TOKENS.PostService);


export async function addPostResolver(_parent: any, args: CreatePostDto, context: any) {
    try {
        const payload = graphQlAuthGuard(context);
        const post = await postService.createPost(payload.sub as string, args);
        return {message: "post created successfully.", success: true, data: post};
    } catch (error) {
        throw error;
    }
}