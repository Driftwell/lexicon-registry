import { P256Keypair, Secp256k1Keypair, type Keypair } from '@atproto/crypto';
import { $lxm } from '../src/generated/org/example/layer/confirmMove.defs.js';
import { $type as DECLARATION } from '../src/generated/org/example/layer/declaration.defs.js';
import type { StoredMove } from '../src/move.js';

export const OWNER = 'did:plc:ana';
export const OLD_DID = 'did:web:old.example';
export const OLD = `${OLD_DID}#entity_layer`;
export const NEW = 'did:web:new.example#entity_layer';
export const OTHER = 'did:web:other.example#entity_layer';
export const CID = 'bafyreifrkdbnkvfjujntdaeigolnrjj3srrs53tfixjhmacclps72qlov4';
export const OTHER_CID = 'bafyreidfayvfuwqa7qlnopdjiqrxzs6blmoeu4rujcjtnci5beludirz2a';
export const MOVE_ID = 'q3J9fH2kLmN8pQrS5tUvWx';
export const NOW = new Date('2026-12-25T10:00:00Z');

export const at = (seconds: number): Date => new Date(NOW.getTime() + seconds * 1000);

export const keys = {
  ES256K: () => Secp256k1Keypair.create({ exportable: true }),
  ES256: () => P256Keypair.create({ exportable: true }),
};

export const declaration = (changes: Record<string, unknown> = {}) => ({
  $type: DECLARATION,
  service: OLD,
  keys: [{ key: 'did:key:zOld', validFrom: '2026-01-01T00:00:00Z' }],
  createdAt: '2026-01-01T00:00:00Z',
  ...changes,
});

export const request = { moveId: MOVE_ID, manifestCid: CID, newService: NEW };

export const openMove: StoredMove = {
  moveId: MOVE_ID,
  manifestCid: CID,
  state: 'open',
  changed: false,
};

export const oldDocument = (endpoint = 'https://old.example') => ({
  id: OLD_DID,
  service: [{ id: '#entity_layer', type: 'EntityLayer', serviceEndpoint: endpoint }],
});

export function ownerDocument(keypair: Keypair, did = OWNER) {
  return {
    id: did,
    verificationMethod: [
      {
        id: `${did}#atproto`,
        type: 'Multikey',
        controller: did,
        publicKeyMultibase: keypair.did().slice('did:key:'.length),
      },
    ],
  };
}

const part = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');

/** A service token as a PDS signs it, with changes. */
export async function token(
  keypair: Keypair,
  claims: Record<string, unknown> = {},
  header: Record<string, unknown> = {},
): Promise<string> {
  const exp = NOW.getTime() / 1000 + 60;
  const signed = `${part({ typ: 'JWT', alg: keypair.jwtAlg, ...header })}.${part({
    iss: OWNER,
    aud: OLD,
    lxm: $lxm,
    exp,
    jti: 'id-1',
    ...claims,
  })}`;
  const signature = await keypair.sign(Buffer.from(signed));
  return `${signed}.${Buffer.from(signature).toString('base64url')}`;
}

/** A store of used token IDs, in memory. */
export function usedIds() {
  const used = new Set<string>();
  return (iss: string, jti: string) => {
    const id = `${iss} ${jti}`;
    if (used.has(id)) return false;
    used.add(id);
    return true;
  };
}
