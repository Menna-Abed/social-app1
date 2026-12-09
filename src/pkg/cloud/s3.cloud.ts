import {ICloudProvider} from "./cloud.interface";
import {DeleteObjectCommand, PutObjectCommand, S3Client} from "@aws-sdk/client-s3"
import {getSignedUrl} from '@aws-sdk/s3-request-presigner'
import {toSeconds} from "../utils/time";

interface S3Config {
    region: string;
    accessKey: string;
    secretAccessKey: string;
    bucketName: string
}
export class S3CloudProvider implements ICloudProvider {
    private readonly client: S3Client;
    private readonly bucketName: string;

    constructor(config: S3Config) {
        this.client = new S3Client({
            region: config.region,
            credentials: {
                accessKeyId: config.accessKey,
                secretAccessKey: config.secretAccessKey
            },
        })
        this.bucketName = config.bucketName;
    }

    public async deleteFile(key: string): Promise<void> {
        const command = new DeleteObjectCommand({
            Bucket: this.bucketName,
            Key: key
        });
        await this.client.send(command)
    }

    public getFile(key: string): Promise<Buffer> {

        return Promise.resolve(new Buffer('oo'));
    }

    public async uploadFile(file: Express.Multer.File, path: string): Promise<string> {
        const command = new PutObjectCommand({
            Bucket: this.bucketName,
            Body: file.buffer,
            ContentType: file.mimetype,
            Key: `${path}/${new Date().toISOString()}-${file.originalname}`
        });
        await this.client.send(command);
        return command.input.Key as string;
    }

    public async generatePresignedUrl(file: Express.Multer.File, path: string) {
        const command = new PutObjectCommand({
            Bucket: this.bucketName,
            Key: `${path}/${new Date().toISOString()}-${file.originalname}`,
            ContentType: file.mimetype,
        });
        return await getSignedUrl(this.client, command, {expiresIn: toSeconds(5, 'minutes')});
    }
}