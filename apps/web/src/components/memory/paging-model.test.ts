import { describe, expect, it } from "vitest";
import { formatAddress, isCanonicalAddress, parseVirtualAddress, toggleAddressBit, translateEducationalAddress, type EducationalPteFlags } from "./paging-model";

const flags: EducationalPteFlags = {
  present: true,
  writable: true,
  user: true,
  executable: false,
  accessed: true,
  dirty: false
};

describe("educational x86-64 paging model", () => {
  it("extracts every 4-level index and the 4 KiB offset", () => {
    const address = parseVirtualAddress("0x00007F12_3456_789A")!;
    const walk = translateEducationalAddress(address, "4-level", "4 KiB", flags);
    expect(walk.levels.map((level) => [level.id, level.index])).toEqual([
      ["PML4", 254], ["PDPT", 72], ["PD", 418], ["PT", 359]
    ]);
    expect(walk.offset).toBe(2202n);
    expect(walk.canonical).toBe(true);
    expect(walk.outcome).toBe("translated");
  });

  it("keeps indices stable when only offset bits change", () => {
    const first = translateEducationalAddress(0x00007f1234567000n, "4-level", "4 KiB", flags);
    const second = translateEducationalAddress(0x00007f1234567fffn, "4-level", "4 KiB", flags);
    expect(second.levels.map((level) => level.index)).toEqual(first.levels.map((level) => level.index));
    expect(second.offset).toBe(0xfffn);
  });

  it("models huge pages by terminating the walk at PD or PDPT", () => {
    const twoMiB = translateEducationalAddress(0x12345678n, "4-level", "2 MiB", flags);
    const oneGiB = translateEducationalAddress(0x12345678n, "4-level", "1 GiB", flags);
    expect(twoMiB.levels.at(-1)?.id).toBe("PD");
    expect(oneGiB.levels.at(-1)?.id).toBe("PDPT");
    expect(twoMiB.physicalAddress!).toBeLessThan(1n << 52n);
    expect(oneGiB.physicalAddress!).toBeLessThan(1n << 52n);
  });

  it("validates 4-level and 5-level canonical address rules", () => {
    expect(isCanonicalAddress(0x00007ffffffffffen, "4-level")).toBe(true);
    expect(isCanonicalAddress(0xffff800000000000n, "4-level")).toBe(true);
    expect(isCanonicalAddress(0x0001800000000000n, "4-level")).toBe(false);
    expect(isCanonicalAddress(0xff00000000000000n, "5-level")).toBe(true);
    expect(isCanonicalAddress(0x0100000000000000n, "5-level")).toBe(false);
  });

  it("preserves the offset in the synthetic physical result and models a page fault", () => {
    const translated = translateEducationalAddress(0x0000123456789abcn, "4-level", "4 KiB", flags);
    expect(translated.physicalAddress! & 0xfffn).toBe(0xabcn);
    const missing = translateEducationalAddress(0x0000123456789abcn, "4-level", "4 KiB", { ...flags, present: false });
    expect(missing.outcome).toBe("not-present");
    expect(missing.physicalAddress).toBeNull();
  });

  it("parses, formats and toggles without exceeding 64 bits", () => {
    expect(parseVirtualAddress("not-an-address")).toBeNull();
    expect(formatAddress(toggleAddressBit(0n, 39))).toBe("0x0000008000000000");
    expect(toggleAddressBit(0n, 64)).toBe(0n);
  });
});
