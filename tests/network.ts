// A local identity directory and PDS, with accounts and fake DNS answers.
// Nothing here leaves the machine.
import { xrpc } from '../scripts/lib/network.mjs';

/**
 * The part of `@atproto/dev-env` that is used here. The package is imported by a
 * name that TypeScript does not follow, because type checking its declarations
 * needs more memory than Node.js gives.
 */
interface Server {
  url: string;
  close(): Promise<void>;
}
interface DevEnv {
  TestPlc: { create(config: object): Promise<Server> };
  TestPds: { create(config: { didPlcUrl: string }): Promise<Server> };
}

export interface Account {
  did: string;
  handle: string;
  /** An app password, as a person would use. */
  password: string;
}

export async function startNetwork() {
  const name: string = '@atproto/dev-env';
  const { TestPlc, TestPds } = (await import(/* @vite-ignore */ name)) as DevEnv;
  const plc = await TestPlc.create({});
  const pds = await TestPds.create({ didPlcUrl: plc.url });
  const dns: Record<string, string[]> = {};

  return {
    plcUrl: plc.url,
    pdsUrl: pds.url,
    /** The fake DNS answers; tests change them. */
    dns,
    resolveTxt: async (query: string) => dns[query] ?? [],
    /** A new account `<label>.test`, whose handle the fake DNS resolves. */
    async account(label: string): Promise<Account> {
      const handle = `${label}.test`;
      const session = await xrpc(pds.url, 'com.atproto.server.createAccount', {
        body: { handle, email: `${label}@mail.test`, password: `main-password-of-${label}` },
      });
      const app = await xrpc(pds.url, 'com.atproto.server.createAppPassword', {
        token: session.accessJwt,
        body: { name: 'tests' },
      });
      dns[`_atproto.${handle}`] = [`did=${session.did}`];
      return { did: session.did, handle, password: app.password };
    },
    async close() {
      await pds.close();
      await plc.close();
    },
  };
}

export type Network = Awaited<ReturnType<typeof startNetwork>>;
