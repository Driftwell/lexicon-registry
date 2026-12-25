import { l } from "@atproto/lex";
declare const $nsid = "community.lexicon.app.defs";
type $nsid = typeof $nsid;
export { $nsid };
/** A labeled URI associated with an app. */
type Link = {
    $type?: "community.lexicon.app.defs#link";
    /**
     * Destination URI.
     */
    "uri": l.UriString;
    /**
     * Known role of this link, if any.
     */
    "role"?: LinkRole;
    /**
     * Human-readable label for the URI.
     */
    "label"?: string;
};
export type { Link };
/** A labeled URI associated with an app. */
declare const link: l.TypedObjectSchema<"community.lexicon.app.defs#link", l.Validator<Link, Link>>;
export { link };
/** An image associated with an app, including accessibility and display metadata. Exactly one of `image` (ATProto blob) or `uri` (remote URL) MUST be present. Consumers SHOULD ignore image items that have neither or both. */
type Image = {
    $type?: "community.lexicon.app.defs#image";
    /**
     * Alt text description of the image, for accessibility.
     */
    "alt": string;
    /**
     * Remote image URI.
     */
    "uri"?: l.UriString;
    /**
     * The raw image file.
     */
    "image"?: l.BlobRef;
    /**
     * How directories and stores should use the image. Omit this field when no known purpose fits.
     */
    "purpose"?: "community.lexicon.app.defs#purposeIcon" | "community.lexicon.app.defs#purposeLogo" | "community.lexicon.app.defs#purposeHero" | "community.lexicon.app.defs#purposeScreenshot" | "community.lexicon.app.defs#purposeBanner" | "community.lexicon.app.defs#purposeSocialCard" | "community.lexicon.app.defs#purposeAppStore" | "community.lexicon.app.defs#purposeAd" | l.UnknownString;
    "aspectRatio"?: AspectRatio;
};
export type { Image };
/** An image associated with an app, including accessibility and display metadata. Exactly one of `image` (ATProto blob) or `uri` (remote URL) MUST be present. Consumers SHOULD ignore image items that have neither or both. */
declare const image: l.TypedObjectSchema<"community.lexicon.app.defs#image", l.Validator<Image, Image>>;
export { image };
/** Current release or maintenance status of an app. */
type Status = "community.lexicon.app.defs#unreleased" | "community.lexicon.app.defs#preview" | "community.lexicon.app.defs#released" | "community.lexicon.app.defs#unmaintained" | "community.lexicon.app.defs#discontinued" | l.UnknownString;
export type { Status };
/** Current release or maintenance status of an app. */
declare const status: l.StringSchema<{
    knownValues: ["community.lexicon.app.defs#unreleased", "community.lexicon.app.defs#preview", "community.lexicon.app.defs#released", "community.lexicon.app.defs#unmaintained", "community.lexicon.app.defs#discontinued"];
}>;
export { status };
/** The app is available as an alpha, beta, early access, or preview release. */
declare const preview: l.TokenSchema<"community.lexicon.app.defs#preview">;
export { preview };
/** The app is available as an alpha, beta, early access, or preview release. */
declare const Preview: "community.lexicon.app.defs#preview";
/** The app is available as an alpha, beta, early access, or preview release. */
type Preview = typeof Preview;
export { Preview };
/** Known role of a link associated with an app. */
type LinkRole = "community.lexicon.app.defs#linkRoleWebsite" | "community.lexicon.app.defs#linkRoleWebManifest" | "community.lexicon.app.defs#linkRolePrivacyPolicy" | "community.lexicon.app.defs#linkRoleTermsOfService" | "community.lexicon.app.defs#linkRoleSupport" | "community.lexicon.app.defs#linkRoleSourceCode" | "community.lexicon.app.defs#linkRoleDocs" | "community.lexicon.app.defs#linkRoleChangelog" | "community.lexicon.app.defs#linkRoleStatus" | "community.lexicon.app.defs#linkRoleAppStore" | "community.lexicon.app.defs#linkRolePlayStore" | "community.lexicon.app.defs#linkRoleFDroid" | l.UnknownString;
export type { LinkRole };
/** Known role of a link associated with an app. */
declare const linkRole: l.StringSchema<{
    knownValues: ["community.lexicon.app.defs#linkRoleWebsite", "community.lexicon.app.defs#linkRoleWebManifest", "community.lexicon.app.defs#linkRolePrivacyPolicy", "community.lexicon.app.defs#linkRoleTermsOfService", "community.lexicon.app.defs#linkRoleSupport", "community.lexicon.app.defs#linkRoleSourceCode", "community.lexicon.app.defs#linkRoleDocs", "community.lexicon.app.defs#linkRoleChangelog", "community.lexicon.app.defs#linkRoleStatus", "community.lexicon.app.defs#linkRoleAppStore", "community.lexicon.app.defs#linkRolePlayStore", "community.lexicon.app.defs#linkRoleFDroid"];
}>;
export { linkRole };
/** Platform where an app is available. */
type Platform = "community.lexicon.app.defs#platformWeb" | "community.lexicon.app.defs#platformIOS" | "community.lexicon.app.defs#platformAndroid" | "community.lexicon.app.defs#platformMacOS" | "community.lexicon.app.defs#platformWindows" | "community.lexicon.app.defs#platformLinux" | "community.lexicon.app.defs#platformCLI" | l.UnknownString;
export type { Platform };
/** Platform where an app is available. */
declare const platform: l.StringSchema<{
    knownValues: ["community.lexicon.app.defs#platformWeb", "community.lexicon.app.defs#platformIOS", "community.lexicon.app.defs#platformAndroid", "community.lexicon.app.defs#platformMacOS", "community.lexicon.app.defs#platformWindows", "community.lexicon.app.defs#platformLinux", "community.lexicon.app.defs#platformCLI"];
}>;
export { platform };
/** The app is generally available. */
declare const released: l.TokenSchema<"community.lexicon.app.defs#released">;
export { released };
/** The app is generally available. */
declare const Released: "community.lexicon.app.defs#released";
/** The app is generally available. */
type Released = typeof Released;
export { Released };
/** A promotional or advertising image. */
declare const purposeAd: l.TokenSchema<"community.lexicon.app.defs#purposeAd">;
export { purposeAd };
/** A promotional or advertising image. */
declare const PurposeAd: "community.lexicon.app.defs#purposeAd";
/** A promotional or advertising image. */
type PurposeAd = typeof PurposeAd;
export { PurposeAd };
/** The app has been announced but is not yet available. */
declare const unreleased: l.TokenSchema<"community.lexicon.app.defs#unreleased">;
export { unreleased };
/** The app has been announced but is not yet available. */
declare const Unreleased: "community.lexicon.app.defs#unreleased";
/** The app has been announced but is not yet available. */
type Unreleased = typeof Unreleased;
export { Unreleased };
/** width:height represents an aspect ratio. It may be approximate. */
type AspectRatio = {
    $type?: "community.lexicon.app.defs#aspectRatio";
    "width": number;
    "height": number;
};
export type { AspectRatio };
/** width:height represents an aspect ratio. It may be approximate. */
declare const aspectRatio: l.TypedObjectSchema<"community.lexicon.app.defs#aspectRatio", l.Validator<AspectRatio, AspectRatio>>;
export { aspectRatio };
/** Command line interface. */
declare const platformCLI: l.TokenSchema<"community.lexicon.app.defs#platformCLI">;
export { platformCLI };
/** Command line interface. */
declare const PlatformCli: "community.lexicon.app.defs#platformCLI";
/** Command line interface. */
type PlatformCli = typeof PlatformCli;
export { PlatformCli };
/** iOS app. */
declare const platformIOS: l.TokenSchema<"community.lexicon.app.defs#platformIOS">;
export { platformIOS };
/** iOS app. */
declare const PlatformIos: "community.lexicon.app.defs#platformIOS";
/** iOS app. */
type PlatformIos = typeof PlatformIos;
export { PlatformIos };
/** Web app or website. */
declare const platformWeb: l.TokenSchema<"community.lexicon.app.defs#platformWeb">;
export { platformWeb };
/** Web app or website. */
declare const PlatformWeb: "community.lexicon.app.defs#platformWeb";
/** Web app or website. */
type PlatformWeb = typeof PlatformWeb;
export { PlatformWeb };
/** A large promotional or feature image, typically used at the top of a directory listing. */
declare const purposeHero: l.TokenSchema<"community.lexicon.app.defs#purposeHero">;
export { purposeHero };
/** A large promotional or feature image, typically used at the top of a directory listing. */
declare const PurposeHero: "community.lexicon.app.defs#purposeHero";
/** A large promotional or feature image, typically used at the top of a directory listing. */
type PurposeHero = typeof PurposeHero;
export { PurposeHero };
/** A small square icon representing the app, typically used in launchers, lists, and tab bars. */
declare const purposeIcon: l.TokenSchema<"community.lexicon.app.defs#purposeIcon">;
export { purposeIcon };
/** A small square icon representing the app, typically used in launchers, lists, and tab bars. */
declare const PurposeIcon: "community.lexicon.app.defs#purposeIcon";
/** A small square icon representing the app, typically used in launchers, lists, and tab bars. */
type PurposeIcon = typeof PurposeIcon;
export { PurposeIcon };
/** A logotype or wordmark for the app. */
declare const purposeLogo: l.TokenSchema<"community.lexicon.app.defs#purposeLogo">;
export { purposeLogo };
/** A logotype or wordmark for the app. */
declare const PurposeLogo: "community.lexicon.app.defs#purposeLogo";
/** A logotype or wordmark for the app. */
type PurposeLogo = typeof PurposeLogo;
export { PurposeLogo };
/** The app is no longer available or supported. */
declare const discontinued: l.TokenSchema<"community.lexicon.app.defs#discontinued">;
export { discontinued };
/** The app is no longer available or supported. */
declare const Discontinued: "community.lexicon.app.defs#discontinued";
/** The app is no longer available or supported. */
type Discontinued = typeof Discontinued;
export { Discontinued };
/** Documentation. */
declare const linkRoleDocs: l.TokenSchema<"community.lexicon.app.defs#linkRoleDocs">;
export { linkRoleDocs };
/** Documentation. */
declare const LinkRoleDocs: "community.lexicon.app.defs#linkRoleDocs";
/** Documentation. */
type LinkRoleDocs = typeof LinkRoleDocs;
export { LinkRoleDocs };
/** The app may still be available, but is no longer actively maintained. */
declare const unmaintained: l.TokenSchema<"community.lexicon.app.defs#unmaintained">;
export { unmaintained };
/** The app may still be available, but is no longer actively maintained. */
declare const Unmaintained: "community.lexicon.app.defs#unmaintained";
/** The app may still be available, but is no longer actively maintained. */
type Unmaintained = typeof Unmaintained;
export { Unmaintained };
/** Linux app. */
declare const platformLinux: l.TokenSchema<"community.lexicon.app.defs#platformLinux">;
export { platformLinux };
/** Linux app. */
declare const PlatformLinux: "community.lexicon.app.defs#platformLinux";
/** Linux app. */
type PlatformLinux = typeof PlatformLinux;
export { PlatformLinux };
/** macOS app. */
declare const platformMacOS: l.TokenSchema<"community.lexicon.app.defs#platformMacOS">;
export { platformMacOS };
/** macOS app. */
declare const PlatformMacOs: "community.lexicon.app.defs#platformMacOS";
/** macOS app. */
type PlatformMacOs = typeof PlatformMacOs;
export { PlatformMacOs };
/** A wide banner image, such as a header image for a profile or listing page. */
declare const purposeBanner: l.TokenSchema<"community.lexicon.app.defs#purposeBanner">;
export { purposeBanner };
/** A wide banner image, such as a header image for a profile or listing page. */
declare const PurposeBanner: "community.lexicon.app.defs#purposeBanner";
/** A wide banner image, such as a header image for a profile or listing page. */
type PurposeBanner = typeof PurposeBanner;
export { PurposeBanner };
/** Self-declared AT Protocol lexicon interoperability signals. */
type LexiconInterop = {
    $type?: "community.lexicon.app.defs#lexiconInterop";
    /**
     * Lexicon collections this app reads, displays, imports, or otherwise consumes.
     */
    "consumes"?: (l.NsidString)[];
    /**
     * Lexicon collections this app creates or publishes records for.
     */
    "produces"?: (l.NsidString)[];
};
export type { LexiconInterop };
/** Self-declared AT Protocol lexicon interoperability signals. */
declare const lexiconInterop: l.TypedObjectSchema<"community.lexicon.app.defs#lexiconInterop", l.Validator<LexiconInterop, LexiconInterop>>;
export { lexiconInterop };
/** F-Droid listing. */
declare const linkRoleFDroid: l.TokenSchema<"community.lexicon.app.defs#linkRoleFDroid">;
export { linkRoleFDroid };
/** F-Droid listing. */
declare const LinkRoleFDroid: "community.lexicon.app.defs#linkRoleFDroid";
/** F-Droid listing. */
type LinkRoleFDroid = typeof LinkRoleFDroid;
export { LinkRoleFDroid };
/** Service status page. */
declare const linkRoleStatus: l.TokenSchema<"community.lexicon.app.defs#linkRoleStatus">;
export { linkRoleStatus };
/** Service status page. */
declare const LinkRoleStatus: "community.lexicon.app.defs#linkRoleStatus";
/** Service status page. */
type LinkRoleStatus = typeof LinkRoleStatus;
export { LinkRoleStatus };
/** Support, help, or contact page. */
declare const linkRoleSupport: l.TokenSchema<"community.lexicon.app.defs#linkRoleSupport">;
export { linkRoleSupport };
/** Support, help, or contact page. */
declare const LinkRoleSupport: "community.lexicon.app.defs#linkRoleSupport";
/** Support, help, or contact page. */
type LinkRoleSupport = typeof LinkRoleSupport;
export { LinkRoleSupport };
/** Primary website or landing page. */
declare const linkRoleWebsite: l.TokenSchema<"community.lexicon.app.defs#linkRoleWebsite">;
export { linkRoleWebsite };
/** Primary website or landing page. */
declare const LinkRoleWebsite: "community.lexicon.app.defs#linkRoleWebsite";
/** Primary website or landing page. */
type LinkRoleWebsite = typeof LinkRoleWebsite;
export { LinkRoleWebsite };
/** Android app. */
declare const platformAndroid: l.TokenSchema<"community.lexicon.app.defs#platformAndroid">;
export { platformAndroid };
/** Android app. */
declare const PlatformAndroid: "community.lexicon.app.defs#platformAndroid";
/** Android app. */
type PlatformAndroid = typeof PlatformAndroid;
export { PlatformAndroid };
/** Windows app. */
declare const platformWindows: l.TokenSchema<"community.lexicon.app.defs#platformWindows">;
export { platformWindows };
/** Windows app. */
declare const PlatformWindows: "community.lexicon.app.defs#platformWindows";
/** Windows app. */
type PlatformWindows = typeof PlatformWindows;
export { PlatformWindows };
/** A promotional image formatted for a native app store listing. */
declare const purposeAppStore: l.TokenSchema<"community.lexicon.app.defs#purposeAppStore">;
export { purposeAppStore };
/** A promotional image formatted for a native app store listing. */
declare const PurposeAppStore: "community.lexicon.app.defs#purposeAppStore";
/** A promotional image formatted for a native app store listing. */
type PurposeAppStore = typeof PurposeAppStore;
export { PurposeAppStore };
/** A record whose presence in an account can indicate that the account probably uses this app. */
type AccountIndicator = {
    $type?: "community.lexicon.app.defs#accountIndicator";
    /**
     * Optional record key to look for within the collection.
     */
    "rkey"?: l.RecordKeyString;
    /**
     * Record collection to look for in an account repository.
     */
    "collection": l.NsidString;
};
export type { AccountIndicator };
/** A record whose presence in an account can indicate that the account probably uses this app. */
declare const accountIndicator: l.TypedObjectSchema<"community.lexicon.app.defs#accountIndicator", l.Validator<AccountIndicator, AccountIndicator>>;
export { accountIndicator };
/** Apple App Store listing. */
declare const linkRoleAppStore: l.TokenSchema<"community.lexicon.app.defs#linkRoleAppStore">;
export { linkRoleAppStore };
/** Apple App Store listing. */
declare const LinkRoleAppStore: "community.lexicon.app.defs#linkRoleAppStore";
/** Apple App Store listing. */
type LinkRoleAppStore = typeof LinkRoleAppStore;
export { LinkRoleAppStore };
/** Changelog or release notes. */
declare const linkRoleChangelog: l.TokenSchema<"community.lexicon.app.defs#linkRoleChangelog">;
export { linkRoleChangelog };
/** Changelog or release notes. */
declare const LinkRoleChangelog: "community.lexicon.app.defs#linkRoleChangelog";
/** Changelog or release notes. */
type LinkRoleChangelog = typeof LinkRoleChangelog;
export { LinkRoleChangelog };
/** Google Play Store listing. */
declare const linkRolePlayStore: l.TokenSchema<"community.lexicon.app.defs#linkRolePlayStore">;
export { linkRolePlayStore };
/** Google Play Store listing. */
declare const LinkRolePlayStore: "community.lexicon.app.defs#linkRolePlayStore";
/** Google Play Store listing. */
type LinkRolePlayStore = typeof LinkRolePlayStore;
export { LinkRolePlayStore };
/** A screenshot of the app's UI, used in directory and store listings. */
declare const purposeScreenshot: l.TokenSchema<"community.lexicon.app.defs#purposeScreenshot">;
export { purposeScreenshot };
/** A screenshot of the app's UI, used in directory and store listings. */
declare const PurposeScreenshot: "community.lexicon.app.defs#purposeScreenshot";
/** A screenshot of the app's UI, used in directory and store listings. */
type PurposeScreenshot = typeof PurposeScreenshot;
export { PurposeScreenshot };
/** An image sized and formatted for social media sharing previews (Open Graph, Twitter Card, etc.). */
declare const purposeSocialCard: l.TokenSchema<"community.lexicon.app.defs#purposeSocialCard">;
export { purposeSocialCard };
/** An image sized and formatted for social media sharing previews (Open Graph, Twitter Card, etc.). */
declare const PurposeSocialCard: "community.lexicon.app.defs#purposeSocialCard";
/** An image sized and formatted for social media sharing previews (Open Graph, Twitter Card, etc.). */
type PurposeSocialCard = typeof PurposeSocialCard;
export { PurposeSocialCard };
/** Source code repository or source distribution. */
declare const linkRoleSourceCode: l.TokenSchema<"community.lexicon.app.defs#linkRoleSourceCode">;
export { linkRoleSourceCode };
/** Source code repository or source distribution. */
declare const LinkRoleSourceCode: "community.lexicon.app.defs#linkRoleSourceCode";
/** Source code repository or source distribution. */
type LinkRoleSourceCode = typeof LinkRoleSourceCode;
export { LinkRoleSourceCode };
/** Web App Manifest. */
declare const linkRoleWebManifest: l.TokenSchema<"community.lexicon.app.defs#linkRoleWebManifest">;
export { linkRoleWebManifest };
/** Web App Manifest. */
declare const LinkRoleWebManifest: "community.lexicon.app.defs#linkRoleWebManifest";
/** Web App Manifest. */
type LinkRoleWebManifest = typeof LinkRoleWebManifest;
export { LinkRoleWebManifest };
/** Privacy policy. */
declare const linkRolePrivacyPolicy: l.TokenSchema<"community.lexicon.app.defs#linkRolePrivacyPolicy">;
export { linkRolePrivacyPolicy };
/** Privacy policy. */
declare const LinkRolePrivacyPolicy: "community.lexicon.app.defs#linkRolePrivacyPolicy";
/** Privacy policy. */
type LinkRolePrivacyPolicy = typeof LinkRolePrivacyPolicy;
export { LinkRolePrivacyPolicy };
/** Terms of service. */
declare const linkRoleTermsOfService: l.TokenSchema<"community.lexicon.app.defs#linkRoleTermsOfService">;
export { linkRoleTermsOfService };
/** Terms of service. */
declare const LinkRoleTermsOfService: "community.lexicon.app.defs#linkRoleTermsOfService";
/** Terms of service. */
type LinkRoleTermsOfService = typeof LinkRoleTermsOfService;
export { LinkRoleTermsOfService };
