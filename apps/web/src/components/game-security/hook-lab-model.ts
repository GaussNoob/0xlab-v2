export type HookTechniqueId = "callback" | "function-pointer" | "iat" | "rel32";

export interface HookTechnique {
  readonly id: HookTechniqueId;
  readonly label: string;
  readonly title: string;
  readonly description: string;
  readonly boundary: string;
}

export interface HookFlowNode {
  readonly id: "call" | "hook" | "logger" | "original" | "return";
  readonly label: string;
  readonly detail: string;
  readonly address: number;
  readonly role: "caller" | "interceptor" | "observer" | "target" | "return";
}

export const hookAddresses = {
  callSite: 0x140001240,
  original: 0x1400012a0,
  hook: 0x1400015e0,
  logger: 0x140001690,
  returnSite: 0x140001245,
  iatSlot: 0x140004038
} as const;

export const hookTechniques: readonly HookTechnique[] = [
  {
    id: "callback",
    label: "Callback",
    title: "Callback registrado",
    description: "A engine fictícia chama uma função fornecida explicitamente pelo próprio laboratório.",
    boundary: "Nenhum código é reescrito: o contrato da API já prevê o callback."
  },
  {
    id: "function-pointer",
    label: "Ponteiro de função",
    title: "Slot controlado de função",
    description: "Um ponteiro pertencente ao processo didático troca o destino e preserva a função original.",
    boundary: "O slot e os dois destinos fazem parte deste binário fictício."
  },
  {
    id: "iat",
    label: "Slot IAT",
    title: "Import do próprio artefato",
    description: "O modelo substitui um slot de importação pertencente ao artefato do laboratório.",
    boundary: "Não enumera módulos, PIDs nem tabelas de processos externos."
  },
  {
    id: "rel32",
    label: "JMP rel32",
    title: "Desvio relativo conceitual",
    description: "O deslocamento ilustra como destino = próxima instrução + rel32 em x86-64.",
    boundary: "Bytes representativos; não há patch de memória executável."
  }
] as const;

export function formatHookAddress(value: number): string {
  return `0x${value.toString(16).toUpperCase().padStart(16, "0")}`;
}

export function littleEndianBytes(value: number, byteLength: number): readonly string[] {
  let remaining = BigInt(value);
  return Array.from({ length: byteLength }, () => {
    const byte = Number(remaining & 0xffn);
    remaining >>= 8n;
    return byte.toString(16).toUpperCase().padStart(2, "0");
  });
}

export function rel32CallBytes(callSite: number, target: number) {
  const displacement = target - (callSite + 5);
  const unsigned = displacement >>> 0;
  return {
    displacement,
    bytes: ["E8", ...littleEndianBytes(unsigned, 4)] as readonly string[]
  };
}

export const originalCall = rel32CallBytes(hookAddresses.callSite, hookAddresses.original);
export const interceptedCall = rel32CallBytes(hookAddresses.callSite, hookAddresses.hook);

export const beforeHookFlow: readonly HookFlowNode[] = [
  { id: "call", label: "call ApplyDamage", detail: "call site", address: hookAddresses.callSite, role: "caller" },
  { id: "original", label: "ApplyDamage original", detail: "health -= amount", address: hookAddresses.original, role: "target" },
  { id: "return", label: "retorno", detail: "continua no caller", address: hookAddresses.returnSite, role: "return" }
] as const;

export const afterHookFlow: readonly HookFlowNode[] = [
  { id: "call", label: "call ApplyDamage", detail: "mesmo call site", address: hookAddresses.callSite, role: "caller" },
  { id: "hook", label: "LabDamageHook", detail: "função substituta", address: hookAddresses.hook, role: "interceptor" },
  { id: "logger", label: "callback logger", detail: "observa argumentos", address: hookAddresses.logger, role: "observer" },
  { id: "original", label: "ApplyDamage original", detail: "preservada", address: hookAddresses.original, role: "target" },
  { id: "return", label: "retorno", detail: "volta ao caller", address: hookAddresses.returnSite, role: "return" }
] as const;
