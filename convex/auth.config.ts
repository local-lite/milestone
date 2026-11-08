import type { AuthConfig } from "convex/server";
import jwks from "./auth_jwks.json";

const authConfig: AuthConfig = {
  providers: [
    {
      type: "customJwt",
      issuer: "https://milestone.local-lite",
      applicationID: "milestone-mobile",
      algorithm: "RS256",
      jwks: `data:application/json;base64,${btoa(JSON.stringify(jwks))}`,
    },
  ],
};

export default authConfig;
