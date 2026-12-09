import {MailjetProvider} from "../../pkg/notification/mailjet";
import {env} from "../config/env";
import {NodemailerProvider} from "../../pkg/notification/nodemailer";
import {FirebaseProvider} from "../../pkg/notification/firebase";
import fs from 'node:fs';

export const mailjetProvider = new MailjetProvider({
    apiKey: env.mailjet.apiKey,
    apiSecret: env.mailjet.apiSecret,
    fromEmail: env.mailjet.fromEmail,
    fromName: env.mailjet.fromName,
});

export const nodemailerProvider = new NodemailerProvider({
    host: 'smtp.gmail.com',
    port: 587,
    user: env.nodemailer.user,
    pass: env.nodemailer.password,
    fromEmail: env.nodemailer.user
});

const firebaseConfig = JSON.parse(fs.readFileSync('src/lib/config/social-app-c48-firebase-adminsdk-fbsvc-731e6c1170.json', {encoding: 'utf-8'}))
export const firebaseProvider = new FirebaseProvider(firebaseConfig);