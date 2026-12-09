import * as fs from "node:fs";
import {AppError} from "../../../lib/error/error";
import {inject, injectable} from "tsyringe";
import {TOKENS} from "../../../lib/di/tokens";
import {UserRepository} from "../repository/user.repository";
import {ICloudProvider} from "../../../pkg/cloud/cloud.interface";
import {BlockListRepository} from "../repository/block-list.repository";
import {FriendRequestRepository} from "../repository/friend-request.repository";
import {FriendListRepository} from "../repository/friend-list.repository";
import {ICacheProvider} from "../../../pkg/cache/cache.interface";

@injectable()
export class UserService {

    constructor(@inject(TOKENS.UserRepository) private readonly userRepository: UserRepository,
                @inject(TOKENS.S3CloudProvider) private readonly cloudProvider: ICloudProvider,
                @inject(TOKENS.BlockListRepository) private readonly blockListRepository: BlockListRepository,
                @inject(TOKENS.FriendRequestRepository) private readonly friendRequestRepository: FriendRequestRepository,
                @inject(TOKENS.FriendListRepository) private readonly friendListRepository: FriendListRepository,
                @inject(TOKENS.CacheProvider) private readonly cacheProvider: ICacheProvider
    ) {
    }

    uploadProfilePicture = async (file: Express.Multer.File, userId: string) => {
        file.buffer = fs.readFileSync(file.path);
        const key = await this.cloudProvider.uploadFile(file, `users/${userId}`);
        await this.userRepository.update({_id: userId}, {profilePicturePath: key});
    }

    generatePresignedUrl = async (file: Partial<Express.Multer.File>, userId: string) => {
        return await this.cloudProvider.generatePresignedUrl(file, `users/${userId}`);
    }
    deleteProfilePicture = async (userId: string) => {
        const user = await this.userRepository.getOne({_id: userId});
        if (!user?.profilePicturePath) {
            throw new AppError('Profile Pic not found', 404);
        }
        await this.cloudProvider.deleteFile(user?.profilePicturePath);
        await this.userRepository.update({_id: userId}, {$unset: {profilePicturePath: ''}});
    }

// userId >> login user >> get from token
    async createFriendRequest(userId: string, receiverId: string) {
        if (userId === receiverId) throw new AppError('Cannot send friend request to yourself', 400);
        // check if already friends >> 1M -> 1M
        const key = `friends:${userId}`;// khaled >> [1,2,3,4,5,6,7,7]
        const isFriend = await this.cacheProvider.sIsMember(key, receiverId);
        if (isFriend) throw new AppError('Already friends', 400);
        // check block user >> 1000,2000
        const isBlocked = await this.blockListRepository.getOne({
            $or: [
                {userId: userId, blockedUserId: receiverId},
                {userId: receiverId, blockedUserId: userId}
            ]
        });// null - doc
        if (isBlocked) throw new AppError('User is blocked', 403);
        // check if already sent friend request >> 20K-30K
        const requestExist = await this.friendRequestRepository.getOne({
            $or: [
                {senderId: userId, receiverId: receiverId},
                {senderId: receiverId, receiverId: userId}
            ]
        });// null - doc
        if (requestExist) throw new AppError('Friend request already sent', 400);

        await this.friendRequestRepository.create({
            senderId: userId,
            receiverId: receiverId
        })
    }

    // userId >> get from token
    async acceptRequest(userId: string, requestId: string) {
        // get request data
        const friendRequest = await this.friendRequestRepository.getOne({_id: requestId});
        if (!friendRequest) throw new AppError('Friend request not found', 404);
        // check receiver id
        if (friendRequest.receiverId.toString() !== userId) throw new AppError('not allowed to accept this request', 403);
        // remove delete friend requests from DB
        await this.friendRequestRepository.delete({_id: requestId});
        // add user to friend list
        await this.friendListRepository.create({userId: userId, friendId: friendRequest.senderId});
        // update user friend into cache ?? ttl
        const key1 = `friends:${userId}`;
        const key2 = `friends:${friendRequest.senderId.toString()}`;
        await this.cacheProvider.sAdd(key1, friendRequest.senderId.toString());
        await this.cacheProvider.sAdd(key2, userId);
    }

    async declineRequest(userId: string, requestId: string) {
        const friendRequest = await this.friendRequestRepository.getOne({_id: requestId});
        if (!friendRequest) throw new AppError('Friend request not found', 404);
        // check receiver id
        if (friendRequest.receiverId.toString() !== userId) throw new AppError('not allowed to decline this request', 403);
        // remove delete friend requests from DB
        await this.friendRequestRepository.delete({_id: requestId});
    }

    async blockUser(userId: string, blockedUserId: string) {
        await this.blockListRepository.create({userId: userId, blockedUserId: blockedUserId});

        await this.friendListRepository.delete({
            $or: [
                {userId: userId, friendId: blockedUserId},
                {userId: blockedUserId, friendId: blockedUserId}
            ]
        })
        // remove from cache
        const key1 = `friends:${userId}`;
        const key2 = `friends:${blockedUserId}`;
        await this.cacheProvider.sRem(key1, blockedUserId);
        await this.cacheProvider.sRem(key2, userId);
    }
}