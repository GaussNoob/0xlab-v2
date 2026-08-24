import type { CreateExecutionResponse, ExecutionJob, Language } from "@0xlab/contracts";

export interface SandboxFile {
  readonly name: string;
  readonly content: string;
}

export interface SandboxRunRequest {
  readonly language: Language;
  readonly files: readonly SandboxFile[];
  readonly stdin?: string;
  readonly compiler?: string;
  readonly flags?: readonly string[];
  readonly onJob?: (job: ExecutionJob) => void;
}

const DEFAULT_C_FLAGS = ["-Wall", "-Wextra", "-Wpedantic", "-g", "-O0", "-std=c17"] as const;
const DEFAULT_CPP_FLAGS = ["-Wall", "-Wextra", "-Wpedantic", "-g", "-O0", "-std=c++23"] as const;

export function defaultSandboxFlags(language: Language): readonly string[] {
  return language === "cpp" ? DEFAULT_CPP_FLAGS : DEFAULT_C_FLAGS;
}

export function defaultSandboxCompiler(language: Language): string {
  return language === "cpp" ? "g++" : "gcc";
}

export async function executeSandbox(request: SandboxRunRequest): Promise<ExecutionJob> {
  const language = request.language;
  const response = await fetch("/api/executions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      language,
      compiler: request.compiler ?? defaultSandboxCompiler(language),
      target: "linux",
      files: request.files.map(({ name, content }) => ({ name, content })),
      flags: [...(request.flags ?? defaultSandboxFlags(language))],
      stdin: request.stdin ?? ""
    })
  });
  const created = await response.json() as CreateExecutionResponse | { error?: string };
  if (!response.ok || !("jobId" in created)) {
    throw new Error("error" in created ? created.error ?? "A execução não pôde ser criada." : "A execução não pôde ser criada.");
  }

  for (let attempt = 0; attempt < 90; attempt += 1) {
    await new Promise((resolve) => window.setTimeout(resolve, 350));
    const pollResponse = await fetch(`/api/executions/${created.jobId}`, { cache: "no-store" });
    const nextJob = await pollResponse.json() as ExecutionJob | { error?: string };
    if (!pollResponse.ok || !("status" in nextJob)) {
      throw new Error("error" in nextJob ? nextJob.error ?? "Estado da execução indisponível." : "Estado da execução indisponível.");
    }
    request.onJob?.(nextJob);
    if (nextJob.status === "completed" || nextJob.status === "failed") return nextJob;
  }
  throw new Error("A execução excedeu o tempo de espera do playground.");
}
