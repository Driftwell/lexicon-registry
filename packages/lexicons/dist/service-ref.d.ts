/**
 * The parts of `<did:plc or did:web DID>#<service ID>`, or `undefined` if the
 * text does not have this form.
 */
export declare function parseServiceRef(service: string): {
    did: string;
    serviceId: string;
} | undefined;
