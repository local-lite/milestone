import type { LocalFirstClient } from 'local-lite';
import type { BlobRecord } from 'local-lite/storage';

const CHILD_AVATAR_PREFIX = 'child-avatar:';

export function childPhotoKey(childId: string): string {
  return `${CHILD_AVATAR_PREFIX}${childId}`;
}

/**
 * Saves a child's profile photo into local-lite managed blob storage
 * (saved offline via ExpoFileDriver and uploaded to Convex File Storage when cloud sync is on).
 */
export async function saveChildPhoto(
  client: LocalFirstClient,
  childId: string,
  sourceUri: string,
  mimeType: string = 'image/jpeg',
): Promise<BlobRecord> {
  const key = childPhotoKey(childId);
  const existingUri = await client.storage.getLocalUri(key).catch(() => null);
  if (existingUri === sourceUri) {
    const existing = await client.storage.getRecord(key);
    if (existing) return existing;
  } else if (existingUri) {
    await client.storage.delete(key).catch(() => {});
  }
  return client.storage.saveFromUri(key, sourceUri, {
    bucket: 'avatars',
    name: `${childId}.jpg`,
    mimeType,
    metadata: { childId, kind: 'child_avatar' },
    autoUpload: true,
  });
}

/** Removes a stored child photo from local disk and `_local_blobs`. */
export async function deleteChildPhoto(
  client: LocalFirstClient,
  childId: string,
): Promise<void> {
  await client.storage.delete(childPhotoKey(childId));
}
