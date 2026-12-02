import { describe, expect, test } from "vitest";
import { fillPage } from "../src/fill-page";

// Feature: site, fill-page examples. Validates: Requirements 6.2, 6.8, 11.4
describe("fillPage", () => {
  test("fills two tokens", () => {
    expect(fillPage("<a>%A%</a><b>%B%</b>", { "%A%": "x", "%B%": "y" })).toEqual({ ok: true, html: "<a>x</a><b>y</b>" });
  });

  test("escapes a script", () => {
    const filled = fillPage("<p>%A%</p>", { "%A%": "<script>alert(1)</script>" });
    expect(filled).toEqual({ ok: true, html: "<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>" });
  });

  test("a value that holds another token stays as text", () => {
    expect(fillPage("<p>%A%</p><p>%B%</p>", { "%A%": "%OTHER%", "%B%": "b" })).toEqual({ ok: true, html: "<p>%OTHER%</p><p>b</p>" });
  });

  test("the build version token is left for stampPage", () => {
    expect(fillPage("<p>%A%</p><i>%BUILD_VERSION%</i>", { "%A%": "a" })).toEqual({ ok: true, html: "<p>a</p><i>%BUILD_VERSION%</i>" });
  });
});
