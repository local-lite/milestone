import { generateKeyPairSync } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const convexDir = path.join(root, "convex");
const { publicKey, privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicExponent: 0x10001,
});
const jwk = publicKey.export({ format: "jwk" });
const privatePem = privateKey.export({ type: "pkcs8", format: "pem" });

await mkdir(convexDir, { recursive: true });
await writeFile(
  path.join(convexDir, "auth_jwks.json"),
  JSON.stringify(
    {
      keys: [{ ...jwk, use: "sig", alg: "RS256", kid: "milestone-auth-1" }],
    },
    null,
    2,
  ) + "\n",
);
await writeFile(path.join(convexDir, ".auth-private-key.pem"), privatePem, {
  mode: 0o600,
});

console.log(
  "Generated Convex JWT keys. The private key is ignored by Git at convex/.auth-private-key.pem.",
);
console.log(
  "Set it as the CONVEX_AUTH_PRIVATE_KEY environment variable in your Convex deployment.",
);
