import {
  GoogleDriveBackupClient,
  createGoogleDriveTokenStore,
} from 'local-lite/backups';
import {
  GOOGLE_CLIENT_ID,
  authStorage,
  authorizeOAuth,
  getRedirectUri,
  googleFetch,
} from '../auth';

/**
 * Dedicated Google Drive backup client storing encrypted or plain SQLite
 * snapshots in the user's private Google Drive appDataFolder.
 */
export const googleDriveBackupClient = new GoogleDriveBackupClient({
  clientId: GOOGLE_CLIENT_ID,
  redirectUri: getRedirectUri(),
  authorize: authorizeOAuth,
  tokenStore: createGoogleDriveTokenStore(
    authStorage,
    'milestone-gdrive-backup',
  ),
  fetch: googleFetch,
});
