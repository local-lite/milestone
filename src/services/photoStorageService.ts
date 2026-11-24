import type { LocalFirstClient } from 'local-lite';
import type { BlobRecord, SaveBlobOptions } from 'local-lite/storage';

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
  return client.storage.saveFromUri(childPhotoKey(childId), sourceUri, {
    bucket: 'avatars',
    name: `${childId}.jpg`,
    mimeType,
    metadata: { childId, kind: 'child_avatar' },
    autoUpload: true,
  });
}

/** Returns the local `file://` URI for a stored child photo (or remote URL fallback). */
export async function getChildPhotoUri(
  client: LocalFirstClient,
  childId: string,
): Promise<string | null> {
  const key = childPhotoKey(childId);
  const localUri = await client.storage.getLocalUri(key);
  if (localUri) return localUri;
  return client.storage.getDownloadUrl(key);
}

/** Removes a stored child photo from local disk and `_local_blobs`. */
export async function deleteChildPhoto(
  client: LocalFirstClient,
  childId: string,
): Promise<void> {
  await client.storage.delete(childPhotoKey(childId));
}

/** Saves a health attachment (e.g. vaccine card photo, lab report) with automatic cloud upload. */
export async function saveHealthAttachment(
  client: LocalFirstClient,
  key: string,
  sourceUri: string,
  options?: SaveBlobOptions,
): Promise<BlobRecord> {
  return client.storage.saveFromUri(key, sourceUri, {
    bucket: 'attachments',
    autoUpload: true,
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

/** Retries any pending or failed local-lite blob uploads when online. */
export async function syncPendingPhotoUploads(
  client: LocalFirstClient,
): Promise<number> {
  const pending = await client.storage.list({ status: 'PENDING' });
  const failed = await client.storage.list({ status: 'FAILED' });
  const queue = [...pending, ...failed];
  let uploaded = 0;
  for (const blob of queue) {
    try {
      const localUri = await client.storage.getLocalUri(blob.key);
      if (!localUri) continue;
      await client.storage.saveFromUri(blob.key, localUri, {
        bucket: blob.bucket,
        name: blob.name,
        mimeType: blob.mimeType,
        metadata: blob.metadata,
        autoUpload: true,
      });
      uploaded++;
    } catch {
      // Leave in queue for next retry.
    }
  }
  return uploaded;
}
