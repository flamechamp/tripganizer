import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { uploadToS3 } from '@/lib/s3';
import crypto from 'crypto';

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const optionId = String(formData.get('optionId') || '').trim();
    const file = formData.get('file') as File | null;

    if (!optionId || !file) {
      return NextResponse.json(
        { error: 'optionId and file are required.' },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        {
          error:
            'Unsupported file type. Allowed formats: PDF, PNG, JPG, and WEBP.',
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'File exceeds the 10 MB size limit.' },
        { status: 400 }
      );
    }

    // Verify option ownership
    const option = await prisma.slotOption.findFirst({
      where: {
        id: optionId,
        slot: {
          planDay: {
            plan: {
              trip: {
                userId: user.id,
              },
            },
          },
        },
      },
    });

    if (!option) {
      return NextResponse.json({ error: 'Option not found.' }, { status: 404 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const objectKey = `${user.id}/${option.id}/${crypto.randomUUID()}-${safeFileName}`;

    const publicUrl = await uploadToS3(objectKey, buffer, file.type);

    const attachment = await prisma.bookingAttachment.create({
      data: {
        optionId: option.id,
        fileName: file.name,
        fileUrl: publicUrl,
        mimeType: file.type,
        fileSizeBytes: file.size,
        externalMetadata: { objectKey },
      },
    });

    return NextResponse.json({ attachment }, { status: 201 });
  } catch (error) {
    console.error('Upload attachment error:', error);
    return NextResponse.json(
      { error: 'Failed to upload attachment to storage.' },
      { status: 500 }
    );
  }
}
