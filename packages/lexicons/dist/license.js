import current from 'spdx-license-ids/index.json' with { type: 'json' };
import deprecated from 'spdx-license-ids/deprecated.json' with { type: 'json' };
/** How "all rights reserved" is written in `license`. */
export const ALL_RIGHTS_RESERVED = 'LicenseRef-AllRightsReserved';
const values = new Set([...current, ...deprecated, ALL_RIGHTS_RESERVED]);
/**
 * Whether `license` is an SPDX license identifier, deprecated ones included, or
 * "all rights reserved". Case-sensitive; expressions such as `A OR B` are refused.
 */
export function isLicenseValue(license) {
    return values.has(license);
}
/** The DID in an `at://` address, if it names its account by DID. */
function accountOf(uri) {
    return /^at:\/\/(did:[a-z]+:[A-Za-z0-9._:%-]+)(?:\/|$)/.exec(uri)?.[1];
}
/**
 * Whether a license statement counts: it must be in the account of its subject.
 *
 * @param statementUri The `at://` address of the statement itself.
 */
export function statementCounts(statementUri, statement) {
    const account = accountOf(statementUri);
    return account !== undefined && account === accountOf(statement.subject.uri);
}
/**
 * Whether a license statement or origin tag applies to the version shown: both
 * the URI and the CID of its `subject` must be those of that version.
 */
export function appliesToVersion(record, shown) {
    return record.subject.uri === shown.uri && record.subject.cid === shown.cid;
}
