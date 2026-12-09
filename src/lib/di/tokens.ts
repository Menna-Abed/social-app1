export const TOKENS = {
    UserService: Symbol('UserService'),
    PostService: Symbol('PostService'),
    AuthService: Symbol('AuthService'),
    CommentService: Symbol('CommentService'),

    UserController: Symbol('UserController'),
    PostController: Symbol('PostController'),
    AuthController: Symbol('AuthController'),
    CommentController: Symbol('CommentController'),

    UserRepository: Symbol('UserRepository'),
    PostRepository: Symbol('PostRepository'),
    AuthRepository: Symbol('AuthRepository'),
    CommentRepository: Symbol('CommentRepository'),
    BlockListRepository: Symbol('BlockListRepository'),
    FriendListRepository: Symbol('FriendListRepository'),
    FriendRequestRepository: Symbol('FriendRequestRepository'),

    S3CloudProvider: Symbol('S3CloudProvider'),
    CacheProvider: Symbol('CacheProvider'),
    NodeMailerProvider: Symbol('NodeMailerProvider'),
    MailjetProvider: Symbol('MailjetProvider'),
    FirebaseProvider: Symbol('FirebaseProvider'),
}