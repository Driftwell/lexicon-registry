import { encode } from '@atproto/lex-cbor';
/**
 * The value of an object with decoded links and bytes. It is in its JSON form,
 * or holds them decoded already.
 *
 * @throws {TypeError} If it holds a value outside the data model.
 */
export declare function toLexObject(object: unknown): Parameters<typeof encode>[0];
/**
 * The object as DAG-CBOR.
 *
 * @throws {TypeError} As `toLexObject`.
 */
export declare function recordBytes(object: unknown): Uint8Array;
