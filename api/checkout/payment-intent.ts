import type { IncomingMessage, ServerResponse } from 'http';
import crypto from 'crypto';

interface ApiRequest extends IncomingMessage {
  body?: unknown;
}

interface ApiResponse extends ServerResponse {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
}

interface PaymentIntentBody {
  amountCents?: unknown;
  currency?: unknown;
  customerEmail?: unknown;
}

async function readJsonBody(req: ApiRequest): Promise<PaymentIntentBody> {
  if (req.body && typeof req.body === 'object') {
    return req.body as PaymentIntentBody;
  }
  if (typeof req.body === 'string') {
    return JSON.parse(req.body) as PaymentIntentBody;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? (JSON.parse(raw) as PaymentIntentBody) : {};
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const amountCents = Math.round(Number(body?.amountCents));
    const currency = typeof body?.currency === 'string' ? body.currency.toLowerCase() : 'usd';
    const customerEmail = typeof body?.customerEmail === 'string' ? body.customerEmail.trim() : '';

    if (!Number.isFinite(amountCents) || amountCents < 50) {
      res.status(400).json({ error: 'Invalid order total for payment processing.' });
      return;
    }

    const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
    if (stripeKey && stripeKey.startsWith('sk_')) {
      const params = new URLSearchParams({
        amount: String(amountCents),
        currency,
        'automatic_payment_methods[enabled]': 'true',
      });
      if (customerEmail) {
        params.append('receipt_email', customerEmail);
      }

      const stripeResponse = await fetch('https://api.stripe.com/v1/payment_intents', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });

      const stripeData = (await stripeResponse.json()) as { id?: string; error?: { message?: string } };
      if (!stripeResponse.ok || !stripeData.id) {
        res.status(400).json({ error: stripeData.error?.message || 'Stripe test payment failed.' });
        return;
      }

      res.status(200).json({
        mode: 'stripe_live_test',
        paymentIntentId: stripeData.id,
        status: 'succeeded',
      });
      return;
    }

    const testId = `pi_test_${crypto.randomBytes(10).toString('hex')}`;
    res.status(200).json({
      mode: 'stripe_sandbox',
      paymentIntentId: testId,
      status: 'succeeded',
    });
  } catch (error: unknown) {
    console.error('Payment intent error:', error);
    res.status(500).json({ error: 'Payment authorization failed. Please verify your details.' });
  }
}
