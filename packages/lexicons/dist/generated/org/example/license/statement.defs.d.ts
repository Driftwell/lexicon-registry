import { l } from "@atproto/lex";
import * as RepoStrongRef from "../../../com/atproto/repo/strongRef.defs.js";
declare const $nsid = "org.example.license.statement";
type $nsid = typeof $nsid;
export { $nsid };
/** How others may reuse one exact version of a public record. It counts only if it is in the same account as the subject. Each new version of the subject needs its own statement. */
type Main = {
    $type: "org.example.license.statement";
    /**
     * The exact version of the record that is licensed.
     */
    "subject": RepoStrongRef.Main;
    /**
     * An SPDX license identifier, case-sensitive, or 'LicenseRef-AllRightsReserved' for all rights reserved. No other value or expression.
     */
    "license": "CC0-1.0" | "CC-BY-4.0" | "CC-BY-SA-4.0" | "CC-BY-NC-4.0" | "CC-BY-NC-SA-4.0" | "CC-BY-ND-4.0" | "CC-BY-NC-ND-4.0" | "MIT" | "Apache-2.0" | "LicenseRef-AllRightsReserved" | l.UnknownString;
    /**
     * How to credit the author.
     */
    "attribution"?: string;
    "createdAt": l.DatetimeString;
};
export type { Main };
/** How others may reuse one exact version of a public record. It counts only if it is in the same account as the subject. Each new version of the subject needs its own statement. */
declare const main: l.RecordSchema<"tid", "org.example.license.statement", l.Validator<Omit<Main, "$type">, Omit<Main, "$type">>>;
export { main };
declare const $type = "org.example.license.statement";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends {
    $type?: unknown;
}>(value: TValue) => value is l.TypedRecord<"org.example.license.statement", TValue>;
export declare const $build: {
    (input: Omit<Omit<Main, "$type">, "$type">): {
        subject: RepoStrongRef.Main;
        createdAt: l.DatetimeString;
        license: "CC0-1.0" | "CC-BY-4.0" | "CC-BY-SA-4.0" | "CC-BY-NC-4.0" | "CC-BY-NC-SA-4.0" | "CC-BY-ND-4.0" | "CC-BY-NC-ND-4.0" | "MIT" | "Apache-2.0" | "LicenseRef-AllRightsReserved" | l.UnknownString;
        attribution?: string | undefined;
        $type: "org.example.license.statement";
    };
    (input: Omit<Omit<Main, "$type">, "$type">): {
        subject: RepoStrongRef.Main;
        createdAt: l.DatetimeString;
        license: "CC0-1.0" | "CC-BY-4.0" | "CC-BY-SA-4.0" | "CC-BY-NC-4.0" | "CC-BY-NC-SA-4.0" | "CC-BY-ND-4.0" | "CC-BY-NC-ND-4.0" | "MIT" | "Apache-2.0" | "LicenseRef-AllRightsReserved" | l.UnknownString;
        attribution?: string | undefined;
        $type: "org.example.license.statement";
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    subject: RepoStrongRef.Main;
    createdAt: l.DatetimeString;
    license: "CC0-1.0" | "CC-BY-4.0" | "CC-BY-SA-4.0" | "CC-BY-NC-4.0" | "CC-BY-NC-SA-4.0" | "CC-BY-ND-4.0" | "CC-BY-NC-ND-4.0" | "MIT" | "Apache-2.0" | "LicenseRef-AllRightsReserved" | l.UnknownString;
    attribution?: string | undefined;
    $type: "org.example.license.statement";
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    subject: RepoStrongRef.Main;
    createdAt: l.DatetimeString;
    license: "CC0-1.0" | "CC-BY-4.0" | "CC-BY-SA-4.0" | "CC-BY-NC-4.0" | "CC-BY-NC-SA-4.0" | "CC-BY-ND-4.0" | "CC-BY-NC-ND-4.0" | "MIT" | "Apache-2.0" | "LicenseRef-AllRightsReserved" | l.UnknownString;
    attribution?: string | undefined;
    $type: "org.example.license.statement";
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    subject: RepoStrongRef.Main;
    createdAt: l.DatetimeString;
    license: "CC0-1.0" | "CC-BY-4.0" | "CC-BY-SA-4.0" | "CC-BY-NC-4.0" | "CC-BY-NC-SA-4.0" | "CC-BY-ND-4.0" | "CC-BY-NC-ND-4.0" | "MIT" | "Apache-2.0" | "LicenseRef-AllRightsReserved" | l.UnknownString;
    attribution?: string | undefined;
    $type: "org.example.license.statement";
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    subject: RepoStrongRef.Main;
    createdAt: l.DatetimeString;
    license: "CC0-1.0" | "CC-BY-4.0" | "CC-BY-SA-4.0" | "CC-BY-NC-4.0" | "CC-BY-NC-SA-4.0" | "CC-BY-ND-4.0" | "CC-BY-NC-ND-4.0" | "MIT" | "Apache-2.0" | "LicenseRef-AllRightsReserved" | l.UnknownString;
    attribution?: string | undefined;
    $type: "org.example.license.statement";
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    subject: RepoStrongRef.Main;
    createdAt: l.DatetimeString;
    license: "CC0-1.0" | "CC-BY-4.0" | "CC-BY-SA-4.0" | "CC-BY-NC-4.0" | "CC-BY-NC-SA-4.0" | "CC-BY-ND-4.0" | "CC-BY-NC-ND-4.0" | "MIT" | "Apache-2.0" | "LicenseRef-AllRightsReserved" | l.UnknownString;
    attribution?: string | undefined;
    $type: "org.example.license.statement";
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    subject: RepoStrongRef.Main;
    createdAt: l.DatetimeString;
    license: "CC0-1.0" | "CC-BY-4.0" | "CC-BY-SA-4.0" | "CC-BY-NC-4.0" | "CC-BY-NC-SA-4.0" | "CC-BY-ND-4.0" | "CC-BY-NC-ND-4.0" | "MIT" | "Apache-2.0" | "LicenseRef-AllRightsReserved" | l.UnknownString;
    attribution?: string | undefined;
    $type: "org.example.license.statement";
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    subject: RepoStrongRef.Main;
    createdAt: l.DatetimeString;
    license: "CC0-1.0" | "CC-BY-4.0" | "CC-BY-SA-4.0" | "CC-BY-NC-4.0" | "CC-BY-NC-SA-4.0" | "CC-BY-ND-4.0" | "CC-BY-NC-ND-4.0" | "MIT" | "Apache-2.0" | "LicenseRef-AllRightsReserved" | l.UnknownString;
    attribution?: string | undefined;
    $type: "org.example.license.statement";
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    subject: RepoStrongRef.Main;
    createdAt: l.DatetimeString;
    license: "CC0-1.0" | "CC-BY-4.0" | "CC-BY-SA-4.0" | "CC-BY-NC-4.0" | "CC-BY-NC-SA-4.0" | "CC-BY-ND-4.0" | "CC-BY-NC-ND-4.0" | "MIT" | "Apache-2.0" | "LicenseRef-AllRightsReserved" | l.UnknownString;
    attribution?: string | undefined;
    $type: "org.example.license.statement";
}>;
