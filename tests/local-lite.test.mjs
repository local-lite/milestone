import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createUnifiedAuthUser, resolveUnifiedUserId } from 'local-lite/auth';
import { MemoryFileDriver } from 'local-lite/storage';
import { createTestClient } from 'local-lite/testing';
import { generateUUID } from 'local-lite/uuid';

const APP_TABLES = [
  'families',
  'family_members',
  'children',
  'milestones',
  'vaccines',
  'medications',
  'growth',
  'teeth',
  'visits',
  'symptoms',
  'doctors',
];

const APP_RELATIONSHIPS = [
  { table: 'family_members', foreignKey: 'familyId', references: 'families', onDelete: 'cascade' },
  { table: 'milestones', foreignKey: 'childId', references: 'children', onDelete: 'cascade' },
  { table: 'vaccines', foreignKey: 'childId', references: 'children', onDelete: 'cascade' },
  { table: 'medications', foreignKey: 'childId', references: 'children', onDelete: 'cascade' },
  { table: 'growth', foreignKey: 'childId', references: 'children', onDelete: 'cascade' },
  { table: 'teeth', foreignKey: 'childId', references: 'children', onDelete: 'cascade' },
  { table: 'visits', foreignKey: 'childId', references: 'children', onDelete: 'cascade' },
  { table: 'symptoms', foreignKey: 'childId', references: 'children', onDelete: 'cascade' },
];

describe('Milestone local-lite integration', () => {
  it('persists records offline, syncs on reconnect, and cascades child deletion', async () => {
    const handle = await createTestClient({
      tables: APP_TABLES,
      relationships: APP_RELATIONSHIPS,
      autoSchema: true,
      touchUpdatedAt: 'updatedAt',
      jsonColumns: {
        children: ['allergies'],
        medications: ['doseHistory'],
      },
      online: false,
    });

    try {
      const { client } = handle;
      const childId = generateUUID();

      await client.insert('children', childId, {
        id: childId,
        name: 'Maya',
        birthDate: '2025-05-01',
        gender: 'girl',
        allergies: ['Peanuts'],
        avatarColor: '#0284C7',
        isActive: true,
      });

      await client.insert('growth', 'g-1', {
        id: 'g-1',
        childId,
        date: '2026-01-01',
        weightKg: 8.4,
        heightCm: 70.5,
      });

      await client.insert('medications', 'm-1', {
        id: 'm-1',
        childId,
        name: 'Vitamin D3',
        dosage: '400 IU',
        frequency: 'Once daily',
        route: 'Drops',
        reason: 'Daily supplement',
        startDate: '2025-05-02',
        isActive: true,
        doseHistory: [{ id: 'd-1', timestamp: '2026-01-01T09:00:00Z', givenBy: 'Mom' }],
      });

      const children = await client.findMany('children');
      assert.equal(children.length, 1);
      assert.deepEqual(children[0].allergies, ['Peanuts']);

      // Updating a row should persist and stamp updatedAt
      await client.update('children', childId, { name: 'Maya Updated' });
      const updatedChildren = await client.findMany('children');
      assert.equal(updatedChildren[0].name, 'Maya Updated');
      assert.ok(updatedChildren[0].updatedAt, 'touchUpdatedAt should stamp updatedAt on update');

      const meds = await client.findMany('medications');
      assert.equal(meds[0].doseHistory.length, 1);

      // Go online and flush outbox
      handle.simulateOnline();
      await handle.flushOutbox();

      // Deleting child must cascade-delete growth & medications
      await client.delete('children', childId);
      assert.equal((await client.findMany('children')).length, 0);
      assert.equal((await client.findMany('growth')).length, 0);
      assert.equal((await client.findMany('medications')).length, 0);
    } finally {
      await handle.dispose();
    }
  });

  it('queues offline family actions with idempotency and flushes when online', async () => {
    const handle = await createTestClient({
      tables: APP_TABLES,
      autoSchema: true,
      online: false,
    });

    try {
      const { client } = handle;
      const delivered = [];

      client.actions.registerHandler('send_family_invite_email', async (action) => {
        delivered.push(action.payload.recipientEmail);
        return { success: true };
      });

      const first = await client.actions.enqueue({
        action: 'send_family_invite_email',
        payload: { recipientEmail: 'parent@example.com', inviteCode: 'FAM-1234' },
        idempotencyKey: 'invite:FAM-1234:parent@example.com',
        maxRetries: 5,
      });

      // Duplicate enqueue with same idempotencyKey must not create a second email
      const dup = await client.actions.enqueue({
        action: 'send_family_invite_email',
        payload: { recipientEmail: 'parent@example.com', inviteCode: 'FAM-1234' },
        idempotencyKey: 'invite:FAM-1234:parent@example.com',
        maxRetries: 5,
      });
      assert.equal(dup.id, first.id);

      handle.simulateOnline();
      await client.actions.flush();

      assert.deepEqual(delivered, ['parent@example.com']);
      const latest = await client.actions.get(first.id);
      assert.equal(latest?.status, 'COMPLETED');
    } finally {
      await handle.dispose();
    }
  });

  it('stores and uploads child photos via local-lite/storage', async () => {
    const handle = await createTestClient({
      tables: APP_TABLES,
      autoSchema: true,
      online: true,
    });

    try {
      const { client } = handle;
      const uploadedKeys = [];

      client.storage.setDriver(new MemoryFileDriver());
      client.storage.setUploader({
        upload: async (blob) => {
          uploadedKeys.push(blob.key);
          return { remoteUrl: `https://convex.test/files/${blob.key}`, storageId: 'st_1' };
        },
      });

      const bytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
      const saved = await client.storage.save('child-avatar:c-1', bytes, {
        bucket: 'avatars',
        name: 'c-1.jpg',
        mimeType: 'image/jpeg',
        autoUpload: true,
      });

      assert.equal(saved.key, 'child-avatar:c-1');
      assert.equal(saved.status, 'UPLOADED');
      assert.deepEqual(uploadedKeys, ['child-avatar:c-1']);

      const data = await client.storage.getData('child-avatar:c-1');
      assert.equal(data?.length, bytes.length);

      await client.storage.delete('child-avatar:c-1');
      assert.equal(await client.storage.getRecord('child-avatar:c-1'), null);
    } finally {
      await handle.dispose();
    }
  });

  it('purges revoked child data and local photo via deleteLocal without queuing remote deletes', async () => {
    const handle = await createTestClient({
      tables: APP_TABLES,
      relationships: APP_RELATIONSHIPS,
      autoSchema: true,
    });
    try {
      const { client } = handle;
      const deletedRemoteKeys = [];
      client.storage.setDriver(new MemoryFileDriver());
      client.storage.setUploader({
        upload: async (record) => ({ remoteUrl: `https://storage.test/${record.key}` }),
        getDownloadUrl: async (key) => `https://storage.test/${key}`,
        delete: async (key) => {
          deletedRemoteKeys.push(key);
        },
      });

      const childId = 'child-revoked-1';
      await client.insert('children', childId, { name: 'Shared Child', familyId: 'fam-1' });
      await client.insert('milestones', 'm-rev-1', { childId, title: 'Walks' });
      await client.insert('vaccines', 'v-rev-1', { childId, name: 'MMR' });
      await client.insert('medications', 'med-rev-1', { childId, name: 'Vitamin D' });
      await client.insert('growth', 'g-rev-1', { childId, weightKg: 10 });
      await client.insert('teeth', 't-rev-1', { childId, toothCode: 'L1' });
      await client.insert('visits', 'vis-rev-1', { childId, reason: 'Checkup' });
      await client.insert('symptoms', 's-rev-1', { childId, symptomType: 'Fever' });

      await client.storage.save(`child-avatar:${childId}`, new Uint8Array([1, 2, 3]), {
        bucket: 'avatars',
        name: `${childId}.jpg`,
        mimeType: 'image/jpeg',
        autoUpload: true,
      });

      await client.storage.deleteLocal(`child-avatar:${childId}`);
      await client.deleteLocal('children', childId);

      // Local rows cascaded across all child tables
      assert.equal(await client.findById('children', childId), null);
      for (const table of ['milestones', 'vaccines', 'medications', 'growth', 'teeth', 'visits', 'symptoms']) {
        assert.deepEqual(await client.findMany(table), [], `${table} should be empty after deleteLocal`);
      }

      // Outbox did NOT enqueue any DELETE mutation for the revoked child
      const deleteOps = await client.query(
        "SELECT * FROM sync_outbox WHERE operation = 'DELETE'",
      );
      assert.deepEqual(deleteOps, []);

      // Local blob removed, remote uploader delete NOT called
      assert.equal(await client.storage.getRecord(`child-avatar:${childId}`), null);
      assert.deepEqual(deletedRemoteKeys, []);
    } finally {
      await handle.dispose();
    }
  });

  it('stores and retrieves preferences in KVStoreManager', async () => {
    const handle = await createTestClient({ tables: ['children'], autoSchema: true });
    try {
      const { client } = handle;
      await client.kvStore.set('kinder_theme_mode', 'dark');
      assert.equal(await client.kvStore.get('kinder_theme_mode'), 'dark');
      await client.kvStore.delete('kinder_theme_mode');
      assert.equal(await client.kvStore.get('kinder_theme_mode'), undefined);
    } finally {
      await handle.dispose();
    }
  });

  it('unifies Google, GitHub, and Local auth users into one canonical UUID by email', () => {
    const opts = { requireVerifiedEmail: false };
    const googleUser = createUnifiedAuthUser(
      { sub: 'goog-101', email: 'Parent@Example.com', email_verified: true, name: 'Alex' },
      'google',
      opts,
    );
    const githubUser = createUnifiedAuthUser(
      { id: 998877, email: ' parent@example.com ', login: 'alexdev' },
      'github',
      opts,
    );
    const localUser = createUnifiedAuthUser(
      { id: generateUUID(), email: 'PARENT@example.com', displayName: 'Alex Local' },
      'local',
      opts,
    );

    assert.equal(googleUser.id, githubUser.id);
    assert.equal(googleUser.id, localUser.id);
    assert.equal(
      googleUser.id,
      resolveUnifiedUserId({ id: 'any', email: 'parent@example.com' }, 'local', opts),
    );

    const otherUser = createUnifiedAuthUser(
      { id: generateUUID(), email: 'other@example.com' },
      'local',
      opts,
    );
    assert.notEqual(otherUser.id, googleUser.id);
  });
});
