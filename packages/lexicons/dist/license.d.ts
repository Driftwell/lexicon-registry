/** How "all rights reserved" is written in `license`. */
export declare const ALL_RIGHTS_RESERVED = "LicenseRef-AllRightsReserved";
/**
 * Whether `license` is an SPDX license identifier, deprecated ones included, or
 * "all rights reserved". Case-sensitive; expressions such as `A OR B` are refused.
 */
export declare function isLicenseValue(license: string): boolean;
/**
 * Whether a license statement counts: it must be in the account of its subject.
 *
 * @param statementUri The `at://` address of the statement itself.
 */
export declare function statementCounts(statementUri: string, statement: {
    subject: {
        uri: string;
    };
}): boolean;
/**
 * Whether a license statement or origin tag applies to the version shown: both
 * the URI and the CID of its `subject` must be those of that version.
 */
export declare function appliesToVersion(record: {
    subject: {
        uri: string;
        cid: string;
    };
}, shown: {
    uri: string;
    cid: string;
}): boolean;
