import { describe, expect, it } from "vitest";
import { hookAddresses, interceptedCall, littleEndianBytes, originalCall } from "./hook-lab-model";

describe("modelo seguro do Hook Lab", () => {
  it("calcula o destino rel32 a partir da próxima instrução", () => {
    expect(hookAddresses.callSite + 5 + originalCall.displacement).toBe(hookAddresses.original);
    expect(hookAddresses.callSite + 5 + interceptedCall.displacement).toBe(hookAddresses.hook);
    expect(originalCall.bytes).toEqual(["E8", "5B", "00", "00", "00"]);
    expect(interceptedCall.bytes).toEqual(["E8", "9B", "03", "00", "00"]);
  });

  it("representa o slot IAT em little-endian sem acessar memória real", () => {
    expect(littleEndianBytes(hookAddresses.original, 8)).toEqual(["A0", "12", "00", "40", "01", "00", "00", "00"]);
    expect(littleEndianBytes(hookAddresses.hook, 8)).toEqual(["E0", "15", "00", "40", "01", "00", "00", "00"]);
  });
});
