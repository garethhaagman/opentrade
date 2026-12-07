import type { Principal } from "../permissions/permission.types.js";

declare global {
  namespace Express {
    interface Request {
      principal: Principal;
    }
  }
}
