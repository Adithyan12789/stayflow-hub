import type { CreateFastifyContextOptions } from "@trpc/server/adapters/fastify";
import type { User } from "../db";
import { sdk } from "./sdk";

export type TrpcContext = {
  req: CreateFastifyContextOptions["req"];
  res: CreateFastifyContextOptions["res"];
  user: User | null;
};

export async function createContext(
  opts: CreateFastifyContextOptions
): Promise<TrpcContext> {
  // Authentication is optional for public procedures.
  const user: User | null = await sdk.authenticateRequest(opts.req).catch(() => null);

  return {
    req: opts.req,
    res: opts.res,
    user,
  };
}
