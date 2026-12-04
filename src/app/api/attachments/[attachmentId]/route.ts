import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { deleteFromS3, getFromS3, S3_PUBLIC_URL } from '@/lib/s3';

function extractObjectKey(fileUrl: string, metadata: unknown): string {
  if (
    metadata &&
    typeof metadata === 'object' &&
    'objectKey' in metadata &&
    typeof (metadata as { objectKey?: unknown }).objectKey === 'string'
  ) {
    return (metadata as { objectKey: string }).objectKey;
  }
  const prefix = S3_PUBLIC_URL.replace(/\/$/, '') + '/';
  if (fileUrl.startsWith(prefix)) {
    return fileUrl.slice(prefix.length);
  }
  const parts = fileUrl.split('/bookings/');
  return parts.length > 1 ? parts[1] : fileUrl;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ attachmentId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { attachmentId } = await params;

  const attachment = await prisma.bookingAttachment.findFirst({
    where: {
      id: attachmentId,
      option: {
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
    },
  });

  if (!attachment) {
    return NextResponse.json(
      { error: 'Attachment not found.' },
      { status: 404 }
    );
  }

  try {
    const objectKey = extractObjectKey(
      attachment.fileUrl,
      attachment.externalMetadata
    );
    const { buffer, contentType } = await getFromS3(objectKey);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': attachment.mimeType || contentType,
        'Content-Disposition': `inline; filename="${encodeURIComponent(
          attachment.fileName
        )}"`,
      },
    });
  } catch (error) {
    console.error('Fetch attachment from S3 error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve file from storage.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ attachmentId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { attachmentId } = await params;

  const attachment = await prisma.bookingAttachment.findFirst({
    where: {
      id: attachmentId,
      option: {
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
    },
  });

  if (!attachment) {
    return NextResponse.json(
      { error: 'Attachment not found.' },
      { status: 404 }
    );
  }

  const objectKey = extractObjectKey(
    attachment.fileUrl,
    attachment.externalMetadata
  );
  await deleteFromS3(objectKey);
  await prisma.bookingAttachment.delete({ where: { id: attachmentId } });

  return NextResponse.json({ ok: true });
}
