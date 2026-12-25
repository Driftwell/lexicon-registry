// The `service` value of a layer declaration and of a service listing.
import { isOwner } from './entity-uri.js';
const SERVICE_ID = /^[A-Za-z0-9._-]+$/;
/**
 * The parts of `<did:plc or did:web DID>#<service ID>`, or `undefined` if the
 * text does not have this form.
 */
export function parseServiceRef(service) {
    const [did = '', serviceId = '', ...rest] = service.split('#');
    if (rest.length > 0 || !isOwner(did) || !SERVICE_ID.test(serviceId))
        return undefined;
    return { did, serviceId };
}
