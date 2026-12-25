import { P256Keypair, Secp256k1Keypair, type Keypair } from '@atproto/crypto';
import { createConnectRequest, type ConnectTypeRequest } from '../src/connect.js';
import { $type as TASK } from '../src/generated/org/example/task.defs.js';

export const SERVICE = 'did:web:tasks.example';
export const LAYER = 'did:web:layer.example';
export const AUDIENCE = `${LAYER}#entity_layer`;
export const OWNER = 'did:plc:ana';
export const RETURN = 'https://tasks.example/connected';
export const NOW = new Date('2026-12-25T10:00:00Z');

export const at = (seconds: number): Date => new Date(NOW.getTime() + seconds * 1000);

export const keys = {
  ES256K: () => Secp256k1Keypair.create({ exportable: true }),
  ES256: () => P256Keypair.create({ exportable: true }),
};

/** The DID document of the service, with its signing key and one endpoint. */
export function serviceDocument(keypair: Keypair, endpoint = 'https://tasks.example') {
  return {
    id: SERVICE,
    verificationMethod: [
      {
        id: `${SERVICE}#atproto`,
        type: 'Multikey',
        controller: SERVICE,
        publicKeyMultibase: keypair.did().slice('did:key:'.length),
      },
    ],
    service: [{ id: '#tasks', type: 'TaskService', serviceEndpoint: endpoint }],
  };
}

export const readTasks: ConnectTypeRequest = {
  type: TASK,
  access: 'read',
  copy: 'cached',
  reason: 'To show your tasks',
};

type Options = Parameters<typeof createConnectRequest>[0];

export function request(keypair: Keypair, options: Partial<Options> = {}): Promise<string> {
  return createConnectRequest(
    {
      issuer: SERVICE,
      audience: AUDIENCE,
      subject: OWNER,
      returnUri: RETURN,
      state: 'state-1',
      types: [readTasks],
      now: NOW,
      ...options,
    },
    keypair,
  );
}

/** A store of used IDs, in memory. */
export function usedIds() {
  const used = new Set<string>();
  return (iss: string, jti: string): boolean => {
    const key = `${iss} ${jti}`;
    if (used.has(key)) return false;
    used.add(key);
    return true;
  };
}
