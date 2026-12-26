// apps/backend/src/modules/dispatch/index.ts
import { Module } from "@medusajs/framework/utils"

export const DISPATCH_MODULE = "dispatch"

// Placeholder registration only — no service/models/logic yet.
// Domain logic (dispatch) is implemented later per ARCHITECTURE.md.
export default Module(DISPATCH_MODULE, {
  service: class DispatchModuleService {},
})
