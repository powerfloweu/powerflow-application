import { describe, it, expect, afterEach } from "vitest";
import { isAppleSignInEnabled } from "./authConfig";

const KEY = "NEXT_PUBLIC_APPLE_SIGNIN_ENABLED";
const original = process.env[KEY];

describe("isAppleSignInEnabled", () => {
  afterEach(() => {
    if (original === undefined) delete process.env[KEY];
    else process.env[KEY] = original;
  });

  it("is off when the env var is unset", () => {
    delete process.env[KEY];
    expect(isAppleSignInEnabled()).toBe(false);
  });

  it("is off for any value other than the literal string 'true'", () => {
    process.env[KEY] = "1";
    expect(isAppleSignInEnabled()).toBe(false);
    process.env[KEY] = "True";
    expect(isAppleSignInEnabled()).toBe(false);
  });

  it("is on only when explicitly set to 'true'", () => {
    process.env[KEY] = "true";
    expect(isAppleSignInEnabled()).toBe(true);
  });
});
