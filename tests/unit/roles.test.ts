import { describe, expect, it } from "vitest";
import { ROLE_LABEL, canAssignRole, canManageTargetRole } from "@/lib/auth/roles";

describe("ROLE_LABEL", () => {
  it("maps every role to a display label", () => {
    expect(ROLE_LABEL.SUPER_ADMIN).toBe("Super Admin");
    expect(ROLE_LABEL.ADMIN).toBe("Admin");
    expect(ROLE_LABEL.MEMBER).toBe("Member");
  });
});

describe("canManageTargetRole", () => {
  it("lets a Super Admin manage Admin and Member accounts", () => {
    expect(canManageTargetRole("SUPER_ADMIN", "ADMIN")).toBe(true);
    expect(canManageTargetRole("SUPER_ADMIN", "MEMBER")).toBe(true);
  });

  it("never lets anyone manage a Super Admin account", () => {
    expect(canManageTargetRole("SUPER_ADMIN", "SUPER_ADMIN")).toBe(false);
    expect(canManageTargetRole("ADMIN", "SUPER_ADMIN")).toBe(false);
  });

  it("denies Admins any role management", () => {
    expect(canManageTargetRole("ADMIN", "MEMBER")).toBe(false);
    expect(canManageTargetRole("MEMBER", "MEMBER")).toBe(false);
  });
});

describe("canAssignRole", () => {
  it("lets a Super Admin assign Admin and Member roles", () => {
    expect(canAssignRole("SUPER_ADMIN", "ADMIN")).toBe(true);
    expect(canAssignRole("SUPER_ADMIN", "MEMBER")).toBe(true);
  });

  it("never allows assigning the Super Admin role", () => {
    expect(canAssignRole("SUPER_ADMIN", "SUPER_ADMIN")).toBe(false);
    expect(canAssignRole("ADMIN", "SUPER_ADMIN")).toBe(false);
  });

  it("denies Admins the ability to assign roles", () => {
    expect(canAssignRole("ADMIN", "MEMBER")).toBe(false);
  });
});
