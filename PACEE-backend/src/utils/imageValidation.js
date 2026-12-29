const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** Identify supported raster image formats from the file contents, never the multipart MIME header. */
export const detectImageMime = (buffer) => {
  if (!Buffer.isBuffer(buffer)) return null;
  if (buffer.length >= 4 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff && buffer[buffer.length - 2] === 0xff && buffer[buffer.length - 1] === 0xd9) return "image/jpeg";
  if (buffer.length >= 33 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    && buffer.readUInt32BE(8) === 13 && buffer.toString("ascii", 12, 16) === "IHDR"
    && buffer.readUInt32BE(16) > 0 && buffer.readUInt32BE(20) > 0
    && buffer.subarray(buffer.length - 12, buffer.length - 8).equals(Buffer.from("IEND"))) return "image/png";
  if (buffer.length >= 20 && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP"
    && buffer.readUInt32LE(4) + 8 <= buffer.length && ["VP8 ", "VP8L", "VP8X"].includes(buffer.toString("ascii", 12, 16))) return "image/webp";
  if (buffer.length >= 14 && ["GIF87a", "GIF89a"].includes(buffer.toString("ascii", 0, 6))
    && buffer.readUInt16LE(6) > 0 && buffer.readUInt16LE(8) > 0 && buffer[buffer.length - 1] === 0x3b) return "image/gif";
  if (buffer.length >= 12 && buffer.toString("ascii", 4, 8) === "ftyp") {
    const brands = [buffer.toString("ascii", 8, 12), buffer.toString("ascii", 12, 16)];
    if (brands.some((brand) => ["avif", "avis"].includes(brand))) return "image/avif";
    if (brands.some((brand) => ["heic", "heix", "hevc", "hevx", "mif1", "msf1"].includes(brand))) return "image/heic";
  }
  return null;
};

export const validateImageUpload = (file) => {
  const buffer = file?.buffer;
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) return { valid: false, error: "Image file is empty or malformed" };
  if (buffer.length > MAX_IMAGE_BYTES) return { valid: false, error: "Image files must be 5 MB or smaller" };
  const detectedMime = detectImageMime(buffer);
  if (!detectedMime) return { valid: false, error: "Unsupported or invalid image content" };
  const declaredMime = typeof file.mimetype === "string" ? file.mimetype.toLowerCase() : "";
  if (declaredMime.startsWith("image/") && declaredMime !== detectedMime && !(detectedMime === "image/jpeg" && declaredMime === "image/pjpeg")) {
    return { valid: false, error: "Image content does not match its declared file type" };
  }
  return { valid: true, mimeType: detectedMime };
};

export const validateImageUploads = (files) => {
  for (const file of files || []) {
    const result = validateImageUpload(file);
    if (!result.valid) return result;
  }
  return { valid: true };
};
