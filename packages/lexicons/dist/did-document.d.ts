import { type Fields } from './markpub.js';
/** The entries of one list of a DID document, such as `service`. */
export declare function entries(didDocument: unknown, list: string): Fields[];
/** The entry with an ID, written with or without the DID before the `#`. */
export declare function entry(didDocument: unknown, list: string, did: string, id: string): Fields | undefined;
/**
 * The endpoint of a layer server in its DID document, without a slash at the
 * end, or `undefined` if it is not a plain `https:` address.
 */
export declare function layerEndpoint(didDocument: unknown, did: string, serviceId: string): string | undefined;
