import { NextResponse } from 'next/server';
import { sharedHealthState } from './shared-state';

export async function GET() {
  const currentFlag = sharedHealthState.getTurnOnFlag();
  if (currentFlag) {
    return NextResponse.json({}, { status: 200 });
  } else {
    return NextResponse.json({}, { status: 500 });
  }
}
