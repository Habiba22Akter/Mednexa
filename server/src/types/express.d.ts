import type { PublicAuthAccount } from "../modules/auth/auth.service.ts";

declare global {
  namespace Express {
    interface Request {
      authUser?: PublicAuthAccount;
    }
  }
}

export {};
