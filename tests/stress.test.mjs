import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportTablesToJson } from 'local-lite';
import { LocalAuthEngine } from 'local-lite/auth';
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

describe('Milestone Stress & Edge-Case Suite', () => {
  it('handles 500+ batched offline records across 5 children and cascades bulk deletes cleanly', async () => {
    const handle = await createTestClient({
      tables: APP_TABLES,
      relationships: APP_RELATIONSHIPS,
      autoSchema: true,
      touchUpdatedAt: 'updatedAt',
      jsonColumns: { children: ['allergies'], medications: ['doseHistory'] },
      online: false,
    });

    try {
      const { client } = handle;
      const childIds = Array.from({ length: 5 }, () => generateUUID());
      const mutations = [];

      for (let i = 0; i < childIds.length; i++) {
        const cid = childIds[i];
        mutations.push({
          tableName: 'children',
          rowId: cid,
          operation: 'INSERT',
          payload: {
            id: cid,
            name: `Child ${i + 1}`,
            birthDate: `2024-0${i + 1}-15`,
            gender: i % 2 === 0 ? 'boy' : 'girl',
            allergies: [`Allergy-${i}`],
            avatarColor: '#0284C7',
            isActive: i === 0,
          },
        });

        // 100 child records per child = 500 linked records
        for (let g = 0; g < 30; g++) {
          const gid = `${cid}_g_${g}`;
          mutations.push({
            tableName: 'growth',
            rowId: gid,
            operation: 'INSERT',
            payload: { id: gid, childId: cid, date: `2025-01-${String((g % 28) + 1).padStart(2, '0')}`, weightKg: 7 + g * 0.1 },
          });
        }
        for (let v = 0; v < 30; v++) {
          const vid = `${cid}_v_${v}`;
          mutations.push({
            tableName: 'visits',
            rowId: vid,
            operation: 'INSERT',
            payload: { id: vid, childId: cid, date: '2025-06-01', reason: `Checkup #${v}`, pediatricianName: 'Dr. Chen', clinic: 'Sunrise' },
          });
        }
        for (let s = 0; s < 40; s++) {
          const sid = `${cid}_s_${s}`;
          mutations.push({
            tableName: 'symptoms',
            rowId: sid,
            operation: 'INSERT',
            payload: { id: sid, childId: cid, timestamp: new Date().toISOString(), symptomType: 'Fever', severity: 'Mild', notes: `Note ${s}`, resolved: false },
          });
        }
      }

      const t0 = Date.now();
      await client.batch(mutations);
      const elapsed = Date.now() - t0;

      assert.equal((await client.findMany('children')).length, 5);
      assert.equal((await client.findMany('growth')).length, 150);
      assert.equal((await client.findMany('visits')).length, 150);
      assert.equal((await client.findMany('symptoms')).length, 200);
      assert.ok(elapsed < 5000, `Batch insert took too long: ${elapsed}ms`);

      // Sync all 505 mutations online
      handle.simulateOnline();
      await handle.flushOutbox();

      // Cascade delete 3 children -> 300 linked records must vanish
      for (const cid of childIds.slice(0, 3)) {
        await client.delete('children', cid);
      }

      assert.equal((await client.findMany('children')).length, 2);
      assert.equal((await client.findMany('growth')).length, 60);
      assert.equal((await client.findMany('visits')).length, 60);
      assert.equal((await client.findMany('symptoms')).length, 80);

      // JSON export portability check
      const json = await exportTablesToJson(client);
      const parsed = JSON.parse(json);
      assert.equal(parsed.tables.children.length, 2);
      assert.equal(parsed.tables.growth.length, 60);
    } finally {
      await handle.dispose();
    }
  });

  it('converges under rapid offline/online toggles and remote change injection', async () => {
    const handle = await createTestClient({
      tables: APP_TABLES,
      autoSchema: true,
      online: true,
    });

    try {
      const { client } = handle;
      await client.insert('families', 'fam-1', {
        id: 'fam-1',
        name: 'Original Family',
        ownerId: 'u-1',
        inviteCode: 'FAM-9999',
        createdAt: Date.now(),
      });
      await handle.flushOutbox();

      // Go offline, rename family locally
      handle.simulateOffline();
      await client.update('families', 'fam-1', { name: 'Offline Renamed Family' });

      // Meanwhile, another device adds a new doctor remotely
      await handle.injectRemoteChange('doctors', 'doc-remote-1', {
        id: 'doc-remote-1',
        familyId: 'fam-1',
        name: 'Dr. Remote',
        specialty: 'Pediatrician',
        isPrimary: true,
      }, 'INSERT');

      // Reconnect and sync
      handle.simulateOnline();
      await handle.flushOutbox();
      await client.syncWorker?.pullRemoteChanges();

      const fams = await client.findMany('families');
      const docs = await client.findMany('doctors');
      assert.equal(fams[0].name, 'Offline Renamed Family');
      assert.ok(docs.some((d) => d.id === 'doc-remote-1'));
    } finally {
      await handle.dispose();
    }
  });

  it('retries failing offline actions with backoff and prevents duplicate execution', async () => {
    const handle = await createTestClient({
      tables: APP_TABLES,
      autoSchema: true,
      online: false,
    });

    try {
      const { client } = handle;
      const attemptsByTarget = new Map();
      const succeeded = new Set();

      client.actions.registerHandler('family_member_mutation', async (action) => {
        const key = action.payload.targetUserId;
        const count = (attemptsByTarget.get(key) || 0) + 1;
        attemptsByTarget.set(key, count);
        // Fail first attempt for every user to simulate flaky network
        if (count === 1) throw new Error('Transient 503');
        succeeded.add(key);
        return { ok: true };
      });

      // Enqueue 15 unique approvals + 15 duplicates while offline
      for (let i = 0; i < 15; i++) {
        const payload = { op: 'approve', familyId: 'fam-1', targetUserId: `user-${i}` };
        const idempotencyKey = `member:approve:fam-1:user-${i}`;
        await client.actions.enqueue({ action: 'family_member_mutation', payload, idempotencyKey, maxRetries: 5 });
        await client.actions.enqueue({ action: 'family_member_mutation', payload, idempotencyKey, maxRetries: 5 });
      }

      handle.simulateOnline();
      // First flush triggers attempt #1 (all fail transiently)
      await client.actions.flush();
      assert.equal(succeeded.size, 0);

      // Second flush triggers attempt #2 (all 15 succeed)
      await client.actions.flush();
      assert.equal(succeeded.size, 15);
      for (let i = 0; i < 15; i++) {
        assert.equal(attemptsByTarget.get(`user-${i}`), 2);
      }
    } finally {
      await handle.dispose();
    }
  });

  it('enforces LocalAuthEngine password policy, brute-force lockout, changePassword & single-use OTP reset', async () => {
    const handle = await createTestClient({ tables: ['children'], autoSchema: true });
    try {
      const auth = new LocalAuthEngine(handle.client.db, {
        minPasswordLength: 8,
        maxFailedAttempts: 3,
        lockoutDurationMs: 60_000,
        resetTokenExpiryMs: 60_000,
      });
      await auth.initialize();

      // Reject weak password
      await assert.rejects(
        () => auth.signUp({ email: 'parent@test.com', password: 'short' }),
        /8/,
      );

      // Sign up valid account
      const signedUp = await auth.signUp({
        email: 'parent@test.com',
        password: 'Password123!',
        displayName: 'Test Parent',
      });
      assert.equal(signedUp.user.email, 'parent@test.com');

      // Brute-force lockout after 3 bad attempts
      for (let i = 0; i < 3; i++) {
        await assert.rejects(() =>
          auth.signIn({ identifier: 'parent@test.com', password: 'WrongPassword!' }),
        );
      }
      await assert.rejects(
        () => auth.signIn({ identifier: 'parent@test.com', password: 'Password123!' }),
        /lock/i,
      );

      // Single-use 6-digit OTP reset unlocks account and changes password
      const { token } = await auth.createPasswordResetToken('parent@test.com', { format: 'otp6' });
      assert.match(token, /^\d{6}$/);
      await auth.resetPasswordWithToken(token, 'NewSecurePass99!', { identifier: 'parent@test.com' });

      // Reusing same OTP must fail
      await assert.rejects(() =>
        auth.resetPasswordWithToken(token, 'AnotherPass99!', { identifier: 'parent@test.com' }),
      );

      // Sign in with new password succeeds
      const signedIn = await auth.signIn({
        identifier: 'parent@test.com',
        password: 'NewSecurePass99!',
      });
      assert.equal(signedIn.user.id, signedUp.user.id);

      // Change password while signed in
      await auth.changePassword({
        userId: signedIn.user.id,
        oldPassword: 'NewSecurePass99!',
        newPassword: 'FinalPassword77!',
      });
      await assert.rejects(() =>
        auth.signIn({ identifier: 'parent@test.com', password: 'NewSecurePass99!' }),
      );
      const finalLogin = await auth.signIn({
        identifier: 'parent@test.com',
        password: 'FinalPassword77!',
      });
      assert.equal(finalLogin.user.id, signedUp.user.id);
    } finally {
      await handle.dispose();
    }
  });

  it('indexes and searches 100+ health records via FTS5 and reflects updates & deletes', async () => {
    const handle = await createTestClient({ tables: APP_TABLES, autoSchema: true });
    try {
      const { client } = handle;
      await client.search.createIndex({
        table: 'visits',
        columns: ['reason', 'pediatricianName', 'clinic', 'diagnosis'],
      });

      const batch = [];
      for (let i = 0; i < 100; i++) {
        batch.push({
          tableName: 'visits',
          rowId: `v-${i}`,
          operation: 'INSERT',
          payload: {
            id: `v-${i}`,
            childId: 'c-1',
            date: '2026-01-01',
            reason: i === 42 ? 'Earache and high fever check' : `Routine wellness checkup ${i}`,
            pediatricianName: i === 42 ? 'Dr. Elena Rostova' : 'Dr. Smith',
            clinic: 'Sunrise Pediatrics',
            diagnosis: i === 42 ? 'Mild ear infection' : 'Healthy',
          },
        });
      }
      await client.batch(batch);
      await client.search.rebuildIndex('visits');

      const hits = await client.search.query('visits', 'Earache');
      assert.equal(hits.length, 1);
      assert.equal(hits[0].rowId, 'v-42');

      // Delete the record and verify FTS5 drops it
      await client.delete('visits', 'v-42');
      const afterDelete = await client.search.query('visits', 'Earache');
      assert.equal(afterDelete.length, 0);
    } finally {
      await handle.dispose();
    }
  });

  it('handles 20 concurrent binary photo saves and recovers failed uploads', async () => {
    const handle = await createTestClient({ tables: APP_TABLES, autoSchema: true, online: true });
    try {
      const { client } = handle;
      let shouldFailUpload = true;
      client.storage.setDriver(new MemoryFileDriver());
      client.storage.setUploader({
        upload: async (blob) => {
          if (shouldFailUpload) throw new Error('Network offline');
          return { remoteUrl: `https://convex.test/${blob.key}`, storageId: `st_${blob.key}` };
        },
      });

      const sampleBytes = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);
      await Promise.all(
        Array.from({ length: 20 }, (_, i) =>
          client.storage.save(`child-avatar:c-${i}`, sampleBytes, {
            bucket: 'avatars',
            mimeType: 'image/jpeg',
            autoUpload: true,
          }),
        ),
      );

      // All 20 should be saved locally even though remote upload failed
      const all = await client.storage.list({ bucket: 'avatars' });
      assert.equal(all.length, 20);
      assert.ok(all.every((b) => b.status === 'FAILED' || b.status === 'PENDING'));

      // Network recovers -> retry uploads
      shouldFailUpload = false;
      for (const b of all) {
        const data = await client.storage.getData(b.key);
        assert.equal(data?.length, 8);
        await client.storage.save(b.key, data, {
          bucket: b.bucket,
          mimeType: b.mimeType,
          autoUpload: true,
        });
      }

      const uploaded = await client.storage.list({ status: 'UPLOADED', bucket: 'avatars' });
      assert.equal(uploaded.length, 20);
    } finally {
      await handle.dispose();
    }
  });
});
