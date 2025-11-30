import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { toPhoneE164, message } = await req.json();
    if (!toPhoneE164 || !message) {
      return NextResponse.json({ error: 'Missing toPhoneE164 or message' }, { status: 400 });
    }
    const token = process.env.WHATSAPP_GRAPH_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    if (!token || !phoneNumberId) {
      return NextResponse.json({ error: 'Server not configured for WhatsApp' }, { status: 500 });
    }
    const res = await fetch(`https://graph.facebook.com/v20.0/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: toPhoneE164.replace(/\D/g, ''),
        type: 'text',
        text: { body: message }
      })
    });
    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json({ error: 'WhatsApp send failed', details: data }, { status: 500 });
    }
    return NextResponse.json({ ok: true, data });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Unknown error' }, { status: 500 });
  }
}

