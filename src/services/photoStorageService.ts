import type { LocalFirstClient } from 'local-lite';
import type { BlobRecord, SaveBlobOptions } from 'local-lite/storage';

const CHILD_AVATAR_PREFIX = 'child-avatar:';

export function childPhotoKey(childId: string): string {
  return `${CHILD_AVATAR_PREFIX}${childId}`;
}

/**
 * Saves a child's profile photo into local-lite managed blob storage
 * (backed by ExpoFileDriver on device disk + metadata in `_local_blobs`).
 */
export async function saveChildPhoto(
  client: LocalFirstClient,
  childId: string,
  sourceUri: string,
  mimeType: string = 'image/jpeg',
): Promise<BlobRecord> {
  return client.storage.saveFromUri(childPhotoKey(childId), sourceUri, {
    bucket: 'avatars',
    name: `${childId}.jpg`,
    mimeType,
    metadata: { childId, kind: 'child_avatar' },
  });
}

/** Returns the local `file://` URI for a stored child photo, or null if none. */
export async function getChildPhotoUri(
  client: LocalFirstClient,
  childId: string,
): Promise<string | null> {
  return client.storage.getLocalUri(childPhotoKey(childId));
}

/** Removes a stored child photo from disk and `_local_blobs`. */
export async function deleteChildPhoto(
  client: LocalFirstClient,
  childId: string,
): Promise<void> {
  await client.storage.delete(childPhotoKey(childId));
}

/** Saves an arbitrary medical attachment (e.g. lab report, prescription photo). */
export async function saveHealthAttachment(
  client: LocalFirstClient,
  key: string,
  sourceUri: string,
  options?: SaveBlobOptions,
): Promise<BlobRecord> {
  return client.storage.saveFromUri(key, sourceUri, {
    bucket: 'attachments',
    ...options,
  });
}

/** Lists all stored health attachments and photos. */
export async function listHealthAttachments(
  client: LocalFirstClient,
  bucket?: string,
): Promise<BlobRecord[]> {
  return client.storage.list(bucket ? { bucket } : undefined);
}
