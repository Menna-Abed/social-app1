import {userAlreadyExist, userAlreadyVerified, userNotExist, userNotVerified} from "../../user/errors";
import {UserRepository} from "../../user/repository/user.repository";
import {LoginDto, RegisterDto, SendOtpDto, VerifyAccountDto} from "../dto";
import {generateOTPCode} from "../../../lib/utils/otp";
import {comparePassword, generateAccessToken, generateRefreshToken, hashPassword} from "../utils";
import {cacheProvider} from "../../../lib/cache/init";
import {toSeconds} from "../../../pkg/utils/time";
import {INotificationProvider} from "../../../pkg/notification/notification.interface";

import {invalidCode, invalidPassword, otpExpired} from "../errors";
import {AppError} from "../../../lib/error/error";
import {verifyGoogleToken} from "../../../lib/utils/google-auth";
import {Provider} from "../enum/enum";
import jwt from "jsonwebtoken";
import {env} from "../../../lib/config/env";
import {IUserPayload} from "../../../lib/interface/userPayload.interface";
import {inject, injectable} from "tsyringe";
import {FirebaseProvider} from "../../../pkg/notification/firebase";




@injectable()
export class AuthService {
    private twoStepVerificationKey = '2-step-verification:'
    private sendOtpKey = 'otp:';


    constructor(@inject(TOKENS.UserRepository) private readonly userRepository: UserRepository,
                @inject(TOKENS.NodeMailerProvider) private readonly mailProvider: INotificationProvider,
                @inject(TOKENS.FirebaseProvider) private readonly firebaseProvider: FirebaseProvider
    ) {

    }


    register = async (registerDto: RegisterDto) => {

        const userExist = await this.userRepository.findByEmail(registerDto.email);
        if (userExist) throw userAlreadyExist;
        registerDto.password = await hashPassword(registerDto.password);
        const createdUser = await this.userRepository.create(registerDto);
        const code = generateOTPCode();
        await cacheProvider.set(`${this.sendOtpKey}${createdUser._id.toString()}`, code, toSeconds(3, 'minutes'));

        await this.mailProvider.send(registerDto.email, 'verification code', `<h1>Your verification code is ${code} </h1>`);
        return createdUser;
    }
    verifyAccount = async (verifyAccountDto: VerifyAccountDto) => {

        const user = await this.userRepository.findByEmail(verifyAccountDto.email);
        if (!user) throw userNotExist;
        if (user.isVerified === true) throw userAlreadyVerified;
        const cacheCode = await cacheProvider.get(`${this.sendOtpKey}${user._id.toString()}`);
        if (!cacheCode) throw otpExpired;
        if (cacheCode !== verifyAccountDto.code) throw invalidCode;
        const updatedUser = await this.userRepository.update({email: verifyAccountDto.email}, {isVerified: true});
        await cacheProvider.del(`${this.sendOtpKey}${user._id.toString()}`);

        return updatedUser;
    }

    login = async (loginDto: LoginDto) => {

        const cachedAttempt = await cacheProvider.get(`${loginDto.email}:login`);
        if (cachedAttempt === '0') throw new AppError('you reach max tries', 429);
        const user = await this.userRepository.findByEmail(loginDto.email);

        if (!user) throw userNotExist;
        if (user['isVerified'] === false) throw userNotVerified;
        const match = await comparePassword(loginDto.password, user['password']);
        if (!match) throw invalidPassword;

        await this.userRepository.update({_id: user._id}, {$addToSet: {FCMTokens: loginDto.fcmToken}});

        const accessToken = generateAccessToken({sub: user._id.toString(), userName: user.userName});
        const refreshToken = generateRefreshToken({sub: user._id.toString(), userName: user.userName});

        const ttlRemaining = await cacheProvider.ttl(`${loginDto.email}:login`);
        const attempts = cachedAttempt ?? 5;
        const ttl = ttlRemaining === -2 ? toSeconds(3, 'minutes') : ttlRemaining;
        await cacheProvider.set(`${loginDto.email}:login`, String(+attempts - 1), ttl);

        return {
            accessToken, refreshToken
        }
    }
    sendOtp = async (sendOtpDto: SendOtpDto) => {
        const user = await this.userRepository.findByEmail(sendOtpDto.email);// {} | null
        if (!user) throw userNotExist;
        const code = generateOTPCode();
        await cacheProvider.set(`${this.sendOtpKey}${user._id.toString()}`, code, toSeconds(3, 'minutes'));
        await this.mailProvider.send(sendOtpDto.email, 'new otp', `<p>your new otp is ${code}</p>`);
    }
    loginWithCGoogle = async (idToken: string) => {

        const payload = await verifyGoogleToken(idToken);
        if (!payload) throw new AppError('no payload provided', 400);
        const user = await this.userRepository.findByEmail(payload.email as string);
        if (user) {
            return generateAccessToken({
                sub: user._id.toString(),
                email: user.email,
            });
        }
        const createdUser = await this.userRepository.create({
            userName: payload.name,
            email: payload.email,
            provider: Provider.GOOGLE,
            isVerified: true,
        });
        return generateAccessToken({
            sub: createdUser._id.toString(),
            email: createdUser.email,
        });
    }

    refreshTokenFn = async (token: string) => {

        const payload = jwt.verify(token, env.jwt.refreshSecret) as IUserPayload;
        const accessToken = generateAccessToken({sub: payload.sub, userName: payload.userName});
        const refreshToken = generateRefreshToken({sub: payload.sub, userName: payload.userName});
        return {
            accessToken, refreshToken
        }
    }

}