import { httpRouter } from "convex/server";
import { exchangeOAuthToken } from "./auth";

const http = httpRouter();

http.route({
  path: "/auth/exchange",
  method: "OPTIONS",
  handler: exchangeOAuthToken,
});

http.route({
  path: "/auth/exchange",
  method: "POST",
  handler: exchangeOAuthToken,
});

export default http;
