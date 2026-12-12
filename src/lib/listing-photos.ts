/**
 * A room's photos live in the private `listing-photos` bucket, one folder per
 * member, and only their paths are kept on the listing. The post form and the
 * edit screen share the bucket, the limits and the path shape here, so a photo
 * uploaded while editing lands where the reader's signed URL expects it.
 */

export const PHOTO_BUCKET = "listing-photos";

/** How many photos a room may have. */
export const MAX_PHOTOS = 8;

/** How large one photo may be. */
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

/** Whether a chosen file may be uploaded: an image within the size limit. */
export function isPhotoFile(file: File): boolean {
  return file.size <= MAX_PHOTO_BYTES && file.type.startsWith("image/");
}

/** Where a new photo is stored: the member's own folder, a fresh name. */
export function photoPath(userId: string, file: File): string {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
  return `${userId}/${crypto.randomUUID()}.${extension}`;
}
