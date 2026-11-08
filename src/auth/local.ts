import * as SQLite from 'expo-sqlite';
import {
  ExpoSQLiteAdapter,
  LocalAuthEngine,
  type LocalUser,
  type SignInResult,
  type SignUpOptions,
} from 'local-lite';

let localAuthInstance: LocalAuthEngine | null = null;
let initPromise: Promise<LocalAuthEngine> | null = null;

export function getLocalAuthEngine(): LocalAuthEngine {
  if (!localAuthInstance) {
    const db = SQLite.openDatabaseSync('milestone_auth.db');
    const adapter = new ExpoSQLiteAdapter(db);
    localAuthInstance = new LocalAuthEngine(adapter);
  }
  return localAuthInstance;
}

export async function initLocalAuthEngine(): Promise<LocalAuthEngine> {
  const engine = getLocalAuthEngine();
  if (!initPromise) {
    initPromise = engine.initialize().then(() => engine).catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export async function signUpLocal(
  options: SignUpOptions
): Promise<SignInResult> {
  const engine = await initLocalAuthEngine();
  return engine.signUp(options);
}

export async function signInLocal(
  identifier: string,
  password: string
): Promise<SignInResult> {
  const engine = await initLocalAuthEngine();
  return engine.signIn({ identifier, password });
}

export async function signOutLocal(): Promise<void> {
  const engine = await initLocalAuthEngine();
  return engine.signOut();
}

export async function getCurrentLocalUser(): Promise<LocalUser | null> {
  const engine = await initLocalAuthEngine();
  return engine.getCurrentUser();
}

export { LocalAuthEngine, type LocalUser };

