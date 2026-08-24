import type { ExecutionResult } from "@0xlab/contracts";
import { describe, expect, it } from "vitest";
import {
  defaultChecksFor,
  groupTestsByStdin,
  inferStdoutNeedle,
  isSandboxRunnable,
  judgeCheck,
  normalizeStdout,
  withSandboxChecks
} from "./exercise-sandbox";
import type { LessonExercise } from "./lesson-study";

function result(overrides: Partial<ExecutionResult> = {}): ExecutionResult {
  return {
    compileExitCode: 0,
    runExitCode: 0,
    compileStdout: "",
    compileStderr: "",
    stdout: "10\n",
    stderr: "",
    durationMs: 12,
    timedOut: false,
    truncated: false,
    diagnostics: [],
    analysis: { headline: "ok", summary: "ok", category: "success", suggestions: [] },
    ...overrides
  };
}

describe("exercise sandbox evaluation", () => {
  it("recognizes hosted C programs and skips host-only APIs", () => {
    expect(isSandboxRunnable({
      language: "c",
      filename: "main.c",
      source: "int main(void) { return 0; }",
      explanation: "ok"
    })).toBe(true);
    expect(isSandboxRunnable({
      language: "c",
      filename: "win.c",
      source: "#include <windows.h>\nint main(void) { return 0; }",
      explanation: "ok"
    })).toBe(false);
    expect(isSandboxRunnable({
      language: "asm",
      filename: "a.asm",
      source: "mov eax, 1\nret",
      explanation: "ok"
    })).toBe(false);
  });

  it("extracts a stable stdout needle from printf/puts", () => {
    expect(inferStdoutNeedle('printf("hello, 0xlab\\n");')).toBe("hello, 0xlab");
    expect(inferStdoutNeedle('puts("ok");')).toBe("ok");
    expect(inferStdoutNeedle('printf("%d\\n", x);')).toBeUndefined();
  });

  it("judges compile, exit and stdout contracts", () => {
    expect(judgeCheck(result(), { compileOnly: true }).passed).toBe(true);
    expect(judgeCheck(result(), { expectedStdout: "10\n" }).passed).toBe(true);
    expect(judgeCheck(result({ stdout: "9\n" }), { expectedStdout: "10\n" }).passed).toBe(false);
    expect(judgeCheck(result({ compileExitCode: 1, runExitCode: null, analysis: { headline: "error", summary: "", category: "compiler", suggestions: [] } }), { expectedExitCode: 0 }).passed).toBe(false);
    expect(normalizeStdout("10\r\n")).toBe("10");
  });

  it("groups automatic tests by stdin so the playground can reuse one run", () => {
    const groups = groupTestsByStdin([
      { label: "A", requirement: "a", check: { expectedExitCode: 0 } },
      { label: "B", requirement: "b", check: { stdin: "2\n", expectedStdout: "2" } },
      { label: "C", requirement: "c", check: { compileOnly: true } }
    ]);
    expect(groups).toHaveLength(2);
    expect(groups[0]?.tests).toHaveLength(2);
    expect(groups[1]?.stdin).toBe("2\n");
  });

  it("fills default sandbox checks only when the starter is runnable and tests have none", () => {
    const starter = {
      language: "c" as const,
      filename: "hello.c",
      source: '#include <stdio.h>\nint main(void) { puts("hello, 0xlab"); return 0; }',
      explanation: "hello"
    };
    expect(defaultChecksFor(starter)[2]?.stdoutContains).toBe("hello, 0xlab");
    const exercise: LessonExercise = {
      id: "demo",
      kind: "guided",
      level: 2,
      title: "Hello",
      prompt: "Compile hello.",
      deliverable: "stdout",
      starter,
      hints: ["a", "b", "c"],
      reasoning: "x".repeat(90),
      alternatives: "y".repeat(70),
      tests: [
        { label: "Caso nominal", requirement: "compila" },
        { label: "Fronteira", requirement: "exit 0" },
        { label: "Falha", requirement: "stdout" }
      ],
      hiddenTests: "hidden"
    };
    const enriched = withSandboxChecks(exercise);
    expect(enriched.tests.every((test) => test.check)).toBe(true);
    expect(withSandboxChecks({
      ...exercise,
      tests: [{ label: "Valor", requirement: "10", check: { expectedStdout: "10\n" } }]
    }).tests[0]?.check?.expectedStdout).toBe("10\n");
  });
});
