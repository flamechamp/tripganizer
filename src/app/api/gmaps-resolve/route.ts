import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { isValidGoogleMapsUrl } from '@/lib/utils';
import { resolveGoogleMapsPlace } from '@/lib/gmaps';

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const url = req.nextUrl.searchParams.get('url')?.trim() || '';
  if (!url) {
    return NextResponse.json(
      { error: 'Google Maps URL is required.' },
      { status: 400 }
    );
  }

  if (!isValidGoogleMapsUrl(url)) {
    return NextResponse.json(
      {
        error:
          'Invalid Google Maps link. Please enter a valid URL (e.g. https://maps.google.com/... or https://maps.app.goo.gl/...).',
      },
      { status: 400 }
    );
  }

  try {
    const resolved = await resolveGoogleMapsPlace(url);
    return NextResponse.json({ place: resolved });
  } catch (error) {
    console.error('Resolve Google Maps place error:', error);
    return NextResponse.json(
      { error: 'Failed to resolve Google Maps link.' },
      { status: 500 }
    );
  }
}
