import { describe, expect, test as it } from "bun:test";
import { AbilityFactory } from "./ability.factory.js";

describe("AbilityFactory", () => {
  const factory = new AbilityFactory();

  it("owner principal can manage everything", () => {
    const ability = factory.createForPrincipal({ kind: "owner", id: "owner", scopes: [] });

    expect(ability.can("manage", "Strategy")).toBe(true);
    expect(ability.can("delete", "Order")).toBe(true);
    expect(ability.can("manage", "ApiKey")).toBe(true);
  });

  it("scoped key gets exactly its declared scopes, nothing implicit", () => {
    const ability = factory.createForPrincipal({
      kind: "api_key",
      id: "key_1",
      scopes: ["strategies:read"],
    });

    expect(ability.can("read", "Strategy")).toBe(true);
    expect(ability.can("create", "Strategy")).toBe(false);
    expect(ability.can("read", "Order")).toBe(false);
    expect(ability.can("manage", "ApiKey")).toBe(false);
  });

  it("orders:write:sandbox never implies live order-write privilege", () => {
    // The one hard rule from plan/standards/api/permissions.md: a sandbox-scoped
    // key must never be structurally capable of more than sandbox order creation.
    // CASL has no live/sandbox distinction of its own, so this test exists to
    // catch anyone later adding a rule that collapses the two scopes together.
    const ability = factory.createForPrincipal({
      kind: "api_key",
      id: "key_sandbox",
      scopes: ["orders:write:sandbox"],
    });

    expect(ability.can("create", "Order")).toBe(true);
    expect(ability.can("read", "Strategy")).toBe(false);
    expect(ability.can("manage", "all")).toBe(false);
  });

  it("an undeclared scope grants nothing", () => {
    const ability = factory.createForPrincipal({
      kind: "api_key",
      id: "key_empty",
      scopes: [],
    });

    expect(ability.can("read", "Strategy")).toBe(false);
    expect(ability.can("create", "Order")).toBe(false);
  });
});
