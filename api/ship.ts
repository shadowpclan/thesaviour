import type { VercelRequest, VercelResponse } from '@vercel/node';
import { neon } from '@neondatabase/serverless';
import { createHash, randomBytes, timingSafeEqual } from 'crypto';

interface PlacedPodItem {
  itemId: string;
  gridX: number;
  gridZ: number;
  rotY: number;
}

interface GuestbookEntry {
  from: string;
  text: string;
  time: string;
}

interface SeedPodRow {
  podNumber: number;
  deckId: 'basic' | 'premium' | 'vip';
  ownerHandle: string;
  displayName: string;
  roleBadge: string;
  privacy: 'public' | 'friends' | 'private';
  bio: string;
  wallColor: string;
  stars: number;
  items: PlacedPodItem[];
  guestbook: GuestbookEntry[];
}

const INITIAL_VIP_PODS: SeedPodRow[] = [
  {
    podNumber: 900,
    deckId: 'vip',
    ownerHandle: '@slumpzz415',
    displayName: 'slumpzz415',
    roleBadge: 'VIP Deck Guest · Pod #900',
    privacy: 'public',
    bio: 'VIP Suite #900 on the Art Deco corridor. Velvet plum upholstery, brass lamps, and panoramic ocean glass.',
    wallColor: '#341d3b',
    stars: 42,
    items: [
      { itemId: 'bed-burgundy', gridX: -1, gridZ: -1, rotY: 0 },
      { itemId: 'desk-brass', gridX: 1, gridZ: -1, rotY: 0 },
      { itemId: 'chair-burgundy', gridX: 1, gridZ: 1, rotY: 3 },
      { itemId: 'lamp-amber', gridX: -1, gridZ: 1, rotY: 0 },
      { itemId: 'model-ship', gridX: 0, gridZ: 0, rotY: 0 },
    ],
    guestbook: [
      { from: '@jettfunn', text: 'Welcome aboard VIP Suite 900! Smooth seas ahead.', time: '1h ago' },
    ],
  },
  {
    podNumber: 899,
    deckId: 'vip',
    ownerHandle: '@mirinda_0607',
    displayName: 'mirinda_0607',
    roleBadge: 'VIP Deck Guest · Pod #899',
    privacy: 'public',
    bio: 'VIP Suite #899 right across the glowing purple carpet corridor.',
    wallColor: '#3b2447',
    stars: 39,
    items: [
      { itemId: 'bed-burgundy', gridX: -1, gridZ: -1, rotY: 0 },
      { itemId: 'plant-monstera', gridX: 1, gridZ: -1, rotY: 0 },
      { itemId: 'globe-compass', gridX: 0, gridZ: 0, rotY: 0 },
      { itemId: 'lamp-amber', gridX: 1, gridZ: 1, rotY: 0 },
    ],
    guestbook: [],
  },
  {
    podNumber: 898,
    deckId: 'vip',
    ownerHandle: '@suha5h.xyz_',
    displayName: 'suha5h.xyz_',
    roleBadge: 'VIP Deck Guest · Pod #898',
    privacy: 'public',
    bio: 'VIP Suite #898 · Custom brass trim and celestial astrolabe.',
    wallColor: '#2d1c38',
    stars: 35,
    items: [
      { itemId: 'bed-navy', gridX: -1, gridZ: -1, rotY: 0 },
      { itemId: 'desk-brass', gridX: 1, gridZ: -1, rotY: 0 },
      { itemId: 'lamp-amber', gridX: 1, gridZ: 1, rotY: 0 },
    ],
    guestbook: [],
  },
  {
    podNumber: 897,
    deckId: 'vip',
    ownerHandle: '@007lostinreality',
    displayName: '007lostinreality',
    roleBadge: 'VIP Deck Guest · Pod #897',
    privacy: 'public',
    bio: 'VIP Suite #897 · Ocean views and midnight tea.',
    wallColor: '#1d2b48',
    stars: 31,
    items: [
      { itemId: 'bed-teal', gridX: -1, gridZ: -1, rotY: 0 },
      { itemId: 'chair-burgundy', gridX: 1, gridZ: 0, rotY: 2 },
      { itemId: 'plant-fern', gridX: -1, gridZ: 1, rotY: 0 },
    ],
    guestbook: [],
  },
  {
    podNumber: 896,
    deckId: 'vip',
    ownerHandle: '@ananya.garimidi',
    displayName: 'ananya.garimidi',
    roleBadge: 'VIP Deck Guest · Pod #896',
    privacy: 'public',
    bio: 'VIP Suite #896 · Stargazing charts and botanical planters.',
    wallColor: '#381f38',
    stars: 46,
    items: [
      { itemId: 'bed-burgundy', gridX: -1, gridZ: -1, rotY: 0 },
      { itemId: 'desk-brass', gridX: 1, gridZ: -1, rotY: 0 },
      { itemId: 'plant-monstera', gridX: -1, gridZ: 1, rotY: 0 },
      { itemId: 'lamp-amber', gridX: 1, gridZ: 1, rotY: 0 },
    ],
    guestbook: [],
  },
  {
    podNumber: 901,
    deckId: 'vip',
    ownerHandle: '@jettfunn',
    displayName: 'Captain Jett',
    roleBadge: 'Captain of Saviour',
    privacy: 'public',
    bio: 'Captain’s Quarters & Command Suite. Usually on the Command Bridge at the top of the ship.',
    wallColor: '#1c2a48',
    stars: 95,
    items: [
      { itemId: 'bed-burgundy', gridX: -1, gridZ: -1, rotY: 0 },
      { itemId: 'desk-brass', gridX: 1, gridZ: -1, rotY: 0 },
      { itemId: 'model-ship', gridX: 0, gridZ: 0, rotY: 0 },
      { itemId: 'globe-compass', gridX: 1, gridZ: 1, rotY: 0 },
    ],
    guestbook: [],
  },
  {
    podNumber: 902,
    deckId: 'vip',
    ownerHandle: '@collin.etheridge',
    displayName: 'Collin Etheridge',
    roleBadge: 'Co-Captain',
    privacy: 'public',
    bio: 'Co-Captain’s Cabin. Navigation logs and weather instruments.',
    wallColor: '#182b44',
    stars: 74,
    items: [
      { itemId: 'bed-navy', gridX: -1, gridZ: -1, rotY: 0 },
      { itemId: 'desk-brass', gridX: 1, gridZ: -1, rotY: 0 },
      { itemId: 'globe-compass', gridX: 0, gridZ: 0, rotY: 0 },
    ],
    guestbook: [],
  },
  {
    podNumber: 903,
    deckId: 'vip',
    ownerHandle: '@f3lix',
    displayName: 'Felix',
    roleBadge: 'Chief Navigator',
    privacy: 'public',
    bio: 'Chief Navigator’s Cabin. Star maps, sextants, and compasses.',
    wallColor: '#1a3448',
    stars: 68,
    items: [
      { itemId: 'bed-teal', gridX: -1, gridZ: -1, rotY: 0 },
      { itemId: 'desk-brass', gridX: 1, gridZ: -1, rotY: 0 },
      { itemId: 'globe-compass', gridX: 1, gridZ: 1, rotY: 0 },
    ],
    guestbook: [],
  },
];

let schemaReadyPromise: Promise<void> | null = null;

function getDbConnectionString(): string {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
}

function hashWithSalt(value: string, salt: string): string {
  return createHash('sha256').update(`${salt}:${value}`).digest('hex');
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  try {
    const bufA = Uint8Array.from(Buffer.from(a, 'hex'));
    const bufB = Uint8Array.from(Buffer.from(b, 'hex'));
    return timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

function sanitizePodRow(row: Record<string, unknown>) {
  return {
    podNumber: Number(row.pod_number),
    deckId: String(row.deck_id) as 'basic' | 'premium' | 'vip',
    ownerHandle: String(row.owner_handle),
    displayName: String(row.display_name),
    roleBadge: String(row.role_badge),
    privacy: String(row.privacy) as 'public' | 'friends' | 'private',
    online: true,
    bio: String(row.bio),
    wallColor: String(row.wall_color),
    stars: Number(row.stars),
    items: Array.isArray(row.items_json) ? row.items_json : [],
    guestbook: Array.isArray(row.guestbook_json) ? row.guestbook_json : [],
    hasPin: Boolean(row.pin_hash),
  };
}

function sanitizeItems(raw: unknown): PlacedPodItem[] | null {
  if (!Array.isArray(raw)) return null;
  return raw
    .slice(0, 24)
    .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
    .map((it) => ({
      itemId: String(it.itemId || '').slice(0, 48),
      gridX: Math.max(-2, Math.min(2, Math.round(Number(it.gridX) || 0))),
      gridZ: Math.max(-2, Math.min(2, Math.round(Number(it.gridZ) || 0))),
      rotY: ((Math.round(Number(it.rotY) || 0) % 4) + 4) % 4,
    }))
    .filter((it) => it.itemId.length > 0);
}

async function ensureSchema(sql: ReturnType<typeof neon>): Promise<void> {
  if (schemaReadyPromise) return schemaReadyPromise;

  schemaReadyPromise = (async () => {
    await sql`CREATE SEQUENCE IF NOT EXISTS ship_pod_number_seq START WITH 1001;`;
    await sql`
      CREATE TABLE IF NOT EXISTS ship_pods (
        pod_number INTEGER PRIMARY KEY,
        deck_id TEXT NOT NULL,
        owner_handle TEXT NOT NULL,
        display_name TEXT NOT NULL,
        role_badge TEXT NOT NULL,
        privacy TEXT NOT NULL DEFAULT 'public',
        bio TEXT NOT NULL,
        wall_color TEXT NOT NULL,
        stars INTEGER NOT NULL DEFAULT 1,
        items_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        guestbook_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        pin_salt TEXT,
        pin_hash TEXT,
        owner_token_hashes JSONB NOT NULL DEFAULT '[]'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS ship_story_votes (
        choice_id TEXT PRIMARY KEY,
        votes INTEGER NOT NULL DEFAULT 0
      );
    `;

    for (const seed of INITIAL_VIP_PODS) {
      await sql`
        INSERT INTO ship_pods (
          pod_number, deck_id, owner_handle, display_name, role_badge,
          privacy, bio, wall_color, stars, items_json, guestbook_json
        ) VALUES (
          ${seed.podNumber}, ${seed.deckId}, ${seed.ownerHandle}, ${seed.displayName}, ${seed.roleBadge},
          ${seed.privacy}, ${seed.bio}, ${seed.wallColor}, ${seed.stars},
          ${JSON.stringify(seed.items)}::jsonb, ${JSON.stringify(seed.guestbook)}::jsonb
        )
        ON CONFLICT (pod_number) DO NOTHING;
      `;
    }

    await sql`
      INSERT INTO ship_story_votes (choice_id, votes)
      VALUES ('vote-beacon', 68), ('vote-rations', 46)
      ON CONFLICT (choice_id) DO NOTHING;
    `;
  })().catch((err) => {
    schemaReadyPromise = null;
    throw err;
  });

  return schemaReadyPromise;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  const connStr = getDbConnectionString();

  if (!connStr) {
    if (req.method === 'GET') {
      return res.status(200).json({
        synced: false,
        message: 'Database not attached yet',
      });
    }
    return res.status(503).json({
      ok: false,
      synced: false,
      error: 'Database not attached yet',
    });
  }

  try {
    const sql = neon(connStr);
    await ensureSchema(sql);

    if (req.method === 'GET') {
      const podRows = (await sql`
        SELECT pod_number, deck_id, owner_handle, display_name, role_badge,
               privacy, bio, wall_color, stars, items_json, guestbook_json, pin_hash
        FROM ship_pods
        ORDER BY
          CASE WHEN pod_number >= 1001 THEN 0 ELSE 1 END ASC,
          pod_number DESC
      `) as Record<string, unknown>[];

      const voteRows = (await sql`
        SELECT choice_id, votes FROM ship_story_votes
      `) as Record<string, unknown>[];

      const storyVotes: Record<string, number> = {};
      voteRows.forEach((v) => {
        storyVotes[String(v.choice_id)] = Number(v.votes);
      });

      const extraClaimed = podRows.filter((p) => Number(p.pod_number) >= 1001).length;

      return res.status(200).json({
        synced: true,
        pods: podRows.map(sanitizePodRow),
        storyVotes,
        aboardCount: 112 + extraClaimed,
      });
    }

    if (req.method !== 'POST') {
      return res.status(405).json({ ok: false, error: 'Method not allowed' });
    }

    const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}) as Record<
      string,
      unknown
    >;
    const action = String(body.action || '');

    if (action === 'claim_pod') {
      const rawHandle = String(body.handle || '@resident.voyager').trim().slice(0, 31);
      const ownerHandle = rawHandle.startsWith('@') ? rawHandle : `@${rawHandle || 'resident.voyager'}`;
      const displayName = String(body.displayName || ownerHandle.replace('@', '')).trim().slice(0, 40) || 'Voyager';
      const deckPref = String(body.deckPreference || 'vip');
      const privacy = ['public', 'friends', 'private'].includes(String(body.privacy))
        ? String(body.privacy)
        : 'public';
      const pin = String(body.pin || '').trim().slice(0, 12);

      const pinSalt = randomBytes(16).toString('hex');
      const pinHash = pin ? hashWithSalt(pin, pinSalt) : null;
      const ownerToken = randomBytes(24).toString('hex');
      const tokenHash = hashToken(ownerToken);

      const defaultItems: PlacedPodItem[] = [
        { itemId: 'bed-burgundy', gridX: -1, gridZ: -1, rotY: 0 },
        { itemId: 'desk-brass', gridX: 1, gridZ: -1, rotY: 0 },
        { itemId: 'lamp-amber', gridX: 1, gridZ: 1, rotY: 0 },
        { itemId: 'plant-fern', gridX: -1, gridZ: 1, rotY: 0 },
      ];

      const seqRows = (await sql`SELECT nextval('ship_pod_number_seq')::int AS next_num`) as Record<string, unknown>[];
      const podNumber = Number(seqRows[0]?.next_num || 1001);
      const roleBadge = `${deckPref.toUpperCase()} Resident · Pod #${podNumber}`;
      const bio = `Personal Pod #${podNumber} aboard Saviour`;
      const guestbook: GuestbookEntry[] = [
        {
          from: '@jettfunn',
          text: 'Boarding confirmed! Welcome to your permanent pod aboard Saviour.',
          time: 'Just now',
        },
      ];

      const inserted = (await sql`
        INSERT INTO ship_pods (
          pod_number, deck_id, owner_handle, display_name, role_badge,
          privacy, bio, wall_color, stars, items_json, guestbook_json,
          pin_salt, pin_hash, owner_token_hashes
        ) VALUES (
          ${podNumber}, 'vip', ${ownerHandle}, ${displayName}, ${roleBadge},
          ${privacy}, ${bio}, '#341d3b', 1,
          ${JSON.stringify(defaultItems)}::jsonb, ${JSON.stringify(guestbook)}::jsonb,
          ${pinSalt}, ${pinHash}, ${JSON.stringify([tokenHash])}::jsonb
        )
        RETURNING pod_number, deck_id, owner_handle, display_name, role_badge,
                  privacy, bio, wall_color, stars, items_json, guestbook_json, pin_hash
      `) as Record<string, unknown>[];

      return res.status(200).json({
        ok: true,
        pod: sanitizePodRow(inserted[0]),
        ownerToken,
      });
    }

    if (action === 'update_pod') {
      const podNumber = Number(body.podNumber);
      const ownerToken = String(body.ownerToken || '');
      const pin = String(body.pin || '').trim();

      if (!Number.isInteger(podNumber)) {
        return res.status(400).json({ ok: false, error: 'Invalid pod number.' });
      }

      const authRows = (await sql`
        SELECT pin_salt, pin_hash, owner_token_hashes, wall_color, items_json, bio, privacy, display_name, role_badge
        FROM ship_pods
        WHERE pod_number = ${podNumber}
      `) as Record<string, unknown>[];

      if (authRows.length === 0) {
        return res.status(404).json({ ok: false, error: 'Pod not found.' });
      }

      const row = authRows[0];
      const tokenHashes = Array.isArray(row.owner_token_hashes)
        ? (row.owner_token_hashes as unknown[]).map(String)
        : [];

      const presentedTokenHash = ownerToken ? hashToken(ownerToken) : '';
      const tokenValid = Boolean(
        presentedTokenHash && tokenHashes.some((h) => safeEqualHex(h, presentedTokenHash))
      );
      const pinValid = Boolean(
        pin &&
          row.pin_salt &&
          row.pin_hash &&
          safeEqualHex(String(row.pin_hash), hashWithSalt(pin, String(row.pin_salt)))
      );

      if (!tokenValid && !pinValid) {
        return res.status(403).json({
          ok: false,
          error: 'Only the pod owner can edit this pod.',
        });
      }

      const nextWallColor =
        typeof body.wallColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(body.wallColor)
          ? body.wallColor
          : String(row.wall_color);
      const nextItems = sanitizeItems(body.items) ?? (Array.isArray(row.items_json) ? row.items_json : []);
      const nextBio =
        typeof body.bio === 'string' ? body.bio.trim().slice(0, 200) : String(row.bio);
      const nextPrivacy = ['public', 'friends', 'private'].includes(String(body.privacy))
        ? String(body.privacy)
        : String(row.privacy);
      const nextDisplayName =
        typeof body.displayName === 'string' && body.displayName.trim()
          ? body.displayName.trim().slice(0, 40)
          : String(row.display_name);
      const nextRoleBadge =
        typeof body.roleBadge === 'string' && body.roleBadge.trim()
          ? body.roleBadge.trim().slice(0, 64)
          : String(row.role_badge);

      const updated = (await sql`
        UPDATE ship_pods
        SET wall_color = ${nextWallColor},
            items_json = ${JSON.stringify(nextItems)}::jsonb,
            bio = ${nextBio},
            privacy = ${nextPrivacy},
            display_name = ${nextDisplayName},
            role_badge = ${nextRoleBadge},
            updated_at = NOW()
        WHERE pod_number = ${podNumber}
        RETURNING pod_number, deck_id, owner_handle, display_name, role_badge,
                  privacy, bio, wall_color, stars, items_json, guestbook_json, pin_hash
      `) as Record<string, unknown>[];

      return res.status(200).json({
        ok: true,
        pod: sanitizePodRow(updated[0]),
      });
    }

    if (action === 'unlock_pod') {
      const podNumber = Number(body.podNumber);
      const pin = String(body.pin || '').trim();
      if (!Number.isInteger(podNumber) || !pin) {
        return res.status(400).json({ ok: false, error: 'Pod number and PIN are required.' });
      }

      const rows = (await sql`
        SELECT pod_number, deck_id, owner_handle, display_name, role_badge,
               privacy, bio, wall_color, stars, items_json, guestbook_json,
               pin_salt, pin_hash
        FROM ship_pods
        WHERE pod_number = ${podNumber}
      `) as Record<string, unknown>[];

      if (rows.length === 0) {
        return res.status(404).json({ ok: false, error: 'Pod not found.' });
      }

      const row = rows[0];
      if (!row.pin_salt || !row.pin_hash) {
        return res.status(403).json({ ok: false, error: 'This pod has no Owner PIN configured.' });
      }

      const expected = String(row.pin_hash);
      const candidate = hashWithSalt(pin, String(row.pin_salt));
      if (!safeEqualHex(expected, candidate)) {
        return res.status(403).json({ ok: false, error: 'Incorrect Owner PIN.' });
      }

      const newOwnerToken = randomBytes(24).toString('hex');
      const newTokenHash = hashToken(newOwnerToken);

      await sql`
        UPDATE ship_pods
        SET owner_token_hashes = COALESCE(owner_token_hashes, '[]'::jsonb) || ${JSON.stringify([newTokenHash])}::jsonb,
            updated_at = NOW()
        WHERE pod_number = ${podNumber}
      `;

      return res.status(200).json({
        ok: true,
        ownerToken: newOwnerToken,
        pod: sanitizePodRow(row),
      });
    }

    if (action === 'star_pod') {
      const podNumber = Number(body.podNumber);
      if (!Number.isInteger(podNumber)) {
        return res.status(400).json({ ok: false, error: 'Invalid pod number.' });
      }
      const rows = (await sql`
        UPDATE ship_pods
        SET stars = stars + 1, updated_at = NOW()
        WHERE pod_number = ${podNumber}
        RETURNING stars
      `) as Record<string, unknown>[];

      if (rows.length === 0) {
        return res.status(404).json({ ok: false, error: 'Pod not found.' });
      }
      return res.status(200).json({ ok: true, stars: Number(rows[0].stars) });
    }

    if (action === 'guestbook') {
      const podNumber = Number(body.podNumber);
      const from = String(body.from || '@visitor').trim().slice(0, 32) || '@visitor';
      const text = String(body.text || '').trim().slice(0, 200);
      if (!Number.isInteger(podNumber) || !text) {
        return res.status(400).json({ ok: false, error: 'Invalid guestbook message.' });
      }

      const entry: GuestbookEntry = {
        from: from.startsWith('@') ? from : `@${from}`,
        text,
        time: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      };

      const rows = (await sql`
        UPDATE ship_pods
        SET guestbook_json = (${JSON.stringify([entry])}::jsonb || COALESCE(guestbook_json, '[]'::jsonb)),
            stars = stars + 1,
            updated_at = NOW()
        WHERE pod_number = ${podNumber}
        RETURNING guestbook_json, stars
      `) as Record<string, unknown>[];

      if (rows.length === 0) {
        return res.status(404).json({ ok: false, error: 'Pod not found.' });
      }

      return res.status(200).json({
        ok: true,
        guestbook: rows[0].guestbook_json,
        stars: Number(rows[0].stars),
      });
    }

    if (action === 'vote_story') {
      const choiceId = String(body.choiceId || '');
      const previousChoiceId = body.previousChoiceId ? String(body.previousChoiceId) : null;
      if (!['vote-beacon', 'vote-rations'].includes(choiceId)) {
        return res.status(400).json({ ok: false, error: 'Invalid story vote option.' });
      }

      if (previousChoiceId && previousChoiceId !== choiceId && ['vote-beacon', 'vote-rations'].includes(previousChoiceId)) {
        await sql`
          UPDATE ship_story_votes
          SET votes = GREATEST(0, votes - 1)
          WHERE choice_id = ${previousChoiceId}
        `;
      }

      await sql`
        UPDATE ship_story_votes
        SET votes = votes + 1
        WHERE choice_id = ${choiceId}
      `;

      const voteRows = (await sql`SELECT choice_id, votes FROM ship_story_votes`) as Record<string, unknown>[];
      const storyVotes: Record<string, number> = {};
      voteRows.forEach((v) => {
        storyVotes[String(v.choice_id)] = Number(v.votes);
      });

      return res.status(200).json({ ok: true, storyVotes });
    }

    return res.status(400).json({ ok: false, error: 'Unknown action.' });
  } catch (err) {
    console.error('API /api/ship error:', err);
    return res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Internal server error',
    });
  }
}
