import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';
import type { UploadedImage } from '@avenzo/shared';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';

/**
 * Image storage. Uses Cloudinary when its keys are set, otherwise saves files
 * on this computer so development works with no accounts at all.
 */

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const uploadRoot = path.resolve(env.UPLOAD_DIR);

const cloudinaryReady = Boolean(
  env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET,
);
if (cloudinaryReady) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

type Kind = { ext: string; mime: string };

/** Trust the file's first bytes, not its name or the browser's claimed type. */
export function sniffImage(buf: Buffer): Kind | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)
    return { ext: 'jpg', mime: 'image/jpeg' };
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return { ext: 'png', mime: 'image/png' };
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP')
    return { ext: 'webp', mime: 'image/webp' };
  if (buf.toString('ascii', 4, 12) === 'ftypavif') return { ext: 'avif', mime: 'image/avif' };
  return null;
}

/** Reads width and height from PNG, JPEG and WebP headers without extra libraries. */
export function imageSize(buf: Buffer, kind: Kind): { width: number; height: number } | null {
  try {
    if (kind.ext === 'png') return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    if (kind.ext === 'webp') {
      const chunk = buf.toString('ascii', 12, 16);
      if (chunk === 'VP8X')
        return { width: buf.readUIntLE(24, 3) + 1, height: buf.readUIntLE(27, 3) + 1 };
      if (chunk === 'VP8 ')
        return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
      if (chunk === 'VP8L') {
        const b = buf.readUInt32LE(21);
        return { width: (b & 0x3fff) + 1, height: ((b >> 14) & 0x3fff) + 1 };
      }
    }
    if (kind.ext === 'jpg') {
      let i = 2;
      while (i < buf.length) {
        if (buf[i] !== 0xff) return null;
        const marker = buf[i + 1]!;
        const len = buf.readUInt16BE(i + 2);
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
          return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
        }
        i += 2 + len;
      }
    }
  } catch {
    /* unreadable header: dimensions are optional */
  }
  return null;
}

export function mediaUrl(fileName: string): string {
  const pathPart = `/api/v1/media/${fileName}`;
  return env.PUBLIC_API_URL ? `${env.PUBLIC_API_URL.replace(/\/$/, '')}${pathPart}` : pathPart;
}

export async function storeImage(buf: Buffer): Promise<UploadedImage> {
  const kind = sniffImage(buf);
  if (!kind) throw AppError.badRequest('Upload a JPG, PNG, WebP or AVIF image');
  const size = imageSize(buf, kind);
  if (size && (size.width < 200 || size.height < 200)) {
    throw AppError.badRequest(
      'Image is too small. Use at least 200 × 200 pixels, ideally 1200 × 1500.',
    );
  }

  if (cloudinaryReady) {
    const result = await new Promise<{
      secure_url: string;
      public_id: string;
      width: number;
      height: number;
    }>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ folder: 'avenzo/products', resource_type: 'image' }, (err, res) =>
          err || !res ? reject(err ?? new Error('Cloudinary upload failed')) : resolve(res),
        )
        .end(buf);
    });
    return {
      url: result.secure_url,
      publicId: result.public_id,
      width: result.width,
      height: result.height,
    };
  }

  const fileName = `${randomUUID()}.${kind.ext}`;
  await mkdir(uploadRoot, { recursive: true });
  await writeFile(path.join(uploadRoot, fileName), buf);
  return {
    url: mediaUrl(fileName),
    publicId: fileName,
    width: size?.width ?? null,
    height: size?.height ?? null,
  };
}
