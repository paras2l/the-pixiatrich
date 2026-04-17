// Backblaze B2 S3 integration for PIXI
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';

const B2_KEY_ID = '005285c80fa68030000000001';
const B2_APP_KEY = 'K005m06f8IF6zl51QQkGbfGULNfMU6Y';
const B2_BUCKET = 'pixtraich';
const B2_REGION = 'us-west-002';
const B2_ENDPOINT = 'https://s3.us-west-002.backblazeb2.com';

export const b2Client = new S3Client({
  endpoint: B2_ENDPOINT,
  region: B2_REGION,
  credentials: {
    accessKeyId: B2_KEY_ID,
    secretAccessKey: B2_APP_KEY,
  },
  forcePathStyle: true,
});

export async function b2Upload(key: string, body: any, bucket = B2_BUCKET) {
  return b2Client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body }));
}

export async function b2Download(key: string, bucket = B2_BUCKET) {
  const res = await b2Client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  return res.Body;
}
