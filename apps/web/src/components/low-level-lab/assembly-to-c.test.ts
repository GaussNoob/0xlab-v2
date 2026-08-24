import { describe, expect, it } from "vitest";
import { inferAssemblyToC } from "./assembly-to-c";

describe("educational Assembly to C reconstruction", () => {
  it("reconstructs a System V arithmetic function and keeps line evidence", () => {
    const result = inferAssemblyToC(`sum:
mov eax, edi
add eax, esi
ret`);

    expect(result.code).toContain("uint64_t sum(uint64_t rdi_arg0, uint64_t rsi_arg1)");
    expect(result.code).toContain("result = rdi_arg0;");
    expect(result.code).toContain("result += rsi_arg1;");
    expect(result.code).toContain("return result;");
    expect(result.supportedInstructions).toBe(3);
    expect(result.lines.find((line) => line.text.includes("result +="))?.assemblyLines).toEqual([3]);
  });

  it("turns flag-dependent branches into explicit goto-based control flow", () => {
    const result = inferAssemblyToC(`mov rcx, 3
loop_start:
dec rcx
cmp rcx, 0
jne loop_start
mov rax, rcx
ret`);

    expect(result.code).toContain("label_loop_start:");
    expect(result.code).toContain("if (rcx != 0) goto label_loop_start;");
    expect(result.code).toContain("result = rcx;");
  });

  it("states decompiler limits and preserves unsupported evidence", () => {
    const result = inferAssemblyToC("mov rax, 1\ncpuid\nsyscall\nret");

    expect(result.code).toContain("source original não são recuperáveis");
    expect(result.code).toContain("não inferido: cpuid");
    expect(result.code).toContain("syscall: transição user → kernel");
    expect(result.warnings.join(" ")).toContain("cpuid");
    expect(result.totalInstructions).toBe(4);
  });
});
