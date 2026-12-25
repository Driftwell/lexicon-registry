# Images in articles

An article body is [`at.markpub.markdown`](https://lexicon.garden/lexicon/did:plc:kfxbexqtvw76572grhv2f3on/at.markpub.markdown), which has no field for image blobs. A PDS deletes a blob that no record refers to. The object `org.example.content.images` keeps the blobs of the images that the text shows. The [official PDS code](https://github.com/bluesky-social/atproto/blob/main/packages/pds/src/repo/prepare.ts) looks for blob references in the whole record (checked on 2026-12-24).

## Place

It is an entry of Markpub's `frontMatter` list, inside the article. That list is an open union, made for data that describes the text, so the record stays valid Markpub, and text and images are saved in one write. The validator of the article does not check this entry: use the matching function or the item validator.

```json
{
  "$type": "at.markpub.markdown",
  "text": {
    "markdown": "![A red door](https://pds.example/xrpc/com.atproto.sync.getBlob?did=did:plc:ana&cid=bafkrei...)"
  },
  "frontMatter": [
    {
      "$type": "org.example.content.images",
      "items": [
        {
          "src": "https://pds.example/xrpc/com.atproto.sync.getBlob?did=did:plc:ana&cid=bafkrei...",
          "image": { "$type": "blob", "ref": { "$link": "bafkrei..." }, "mimeType": "image/jpeg", "size": 52000 },
          "aspectRatio": { "width": 4, "height": 3 }
        }
      ]
    }
  ]
}
```

`items` has at most 100 entries. Each has `src` (required), `image` (required: a JPEG, PNG, WebP or GIF blob) and an optional `aspectRatio`.

## `src` and the text

- The text shows an image with normal Markdown, `![alternative text](address)`. Reference images (`![text][label]`) count too. A raw HTML `<img>` does not.
- `src` holds exactly the same address. The two are compared as written, after Markdown's escapes and entities are read, with no other normalization.
- The address is the image's public `com.atproto.sync.getBlob` URL on the author's PDS, so readers that do not know this object can still try to show it.
- Any `https:` address is accepted. A test with real readers comes later: if one shows images from an ordinary web server but not from a PDS, the address will be a permanent one on the blog's own server. The blobs stay in the article, and `src` still equals the address in the text.
- The alternative text stays only in the Markdown.

## Showing an image

Our readers do not load `src`. They use it only to find the item, then get the blob by its CID from the **current** PDS of the account that holds the article. So images still work after the author moves to another PDS. In other readers, a PDS address then stops working.

## Saving an article

Apps that save an article:

- MUST keep the items they do not understand, and fields they do not know, in items and in other `frontMatter` entries;
- MUST remove an item only when its image is no longer in the text.

## Republished copies

A copy keeps the text and every `src` unchanged, and holds the blobs in the republisher's account. So a reader of the copy gets each blob from the republisher's PDS, although `src` names the author's.

## Matching

`matchImages(body, blobText)` matches the images of the text with the items. It loads nothing. It takes the body decoded, as the validators do, and for a body with `textBlob` the caller passes in the text.

| Result | Meaning |
| --- | --- |
| `matched` | An image of the text and its valid item |
| `unusedItems` | Items whose `src` no image has. A code block or a plain link is not an image |
| `unmatchedImages` | Images with no item. An external image is one, so this is not by itself a failure |
| `problems` | `invalid-item`, `repeated-src`, `not-https`, or `invalid-object` (no list, or more than 100 items) |

## Why the object is a draft

If a test shows that a reader breaks on `frontMatter` or shows it as text, a separate record will hold the same `items` and the article's address. It is not built. Until the test, the type is `draft`, so it cannot be published to the network.
