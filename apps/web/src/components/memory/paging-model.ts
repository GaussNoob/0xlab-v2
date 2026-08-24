export type PagingMode = "4-level" | "5-level";
export type EducationalPageSize = "4 KiB" | "2 MiB" | "1 GiB";

export interface PageTableLevel {
  readonly id: "PML5" | "PML4" | "PDPT" | "PD" | "PT";
  readonly shift: number;
  readonly bits: string;
  readonly index: number;
  readonly entryAddress: bigint;
}

export interface EducationalPteFlags {
  readonly present: boolean;
  readonly writable: boolean;
  readonly user: boolean;
  readonly executable: boolean;
  readonly accessed: boolean;
  readonly dirty: boolean;
}

export interface PagingTranslation {
  readonly virtualAddress: bigint;
  readonly canonical: boolean;
  readonly mode: PagingMode;
  readonly pageSize: EducationalPageSize;
  readonly levels: readonly PageTableLevel[];
  readonly offsetBits: number;
  readonly offset: bigint;
  readonly frameNumber: bigint;
  readonly physicalAddress: bigint | null;
  readonly flags: EducationalPteFlags;
  readonly outcome: "translated" | "not-present" | "non-canonical";
}

const MASK_64 = (1n << 64n) - 1n;
const INDEX_MASK = 0x1ffn;

const pageOffsetBits: Readonly<Record<EducationalPageSize, number>> = {
  "4 KiB": 12,
  "2 MiB": 21,
  "1 GiB": 30
};

export function parseVirtualAddress(input: string): bigint | null {
  const compact = input.trim().replaceAll("_", "");
  if (!/^(?:0x)?[0-9a-fA-F]{1,16}$/.test(compact)) return null;
  try {
    return BigInt(compact.startsWith("0x") || compact.startsWith("0X") ? compact : `0x${compact}`) & MASK_64;
  } catch {
    return null;
  }
}

export function formatAddress(value: bigint, digits = 16): string {
  return `0x${(value & MASK_64).toString(16).toUpperCase().padStart(digits, "0")}`;
}

export function isCanonicalAddress(address: bigint, mode: PagingMode): boolean {
  const normalized = address & MASK_64;
  const signBit = mode === "4-level" ? 47n : 56n;
  const upperStart = signBit + 1n;
  const upperWidth = 64n - upperStart;
  const upper = normalized >> upperStart;
  const expected = ((normalized >> signBit) & 1n) === 1n ? (1n << upperWidth) - 1n : 0n;
  return upper === expected;
}

export function toggleAddressBit(address: bigint, bit: number): bigint {
  if (!Number.isInteger(bit) || bit < 0 || bit > 63) return address & MASK_64;
  return (address ^ (1n << BigInt(bit))) & MASK_64;
}

function syntheticFrameNumber(address: bigint, offsetBits: number): bigint {
  const virtualPage = address >> BigInt(offsetBits);
  const mixed = (virtualPage * 0x9e3779b97f4a7c15n) ^ (virtualPage >> 11n) ^ 0x0a11ce5eedn;
  const physicalFrameBits = 52 - offsetBits;
  return mixed & ((1n << BigInt(physicalFrameBits)) - 1n);
}

function tableEntryAddress(index: number, depth: number): bigint {
  // Deterministic addresses belong to the model, not to a host page table.
  return 0x0000000100000000n + BigInt(depth) * 0x1000n + BigInt(index) * 8n;
}

export function translateEducationalAddress(
  virtualAddress: bigint,
  mode: PagingMode,
  pageSize: EducationalPageSize,
  flags: EducationalPteFlags
): PagingTranslation {
  const normalized = virtualAddress & MASK_64;
  const offsetBits = pageOffsetBits[pageSize];
  const definitions: Array<{ id: PageTableLevel["id"]; shift: number }> = [
    ...(mode === "5-level" ? [{ id: "PML5" as const, shift: 48 }] : []),
    { id: "PML4", shift: 39 },
    { id: "PDPT", shift: 30 },
    ...(pageSize === "1 GiB" ? [] : [{ id: "PD" as const, shift: 21 }]),
    ...(pageSize === "4 KiB" ? [{ id: "PT" as const, shift: 12 }] : [])
  ];
  const levels = definitions.map(({ id, shift }, depth) => {
    const index = Number((normalized >> BigInt(shift)) & INDEX_MASK);
    return {
      id,
      shift,
      index,
      bits: `${shift + 8}:${shift}`,
      entryAddress: tableEntryAddress(index, depth)
    } satisfies PageTableLevel;
  });
  const offsetMask = (1n << BigInt(offsetBits)) - 1n;
  const offset = normalized & offsetMask;
  const frameNumber = syntheticFrameNumber(normalized, offsetBits);
  const frameBase = frameNumber << BigInt(offsetBits);
  const canonical = isCanonicalAddress(normalized, mode);
  const outcome = !canonical ? "non-canonical" : !flags.present ? "not-present" : "translated";

  return {
    virtualAddress: normalized,
    canonical,
    mode,
    pageSize,
    levels,
    offsetBits,
    offset,
    frameNumber,
    physicalAddress: outcome === "translated" ? frameBase | offset : null,
    flags,
    outcome
  };
}
