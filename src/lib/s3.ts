import {
  S3Client,
  PutObjectCommand,
  HeadBucketCommand,
  CreateBucketCommand,
  PutBucketPolicyCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';

const s3Endpoint = process.env.S3_ENDPOINT || 'http://localhost:9000';
const s3Region = process.env.S3_REGION || 'us-east-1';
const s3AccessKey = process.env.S3_ACCESS_KEY || 'minioadmin';
const s3SecretKey = process.env.S3_SECRET_KEY || 'minioadmin_secret';
export const S3_BUCKET = process.env.S3_BUCKET || 'bookings';
export const S3_PUBLIC_URL = process.env.S3_PUBLIC_URL || 'http://localhost:9000/bookings';

export const s3Client = new S3Client({
  endpoint: s3Endpoint,
  region: s3Region,
  credentials: {
    accessKeyId: s3AccessKey,
    secretAccessKey: s3SecretKey,
  },
  forcePathStyle: true,
});

let bucketInitialized = false;

export async function ensureBucketExists(): Promise<void> {
  if (bucketInitialized) return;
  try {
    await s3Client.send(new HeadBucketCommand({ Bucket: S3_BUCKET }));
    bucketInitialized = true;
  } catch {
    try {
      await s3Client.send(new CreateBucketCommand({ Bucket: S3_BUCKET }));
      const policy = {
        Version: '2012-10-17',
        Statement: [
          {
            Effect: 'Allow',
            Principal: { AWS: ['*'] },
            Action: ['s3:GetObject'],
            Resource: [`arn:aws:s3:::${S3_BUCKET}/*`],
          },
        ],
      };
      await s3Client.send(
        new PutBucketPolicyCommand({
          Bucket: S3_BUCKET,
          Policy: JSON.stringify(policy),
        })
      );
      bucketInitialized = true;
    } catch (createErr) {
      console.error('Error creating/configuring S3 bucket:', createErr);
    }
  }
}

export async function uploadToS3(
  objectKey: string,
  body: Buffer,
  contentType: string
): Promise<string> {
  await ensureBucketExists();
  await s3Client.send(
    new PutObjectCommand({
      Bucket: S3_BUCKET,
      Key: objectKey,
      Body: body,
      ContentType: contentType,
    })
  );
  return `${S3_PUBLIC_URL.replace(/\/$/, '')}/${objectKey}`;
}

export async function getFromS3(objectKey: string): Promise<{
  buffer: Buffer;
  contentType: string;
}> {
  await ensureBucketExists();
  const res = await s3Client.send(
    new GetObjectCommand({
      Bucket: S3_BUCKET,
      Key: objectKey,
    })
  );
  const bytes = await res.Body?.transformToByteArray();
  return {
    buffer: Buffer.from(bytes || []),
    contentType: res.ContentType || 'application/octet-stream',
  };
}

export async function deleteFromS3(objectKey: string): Promise<void> {
  try {
    await ensureBucketExists();
    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: S3_BUCKET,
        Key: objectKey,
      })
    );
  } catch (err) {
    console.error('Failed to delete S3 object:', err);
  }
}
