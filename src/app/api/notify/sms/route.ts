import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { toPhoneE164, message } = await req.json();
    if (!toPhoneE164 || !message) {
      return NextResponse.json({ error: 'Missing toPhoneE164 or message' }, { status: 400 });
    }
    const smsApiUrl = process.env.SMS_API_URL;
    const smsApiKey = process.env.SMS_API_KEY;
    if (!smsApiUrl || !smsApiKey) {
      return NextResponse.json({ error: 'Server not configured for SMS' }, { status: 500 });
    }
    const res = await fetch(smsApiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${smsApiKey}`
      },
      body: JSON.stringify({ to: toPhoneE164, message })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json({ error: 'SMS send failed', details: data }, { status: 500 });
    }
    return NextResponse.json({ ok: true, data });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Unknown error' }, { status: 500 });
  }
}

