import type { IncomingMessage, ServerResponse } from 'http';
import { GoogleGenAI } from '@google/genai';

interface ApiRequest extends IncomingMessage {
  body?: unknown;
}

interface ApiResponse extends ServerResponse {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
}

interface RoomAssistantRequest {
  roomType: string;
  designStyle: string;
  budget: number;
  roomDimensions?: string;
  notes?: string;
  catalog: Array<{
    id: string;
    name: string;
    category: string;
    price: number;
    material: string;
    dimensions: string;
    primaryColor: string;
  }>;
}

async function readJsonBody(req: ApiRequest): Promise<unknown> {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string') {
    return JSON.parse(req.body);
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const body = (await readJsonBody(req)) as RoomAssistantRequest;
    const roomType = typeof body?.roomType === 'string' ? body.roomType.trim().slice(0, 80) : '';
    const designStyle = typeof body?.designStyle === 'string' ? body.designStyle.trim().slice(0, 80) : '';
    const budget = Number(body?.budget);
    const roomDimensions = typeof body?.roomDimensions === 'string' ? body.roomDimensions.trim().slice(0, 80) : '';
    const notes = typeof body?.notes === 'string' ? body.notes.trim().slice(0, 400) : '';
    const catalog = Array.isArray(body?.catalog) ? body.catalog.slice(0, 40) : [];

    if (!roomType || !designStyle || !Number.isFinite(budget) || budget <= 0 || catalog.length === 0) {
      res.status(400).json({ error: 'Please provide a valid room type, design preference, budget, and catalogue.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const isConfigured = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');

    if (!isConfigured) {
      const roomCategoryMap: Record<string, string[]> = {
        'Living Room': ['Sofas & Sectionals', 'Chairs & Loungers', 'Tables & Consoles', 'Lighting', 'Objects & Decor'],
        'Dining Room': ['Tables & Consoles', 'Chairs & Loungers', 'Lighting', 'Objects & Decor'],
        'Bedroom': ['Bedroom', 'Lighting', 'Chairs & Loungers', 'Objects & Decor'],
        'Home Office / Studio': ['Tables & Consoles', 'Chairs & Loungers', 'Lighting', 'Objects & Decor'],
        'Entryway / Gallery': ['Tables & Consoles', 'Lighting', 'Chairs & Loungers', 'Objects & Decor'],
      };

      const preferredCategories = roomCategoryMap[roomType] || ['Sofas & Sectionals', 'Tables & Consoles', 'Lighting'];
      const sorted = [...catalog]
        .filter((item) => item.price <= budget)
        .sort((a, b) => {
          const aMatch = preferredCategories.indexOf(a.category);
          const bMatch = preferredCategories.indexOf(b.category);
          const aScore = aMatch === -1 ? 99 : aMatch;
          const bScore = bMatch === -1 ? 99 : bMatch;
          return aScore - bScore;
        });

      const chosen: typeof catalog = [];
      let runningTotal = 0;
      const seenCategories = new Set<string>();

      for (const item of sorted) {
        if (chosen.length >= 4) break;
        if (!seenCategories.has(item.category) && runningTotal + item.price <= budget) {
          chosen.push(item);
          seenCategories.add(item.category);
          runningTotal += item.price;
        }
      }

      if (chosen.length < 3) {
        for (const item of sorted) {
          if (chosen.length >= 3) break;
          if (!chosen.some((c) => c.id === item.id) && runningTotal + item.price <= budget) {
            chosen.push(item);
            runningTotal += item.price;
          }
        }
      }

      if (chosen.length === 0 && catalog.length > 0) {
        const cheapest = [...catalog].sort((a, b) => a.price - b.price).slice(0, 2);
        chosen.push(...cheapest);
        runningTotal = cheapest.reduce((sum, item) => sum + item.price, 0);
      }

      res.status(200).json({
        mode: 'demo',
        demoNotice: 'Demo Mode active — add GEMINI_API_KEY in Vercel Environment Variables to enable live Gemini architectural curation.',
        summary: `Curated a ${designStyle.toLowerCase()} ${roomType.toLowerCase()} composition totaling $${runningTotal.toLocaleString()} within your $${budget.toLocaleString()} allocation${roomDimensions ? ` for ${roomDimensions}` : ''}.`,
        architecturalNotes: [
          `Anchor the ${roomType.toLowerCase()} with a primary tactile centerpiece that establishes sightlines and circulation clearance.`,
          `Balance warm mineral textures (honed travertine, limewash, alabaster) against oiled timber and brushed bronze accents.`,
          `Layer diffused ambient lighting at two heights to soften architectural edges in the evening.`,
        ],
        recommendedProductIds: chosen.map((c) => c.id),
        rationales: Object.fromEntries(
          chosen.map((item) => [
            item.id,
            `Selected in ${item.material} (${item.dimensions}) to harmonize with a ${designStyle.toLowerCase()} ${roomType.toLowerCase()}.`,
          ]),
        ),
        estimatedTotal: runningTotal,
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const promptPayload = {
      roomType,
      designStyle,
      budgetUSD: budget,
      roomDimensions: roomDimensions || 'Standard residential proportion',
      clientNotes: notes || 'None provided',
      availableCatalogue: catalog.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        priceUSD: p.price,
        material: p.material,
        dimensions: p.dimensions,
        color: p.primaryColor,
      })),
    };

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are the Principal Interior Architect at MAISONÉ, a minimalist luxury furniture house. ' +
        'Given the client room brief and available MAISONÉ catalogue, select 3 to 4 complementary pieces ' +
        'whose combined price fits within or very close to the client budget. Only recommend IDs that exist in availableCatalogue.',
      input: JSON.stringify(promptPayload),
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string', description: 'Concise 2-sentence architectural overview of the room scheme.' },
            architecturalNotes: {
              type: 'array',
              items: { type: 'string' },
              description: '3 practical spatial and material pairing recommendations.',
            },
            recommendations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  productId: { type: 'string' },
                  rationale: { type: 'string' },
                },
                required: ['productId', 'rationale'],
              },
            },
          },
          required: ['summary', 'architecturalNotes', 'recommendations'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Gemini returned an empty curation response. Please try again.' });
      return;
    }

    const parsed = JSON.parse(rawText) as {
      summary: string;
      architecturalNotes: string[];
      recommendations: Array<{ productId: string; rationale: string }>;
    };

    const validIds = new Set(catalog.map((c) => c.id));
    const filteredRecs = (parsed.recommendations || []).filter((r) => validIds.has(r.productId));
    const total = filteredRecs.reduce((acc, rec) => {
      const found = catalog.find((c) => c.id === rec.productId);
      return acc + (found ? found.price : 0);
    }, 0);

    res.status(200).json({
      mode: 'live',
      summary: parsed.summary,
      architecturalNotes: parsed.architecturalNotes || [],
      recommendedProductIds: filteredRecs.map((r) => r.productId),
      rationales: Object.fromEntries(filteredRecs.map((r) => [r.productId, r.rationale])),
      estimatedTotal: total,
    });
  } catch (error: unknown) {
    console.error('Room assistant error:', error);
    const message = error instanceof Error ? error.message : 'Unable to generate room curation.';
    res.status(500).json({ error: message });
  }
}
