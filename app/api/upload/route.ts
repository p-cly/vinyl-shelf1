import { NextResponse } from 'next/server';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { readRoom } from '@/lib/store';

const AUDIO_TYPES = [
  'audio/mpeg',
  'audio/mp4',
  'audio/x-m4a',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'audio/webm',
];

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as HandleUploadBody;
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (_pathname, clientPayload) => {
        let payload: { code?: string; token?: string };
        try {
          payload = JSON.parse(clientPayload ?? '{}') as { code?: string; token?: string };
        } catch {
          throw new Error('Invalid upload authorization.');
        }
        const room = await readRoom(payload.code ?? '');
        if (!room?.members.some((member) => member.token === payload.token)) {
          throw new Error('Not allowed');
        }
        return {
          access: 'private',
          allowedContentTypes: AUDIO_TYPES,
          maximumSizeInBytes: 25 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Upload failed' },
      { status: 400 },
    );
  }
}
