import { test } from "node:test";
import assert from "node:assert/strict";
import { altTextProblem, galleryProblem, cleanGallery, MAX_GALLERY_IMAGES } from "./images.ts";

const img = (altText: unknown, url = "https://example.com/a.jpg") => ({ url, altText });

test("an empty or missing gallery is fine", () => {
  assert.equal(galleryProblem(undefined), null);
  assert.equal(galleryProblem([]), null);
});

test("every image needs alt text, named by its position", () => {
  assert.equal(galleryProblem([img("Gold ring, front view")]), null);
  assert.match(galleryProblem([img("Gold ring"), img(undefined)]) ?? "", /^Image 2 needs alt text/);
  assert.match(galleryProblem([img("   ")]) ?? "", /^Image 1 needs alt text/);
  assert.match(galleryProblem([img("ab")]) ?? "", /at least 3/);
  assert.match(altTextProblem("x".repeat(151), 4) ?? "", /^Image 4 alt text is too long/);
});

test("rejects bad shapes", () => {
  assert.equal(galleryProblem("nope"), "Images must be a list");
  assert.equal(galleryProblem([img("Gold ring", "")]), "Image 1 has no URL");
  assert.match(galleryProblem(Array.from({ length: MAX_GALLERY_IMAGES + 1 }, () => img("Gold ring"))) ?? "", /At most/);
});

test("cleanGallery trims and keeps isPrimary only when given", () => {
  assert.deepEqual(cleanGallery([{ url: " u ", altText: " Gold ring ", publicId: "", isPrimary: true }, { url: "v", altText: "Side" }]), [
    { url: "u", publicId: null, altText: "Gold ring", isPrimary: true },
    { url: "v", publicId: null, altText: "Side" },
  ]);
});
