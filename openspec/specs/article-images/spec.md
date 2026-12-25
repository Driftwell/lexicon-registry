# article-images Specification

## Purpose

Keeps the image blobs of a Markdown article inside the article record, so that the PDS does not delete them.

## Requirements

### Requirement: Images object
`org.example.content.images` SHALL be an object, state `draft`, placed in the `frontMatter` list of `at.markpub.markdown`, with `items`: at most 100 entries, each requiring `src` and an `image` blob (JPEG, PNG, WebP or GIF), with an optional `aspectRatio`.

#### Scenario: Article with two images
- **WHEN** an article with a Markpub body, two Markdown images and two matching items is validated and matched
- **THEN** the record stays valid and both images match

#### Scenario: SVG blob
- **WHEN** an item holds an `image/svg+xml` blob
- **THEN** the matching rule reports it as invalid

### Requirement: Matching images to items
The matching rule SHALL match each Markdown image address with the item whose `src` is exactly that address. It SHALL report items without an image in the text, images without an item, invalid items, repeated `src` values and a `src` that is not `https:`. It MUST NOT load any address.

#### Scenario: Unused item
- **WHEN** an item's `src` appears in no image of the text, or only in a code block or a plain link
- **THEN** it is reported as without an image

#### Scenario: External image
- **WHEN** the text shows an image that has no item
- **THEN** it is reported as without an item, which is not by itself a failure

#### Scenario: Items not understood
- **WHEN** the article has other `frontMatter` entries or extra fields in an item
- **THEN** the rule accepts them and changes nothing

### Requirement: Image rules are documented
`docs/images.md` SHALL give the rules for `src`, loading blobs by CID from the author's current PDS, alternative text, republished copies, keeping unknown items, removing items, and why the object is a draft.

#### Scenario: Implementing an editor
- **WHEN** a developer follows the document
- **THEN** they know which items to keep and which to remove when saving

### Requirement: The draft state is visible to consumers
The description of `org.example.content.images` SHALL say that it is a draft whose final form depends on tests with real readers.

#### Scenario: Reading the schema
- **WHEN** a consumer reads the Lexicon or the generated type's comment
- **THEN** they see that it is a draft and may change
