import { isValidDid, isValidRecordKey } from '@atproto/syntax';
import * as entry from './generated/community/lexicon/app/entry.defs.js';
import * as profile from './generated/community/lexicon/app/profile.defs.js';
import * as serviceRecord from './generated/org/example/registry/service.defs.js';
import { isHttpsUrl } from './https.js';
import { parseServiceRef } from './service-ref.js';
// The type makes the compiler refuse a list that misses a field of the active part.
const ACTIVE_FIELDS = {
    cid: true,
    publisher: true,
    handle: true,
    name: true,
    version: true,
    collections: true,
    bodyFormats: true,
    description: true,
    homepage: true,
    bundle: true,
    bundleCheck: true,
    firstSeenAt: true,
    updatedAt: true,
};
/**
 * Whether the status of an editor result of a registry agrees with its content,
 * which the schema cannot say. An `active` result has the `active` part and no
 * `reason`. Any other result has neither that part nor a field of it, so that it
 * carries no record text. Other unknown fields are allowed.
 *
 * Check the result with the validator too: this function does not.
 */
export function isEditorResultConsistent(result) {
    if (result.status === 'active') {
        return result.active !== undefined && result.reason === undefined;
    }
    const fields = result;
    return ['active', ...Object.keys(ACTIVE_FIELDS)].every((name) => fields[name] === undefined);
}
/** The types of the record that can describe the app of a service. */
const APP_TYPES = [profile.main, entry.main];
/**
 * Checks a service record (`registry.service`) that the account `account`, a
 * DID, holds. It fetches nothing: check the app record with its validator, and
 * one proof of the website, before showing the listing. The proofs are in
 * docs/service-listing.md.
 */
export function checkServiceRecord(record, account) {
    const parsed = serviceRecord.main.$safeParse(record);
    if (!parsed.success || !isValidDid(account))
        return 'malformed';
    const { app, kind, url, service } = parsed.value;
    const [, , authority, type, key = '', ...rest] = app.split('/');
    if (authority !== account)
        return 'app-account';
    if (!APP_TYPES.some((known) => known.$type === type) || !isValidRecordKey(key) || rest.length) {
        return 'app-type';
    }
    if (!isHttpsUrl(url))
        return 'url';
    if ((kind === 'layer') !== (service !== undefined))
        return 'service';
    if (service !== undefined && parseServiceRef(service) === undefined)
        return 'service';
    return 'valid';
}
// As above: the compiler refuses a list that misses a field of the active part.
const ACTIVE_SERVICE_FIELDS = {
    cid: true,
    record: true,
    appCid: true,
    app: true,
    host: true,
    proof: true,
    checkedAt: true,
};
/** Whether the records of an active service agree with the result. */
function isActiveServiceConsistent(uri, active) {
    const account = uri.split('/')[2] ?? '';
    if (checkServiceRecord(active.record, account) !== 'valid')
        return false;
    const { app, url } = active.record;
    const type = APP_TYPES.find((known) => known.$type === app.split('/')[3]);
    if (!type?.$safeParse(active.app).success)
        return false;
    if (active.app['accountIndicators'] !== undefined)
        return false;
    return active.host === new URL(url).hostname;
}
/**
 * Whether a service result of a registry agrees with itself, which the schema
 * cannot say. An `active` result has the `active` part and no `reason`, and in
 * that part: the service record passes `checkServiceRecord` for the account in
 * `uri`, `app` is a valid record of the type that the service record names,
 * without `accountIndicators`, and `host` is that of the record's `url`. Any
 * other result has neither the part nor a field of it.
 *
 * Check the result with the validator too: this function does not. Pass the
 * records as the client parses them, with blobs and links not left as JSON.
 * The function cannot tell whether the proof passed.
 */
export function isServiceResultConsistent(result) {
    if (result.status === 'active') {
        return (result.active !== undefined &&
            result.reason === undefined &&
            isActiveServiceConsistent(result.uri, result.active));
    }
    const fields = result;
    return ['active', ...Object.keys(ACTIVE_SERVICE_FIELDS)].every((name) => fields[name] === undefined);
}
