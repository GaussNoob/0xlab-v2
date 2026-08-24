import type { ExecutionResult, Language } from "@0xlab/contracts";
import type { GuideCode } from "./lesson-guides";
import type { ExerciseCheck, ExerciseTest, LessonExercise } from "./lesson-study";

export const CODE_IMPORT_KEY = "0xlab.code-import";

export interface ExerciseHandoff {
  readonly lessonId: string;
  readonly exerciseId: string;
  readonly title: string;
  readonly tests: readonly ExerciseTest[];
}

export interface CodeImportPayload {
  readonly source: string;
  readonly filename: string;
  readonly language: string;
  readonly destination: string;
  readonly exercise?: ExerciseHandoff;
}

export interface CheckVerdict {
  readonly index: number;
  readonly label: string;
  readonly passed: boolean;
  readonly automatic: boolean;
  readonly detail: string;
}

const HOST_ONLY_APIS = /windows\.h|winuser\.h|winbase\.h|winsock|d3d1[12]|vulkan_core|GL\/gl\.h|SDL[23]?\/SDL\.h|objc\//i;

export function sandboxLanguage(language: string | undefined): Language | undefined {
  if (language === "c" || language === "cpp") return language;
  return undefined;
}

export function isSandboxRunnable(code: GuideCode | undefined): boolean {
  if (!code) return false;
  if (!sandboxLanguage(code.language)) return false;
  if (HOST_ONLY_APIS.test(code.source) || HOST_ONLY_APIS.test(code.filename)) return false;
  return /\bmain\s*\(/.test(code.source);
}

export function inferStdoutNeedle(source: string): string | undefined {
  const puts = source.match(/\bputs\s*\(\s*"((?:[^"\\]|\\.){2,48})"/);
  if (puts?.[1]) return stripNeedle(unescapeCString(puts[1]));
  const printf = source.match(/\bprintf\s*\(\s*"((?:[^"\\%]|\\.){2,48})(?:\\n)?"/);
  if (printf?.[1]) return stripNeedle(unescapeCString(printf[1]));
  return undefined;
}

function stripNeedle(value: string): string {
  return value.replace(/\n+$/u, "");
}

function unescapeCString(value: string): string {
  return value.replace(/\\n/g, "\n").replace(/\\t/g, "\t").replace(/\\"/g, "\"");
}

export function normalizeStdout(text: string): string {
  return text.replace(/\r\n/g, "\n").replace(/\s+$/u, "");
}

export function defaultChecksFor(code: GuideCode): readonly ExerciseCheck[] {
  const needle = inferStdoutNeedle(code.source);
  return [
    { compileOnly: true },
    { expectedExitCode: 0 },
    needle ? { stdoutContains: needle, expectedExitCode: 0 } : { expectedExitCode: 0 }
  ];
}

export function withSandboxChecks(exercise: LessonExercise): LessonExercise {
  if (!isSandboxRunnable(exercise.starter) || exercise.tests.some((test) => test.check)) return exercise;
  const checks = defaultChecksFor(exercise.starter!);
  return {
    ...exercise,
    tests: exercise.tests.map((test, index) => {
      const check = checks[index] ?? checks[0];
      if (!check) return test;
      return { ...test, check };
    })
  };
}

export function executableTests(exercise: LessonExercise): readonly ExerciseTest[] {
  return exercise.tests.filter((test) => test.check);
}

export function judgeCheck(result: ExecutionResult, check: ExerciseCheck): { passed: boolean; detail: string } {
  if (result.compileExitCode !== 0) {
    const firstError = result.diagnostics.find((diagnostic) => diagnostic.severity === "error")?.message
      ?? result.compileStderr.trim().split("\n").find(Boolean)
      ?? result.analysis.headline;
    return { passed: false, detail: `Falha de compilação: ${firstError}` };
  }
  if (check.compileOnly) return { passed: true, detail: "Compilou sem erros." };

  if (result.timedOut) return { passed: false, detail: "O programa excedeu o timeout do sandbox." };
  if (result.runExitCode === null) return { passed: false, detail: "O programa não chegou a executar." };

  if (check.expectedExitCode !== undefined && result.runExitCode !== check.expectedExitCode) {
    return {
      passed: false,
      detail: `Exit code ${result.runExitCode}; esperado ${check.expectedExitCode}.`
    };
  }

  const stdout = normalizeStdout(result.stdout);
  if (check.expectedStdout !== undefined && stdout !== normalizeStdout(check.expectedStdout)) {
    return {
      passed: false,
      detail: `stdout divergiu. Obtido: ${preview(stdout)}`
    };
  }
  if (check.stdoutContains !== undefined && !stdout.includes(check.stdoutContains)) {
    return {
      passed: false,
      detail: `stdout não contém “${check.stdoutContains}”. Obtido: ${preview(stdout)}`
    };
  }
  if (check.expectedStdout !== undefined) return { passed: true, detail: "stdout coincide com o caso público." };
  if (check.stdoutContains !== undefined) return { passed: true, detail: "stdout contém o trecho exigido." };
  if (check.expectedExitCode !== undefined) return { passed: true, detail: `Terminou com exit ${result.runExitCode}.` };
  return { passed: true, detail: "O sandbox aceitou este caso." };
}

export function groupTestsByStdin(tests: readonly ExerciseTest[]): readonly {
  readonly stdin: string;
  readonly tests: readonly { readonly index: number; readonly test: ExerciseTest }[];
}[] {
  const groups: { stdin: string; tests: { index: number; test: ExerciseTest }[] }[] = [];
  tests.forEach((test, index) => {
    if (!test.check) return;
    const stdin = test.check.stdin ?? "";
    const existing = groups.find((group) => group.stdin === stdin);
    if (existing) existing.tests.push({ index, test });
    else groups.push({ stdin, tests: [{ index, test }] });
  });
  return groups;
}

function preview(text: string): string {
  const compact = text.replace(/\s+/g, " ").trim();
  if (!compact) return "(vazio)";
  return compact.length > 80 ? `${compact.slice(0, 77)}…` : compact;
}

export function storeCodeImport(payload: CodeImportPayload): void {
  window.sessionStorage.setItem(CODE_IMPORT_KEY, JSON.stringify(payload));
}

export function readCodeImport(): CodeImportPayload | null {
  const serialized = window.sessionStorage.getItem(CODE_IMPORT_KEY);
  if (!serialized) return null;
  try {
    return JSON.parse(serialized) as CodeImportPayload;
  } catch {
    return null;
  }
}
