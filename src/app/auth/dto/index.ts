import {Gender} from "../enum/enum";

// بنكتب هنا ال contracts اللي بتحدد شكل الداتا اللي المفروض تتبعت مع الريكوست
 
export interface RegisterDto {
    userName: string;
    email: string;
    password: string;
    phoneNumber?: string;
    gender?: Gender;
}

export interface LoginDto {
    email: string;
    password: string;
}

export interface SendOtpDto {
    email: string;
}

export interface VerifyAccountDto {
    email: string;
    code: string;
}