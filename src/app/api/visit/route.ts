import { NextRequest } from 'next/server';
import { handleVisitNotification } from '@/lib/visit-notification';

export async function POST(req: NextRequest) {
  return handleVisitNotification(req);
}

export async function GET(req: NextRequest) {
  return handleVisitNotification(req);
}

