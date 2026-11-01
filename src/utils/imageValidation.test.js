import { test } from "node:test";
import assert from "node:assert/strict";
import { detectImageMime, validateImageUpload, validateImageUploads } from "./imageValidation.js";

const png = () => {
  const buffer = Buffer.alloc(45);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buffer);
  buffer.writeUInt32BE(13, 8);
  buffer.write("IHDR", 12, "ascii");
  buffer.writeUInt32BE(1, 16);
  buffer.writeUInt32BE(1, 20);
  buffer[24] = 8;
  buffer.write("IEND", 33, "ascii");
  return buffer;
};

test("detects PNG and JPEG signatures from bytes", () => {
  assert.equal(detectImageMime(png()), "image/png");
  assert.equal(detectImageMime(Buffer.from([0xff, 0xd8, 0xff, 0, 0xff, 0xd9])), "image/jpeg");
});

test("rejects MIME-spoofed non-image data and mismatched declared image types", () => {
  assert.equal(validateImageUpload({ buffer: Buffer.from("<script>alert(1)</script>"), mimetype: "image/png" }).valid, false);
  assert.equal(validateImageUpload({ buffer: png(), mimetype: "image/jpeg" }).valid, false);
});

test("rejects truncated signatures, empty files, and oversized files", () => {
  assert.equal(validateImageUpload({ buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47]), mimetype: "image/png" }).valid, false);
  assert.equal(validateImageUpload({ buffer: Buffer.alloc(0) }).valid, false);
  assert.equal(validateImageUpload({ buffer: Buffer.alloc(5 * 1024 * 1024 + 1) }).valid, false);
});

test("validates every gallery/venue image before upload", () => {
  assert.equal(validateImageUploads([{ buffer: png(), mimetype: "image/png" }]).valid, true);
  assert.equal(validateImageUploads([{ buffer: png(), mimetype: "image/png" }, { buffer: Buffer.from("not an image") }]).valid, false);
});
