import { parseAssembly } from "./simulator";
import type { ParsedInstruction } from "./types";

export type InferenceConfidence = "high" | "medium" | "low";

export interface InferredCLine {
  readonly id: string;
  readonly text: string;
  readonly assemblyLines: readonly number[];
  readonly confidence: InferenceConfidence;
  readonly explanation: string;
}

export interface AssemblyToCResult {
  readonly code: string;
  readonly lines: readonly InferredCLine[];
  readonly supportedInstructions: number;
  readonly totalInstructions: number;
  readonly warnings: readonly string[];
  readonly assumptions: readonly string[];
}

type CanonicalRegister =
  | "RAX" | "RBX" | "RCX" | "RDX" | "RSI" | "RDI" | "RBP" | "RSP" | "RIP"
  | "R8" | "R9" | "R10" | "R11" | "R12" | "R13" | "R14" | "R15";

interface ComparisonState {
  readonly kind: "cmp" | "test";
  readonly left: string;
  readonly right: string;
}

const REGISTER_ALIASES: Readonly<Record<string, CanonicalRegister>> = {
  RAX: "RAX", EAX: "RAX", AX: "RAX", AL: "RAX", AH: "RAX",
  RBX: "RBX", EBX: "RBX", BX: "RBX", BL: "RBX", BH: "RBX",
  RCX: "RCX", ECX: "RCX", CX: "RCX", CL: "RCX", CH: "RCX",
  RDX: "RDX", EDX: "RDX", DX: "RDX", DL: "RDX", DH: "RDX",
  RSI: "RSI", ESI: "RSI", SI: "RSI", SIL: "RSI",
  RDI: "RDI", EDI: "RDI", DI: "RDI", DIL: "RDI",
  RBP: "RBP", EBP: "RBP", BP: "RBP", BPL: "RBP",
  RSP: "RSP", ESP: "RSP", SP: "RSP", SPL: "RSP",
  RIP: "RIP", EIP: "RIP",
  R8: "R8", R8D: "R8", R8W: "R8", R8B: "R8",
  R9: "R9", R9D: "R9", R9W: "R9", R9B: "R9",
  R10: "R10", R10D: "R10", R10W: "R10", R10B: "R10",
  R11: "R11", R11D: "R11", R11W: "R11", R11B: "R11",
  R12: "R12", R12D: "R12", R12W: "R12", R12B: "R12",
  R13: "R13", R13D: "R13", R13W: "R13", R13B: "R13",
  R14: "R14", R14D: "R14", R14W: "R14", R14B: "R14",
  R15: "R15", R15D: "R15", R15W: "R15", R15B: "R15"
};

const SYSV_ARGUMENTS = ["RDI", "RSI", "RDX", "RCX", "R8", "R9"] as const;
const REGISTER_TOKEN = /%?\b(?:r(?:1[0-5]|[8-9]|ax|bx|cx|dx|si|di|bp|sp|ip)d?|e(?:ax|bx|cx|dx|si|di|bp|sp|ip)|(?:ax|bx|cx|dx|si|di|bp|sp)|(?:al|ah|bl|bh|cl|ch|dl|dh|sil|dil|bpl|spl)|r(?:1[0-5]|[8-9])(?:w|b))\b/gi;

function canonicalRegister(token: string): CanonicalRegister | undefined {
  return REGISTER_ALIASES[token.replace(/^%/, "").toUpperCase()];
}

function defaultVariableFor(register: CanonicalRegister): string {
  if (register === "RAX") return "result";
  if (register === "RSP") return "stack_pointer";
  if (register === "RBP") return "frame_pointer";
  if (register === "RIP") return "instruction_pointer";
  return register.toLowerCase();
}

function argumentVariableFor(register: (typeof SYSV_ARGUMENTS)[number]): string {
  const argumentIndex = SYSV_ARGUMENTS.indexOf(register as (typeof SYSV_ARGUMENTS)[number]);
  return `${register.toLowerCase()}_arg${argumentIndex}`;
}

function variableFor(register: CanonicalRegister, names?: ReadonlyMap<CanonicalRegister, string>): string {
  return names?.get(register) ?? defaultVariableFor(register);
}

function registersInOperand(operand: string): readonly CanonicalRegister[] {
  const registers = operand.match(REGISTER_TOKEN) ?? [];
  return [...new Set(registers.map(canonicalRegister).filter((register): register is CanonicalRegister => Boolean(register)))];
}

function registersReadBy(instruction: ParsedInstruction): readonly CanonicalRegister[] {
  const { mnemonic, operands } = instruction;
  if (["ret", "jmp", "je", "jz", "jne", "jnz", "jg", "jge", "jl", "jle", "ja", "jae", "jb", "jbe", "nop", "leave"].includes(mnemonic)) return [];
  if (["mov", "movzx", "movsx", "lea", "pop"].includes(mnemonic)) return operands.slice(1).flatMap(registersInOperand);
  if (mnemonic.startsWith("set")) return [];
  return operands.flatMap(registersInOperand);
}

function registerWrittenBy(instruction: ParsedInstruction): CanonicalRegister | undefined {
  if (["mov", "movzx", "movsx", "lea", "pop", "add", "sub", "imul", "and", "or", "xor", "inc", "dec", "shl", "shr", "sar"].includes(instruction.mnemonic)) {
    return canonicalRegister(instruction.operands[0] ?? "");
  }
  if (instruction.mnemonic.startsWith("set") || instruction.mnemonic.startsWith("cmov")) return canonicalRegister(instruction.operands[0] ?? "");
  if (["call", "idiv", "div"].includes(instruction.mnemonic)) return "RAX";
  return undefined;
}

function sanitizeIdentifier(value: string, prefix = "symbol"): string {
  const normalized = value.replace(/^\./, "").replace(/[^A-Za-z0-9_]/g, "_");
  if (!normalized) return prefix;
  return /^\d/.test(normalized) ? `${prefix}_${normalized}` : normalized;
}

function replaceRegisterTokens(value: string, names?: ReadonlyMap<CanonicalRegister, string>): string {
  return value.replace(REGISTER_TOKEN, (token) => {
    const register = canonicalRegister(token);
    return register ? variableFor(register, names) : token;
  });
}

function stripOperandQualifiers(value: string): string {
  return value
    .replace(/\b(?:byte|word|dword|qword|tword|xmmword|ymmword|zmmword)\s+(?:ptr\s+)?/gi, "")
    .replace(/\b(?:ptr|offset|rel)\b/gi, "")
    .replace(/^[$#]/, "")
    .trim();
}

function symbolicExpression(value: string, names?: ReadonlyMap<CanonicalRegister, string>): string {
  return replaceRegisterTokens(stripOperandQualifiers(value), names)
    .replace(/\.([A-Za-z_]\w*)/g, "symbol_$1")
    .replace(/\s+/g, " ")
    .trim();
}

function addressExpression(value: string, names?: ReadonlyMap<CanonicalRegister, string>): string {
  const stripped = stripOperandQualifiers(value);
  const memory = stripped.match(/\[([^\]]+)\]/)?.[1];
  return symbolicExpression(memory ?? stripped, names);
}

function valueExpression(value: string, names?: ReadonlyMap<CanonicalRegister, string>): string {
  const stripped = stripOperandQualifiers(value);
  if (/\[[^\]]+\]/.test(stripped)) return `*(uint64_t *)(${addressExpression(stripped, names)})`;
  return symbolicExpression(stripped || "0", names);
}

function assignmentTarget(value: string, names?: ReadonlyMap<CanonicalRegister, string>): string {
  const stripped = stripOperandQualifiers(value);
  if (/\[[^\]]+\]/.test(stripped)) return `*(uint64_t *)(${addressExpression(stripped, names)})`;
  return symbolicExpression(stripped || "unknown_target", names);
}

function branchCondition(mnemonic: string, comparison?: ComparisonState): string {
  if (!comparison) return "condition_from_flags";
  const equalityBase = comparison.kind === "test"
    ? comparison.left === comparison.right ? comparison.left : `(${comparison.left} & ${comparison.right})`
    : comparison.left;
  const equalityRight = comparison.kind === "test" ? "0" : comparison.right;
  const relation: Readonly<Record<string, string>> = {
    je: "==", jz: "==", jne: "!=", jnz: "!=",
    jg: ">", jge: ">=", jl: "<", jle: "<=",
    ja: ">", jae: ">=", jb: "<", jbe: "<="
  };
  return `${equalityBase} ${relation[mnemonic] ?? "/* flags */"} ${equalityRight}`;
}

function labelFor(value: string): string {
  return `label_${sanitizeIdentifier(value, "target")}`;
}

function sourceRegisters(instructions: readonly ParsedInstruction[]): {
  readonly encountered: ReadonlySet<CanonicalRegister>;
  readonly inputArguments: ReadonlySet<CanonicalRegister>;
} {
  const encountered = new Set<CanonicalRegister>();
  const inputArguments = new Set<CanonicalRegister>();
  const written = new Set<CanonicalRegister>();

  for (const instruction of instructions) {
    for (const operand of instruction.operands) {
      for (const register of registersInOperand(operand)) encountered.add(register);
    }
    for (const register of registersReadBy(instruction)) {
      if (SYSV_ARGUMENTS.includes(register as (typeof SYSV_ARGUMENTS)[number]) && !written.has(register)) inputArguments.add(register);
    }
    const destination = registerWrittenBy(instruction);
    if (destination) written.add(destination);
  }
  return { encountered, inputArguments };
}

/**
 * Reconstructs readable C-like control flow from a deliberately small Intel
 * x86-64 subset. This is an educational decompiler model: it preserves the
 * evidence line-by-line and never claims to recover the original source.
 */
export function inferAssemblyToC(source: string): AssemblyToCResult {
  const program = parseAssembly(source);
  const instructions = program.instructions;
  const lines: InferredCLine[] = [];
  const warnings: string[] = [];
  const unsupported = new Set<string>();
  const { encountered, inputArguments } = sourceRegisters(instructions);
  const branchTargets = new Set(instructions
    .filter((instruction) => instruction.mnemonic === "jmp" || instruction.mnemonic.startsWith("j"))
    .map((instruction) => instruction.operands[0]?.toLowerCase())
    .filter((target): target is string => Boolean(target)));
  const firstLabel = instructions[0]?.label;
  const functionName = firstLabel && !firstLabel.startsWith(".")
    ? sanitizeIdentifier(firstLabel, "inferred_function")
    : "inferred_function";
  let supportedInstructions = 0;
  let comparison: ComparisonState | undefined;
  const availableArguments = new Set<CanonicalRegister>(inputArguments);

  function emit(text: string, assemblyLines: readonly number[] = [], confidence: InferenceConfidence = "high", explanation = "Estrutura adicionada pelo modelo educacional."): void {
    lines.push({ id: `inferred-c-${lines.length}`, text, assemblyLines, confidence, explanation });
  }

  emit("/* C inferido: nomes, tipos e o source original não são recuperáveis. */", [], "high", "Limite fundamental de qualquer decompilador.");
  emit("/* Modelo educacional: x86-64 · Intel · System V. */", [], "high", "Hipóteses usadas para nomear registradores de argumentos.");
  emit("#include <stdint.h>");
  emit("");

  if (!instructions.length) {
    emit("/* Digite instruções Assembly para iniciar a reconstrução. */", [], "low", "Nenhuma instrução analisável foi encontrada.");
    return {
      code: lines.map((line) => line.text).join("\n"),
      lines,
      supportedInstructions: 0,
      totalInstructions: 0,
      warnings: ["Nenhuma instrução x86-64 foi encontrada."],
      assumptions: ["Sintaxe Intel", "ABI System V x86-64", "Tipos inteiros provisórios de 64 bits"]
    };
  }

  const highestInputArgument = Math.max(-1, ...[...inputArguments].map((register) => SYSV_ARGUMENTS.indexOf(register as (typeof SYSV_ARGUMENTS)[number])));
  const parameterRegisters = SYSV_ARGUMENTS.slice(0, highestInputArgument + 1);
  const registerNames = new Map<CanonicalRegister, string>(parameterRegisters.map((register) => [register, argumentVariableFor(register)]));
  const parameters = parameterRegisters
    .map((register) => `uint64_t ${variableFor(register, registerNames)}`)
    .join(", ");
  emit(`uint64_t ${functionName}(${parameters || "void"}) {`, [], "medium", "Assinatura inferida pelos registradores lidos antes de serem sobrescritos.");

  const declaredRegisters = [...encountered].filter((register) => {
    if (register === "RAX") return false;
    if (registerNames.has(register)) return false;
    return register !== "RSP" && register !== "RBP" && register !== "RIP";
  });
  if (encountered.has("RAX") || instructions.some((instruction) => instruction.mnemonic === "ret")) {
    emit("    uint64_t result = 0;", [], "medium", "RAX/EAX costuma transportar o valor de retorno, mas o tipo exato foi perdido.");
  }
  for (const register of declaredRegisters) {
    emit(`    uint64_t ${variableFor(register, registerNames)} = 0;`, [], "medium", `Variável temporária criada para representar ${register}.`);
  }
  if (encountered.has("RSP")) emit("    uintptr_t stack_pointer = 0;", [], "low", "Símbolo abstrato; não é um endereço real capturado.");
  if (encountered.has("RBP")) emit("    uintptr_t frame_pointer = 0;", [], "low", "Símbolo abstrato; não é um endereço real capturado.");
  if (encountered.has("RIP")) emit("    uintptr_t instruction_pointer = 0;", [], "low", "Símbolo abstrato usado para endereçamento relativo.");
  if (encountered.size) emit("");

  instructions.forEach((instruction, index) => {
    const { mnemonic, operands, line } = instruction;
    const destinationRegister = registerWrittenBy(instruction);
    if (destinationRegister && SYSV_ARGUMENTS.includes(destinationRegister as (typeof SYSV_ARGUMENTS)[number])) availableArguments.add(destinationRegister);

    if (instruction.label) {
      const isFunctionNameOnly = index === 0 && instruction.label === firstLabel && !branchTargets.has(instruction.label.toLowerCase());
      if (!isFunctionNameOnly) emit(`${labelFor(instruction.label)}:`, [line], "high", `Destino de controle associado ao label ${instruction.label}.`);
    }

    const destination = assignmentTarget(operands[0] ?? "unknown_target", registerNames);
    const right = valueExpression(operands[1] ?? "0", registerNames);
    let translated: string | undefined;
    let confidence: InferenceConfidence = "high";
    let explanation = `Reconstrução direta de ${instruction.source}.`;

    if (mnemonic === "push" && canonicalRegister(operands[0] ?? "") === "RBP") {
      translated = "    /* prólogo: preserva o frame pointer anterior */";
      confidence = "medium";
    } else if (mnemonic === "pop" && canonicalRegister(operands[0] ?? "") === "RBP") {
      translated = "    /* epílogo: restaura o frame pointer anterior */";
      confidence = "medium";
    } else if (mnemonic === "mov" && canonicalRegister(operands[0] ?? "") === "RBP" && canonicalRegister(operands[1] ?? "") === "RSP") {
      translated = "    frame_pointer = stack_pointer; /* estabelece o frame */";
      confidence = "medium";
    } else if (mnemonic === "mov" && canonicalRegister(operands[0] ?? "") === "RSP" && canonicalRegister(operands[1] ?? "") === "RBP") {
      translated = "    stack_pointer = frame_pointer; /* desfaz o frame */";
      confidence = "medium";
    } else if (mnemonic === "sub" && canonicalRegister(operands[0] ?? "") === "RSP") {
      translated = `    stack_pointer -= ${right}; /* reserva espaço no frame */`;
      confidence = "medium";
    } else if (mnemonic === "add" && canonicalRegister(operands[0] ?? "") === "RSP") {
      translated = `    stack_pointer += ${right}; /* libera espaço do frame */`;
      confidence = "medium";
    } else if (["mov", "movzx", "movsx"].includes(mnemonic)) {
      const cast = mnemonic === "movzx" ? "(uint64_t)" : mnemonic === "movsx" ? "(int64_t)" : "";
      translated = `    ${destination} = ${cast}${right};`;
      if (mnemonic !== "mov") confidence = "medium";
    } else if (mnemonic === "lea") {
      translated = `    ${destination} = (uintptr_t)(${addressExpression(operands[1] ?? "0", registerNames)});`;
      confidence = "medium";
      explanation = "LEA calcula um endereço/expressão; não implica leitura da memória.";
    } else if (["add", "sub", "and", "or", "xor", "shl", "shr", "sar"].includes(mnemonic)) {
      const operators: Readonly<Record<string, string>> = { add: "+=", sub: "-=", and: "&=", or: "|=", xor: "^=", shl: "<<=", shr: ">>=", sar: ">>=" };
      translated = mnemonic === "xor" && canonicalRegister(operands[0] ?? "") === canonicalRegister(operands[1] ?? "")
        ? `    ${destination} = 0;`
        : `    ${destination} ${operators[mnemonic]} ${right};`;
    } else if (mnemonic === "imul") {
      translated = operands.length >= 3
        ? `    ${destination} = ${valueExpression(operands[1] ?? "0", registerNames)} * ${valueExpression(operands[2] ?? "0", registerNames)};`
        : `    ${destination} *= ${right};`;
    } else if (mnemonic === "inc" || mnemonic === "dec") {
      translated = `    ${destination}${mnemonic === "inc" ? "++" : "--"};`;
    } else if (mnemonic === "cmp" || mnemonic === "test") {
      const left = valueExpression(operands[0] ?? "0", registerNames);
      const comparedRight = valueExpression(operands[1] ?? "0", registerNames);
      comparison = { kind: mnemonic, left, right: comparedRight };
      translated = mnemonic === "cmp"
        ? `    /* FLAGS ← compare(${left}, ${comparedRight}) */`
        : `    /* FLAGS ← test_bits(${left}, ${comparedRight}) */`;
      confidence = "medium";
      explanation = "CMP/TEST apenas atualiza flags; a condição aparece no branch que as consome.";
    } else if (["je", "jz", "jne", "jnz", "jg", "jge", "jl", "jle", "ja", "jae", "jb", "jbe"].includes(mnemonic)) {
      translated = `    if (${branchCondition(mnemonic, comparison)}) goto ${labelFor(operands[0] ?? "target")};`;
      confidence = comparison ? "high" : "low";
      explanation = comparison ? "Condição reconstruída a partir do CMP/TEST anterior." : "As flags de origem não estavam visíveis no trecho analisado.";
    } else if (mnemonic === "jmp") {
      translated = `    goto ${labelFor(operands[0] ?? "target")};`;
    } else if (mnemonic === "call") {
      const target = sanitizeIdentifier(operands[0] ?? "unknown_call", "function");
      const callArguments = SYSV_ARGUMENTS.filter((register) => availableArguments.has(register)).map((register) => variableFor(register, registerNames));
      translated = `    result = ${target}(${callArguments.join(", ")});`;
      confidence = "medium";
      explanation = "CALL foi representado com os registradores de argumentos observados; protótipo e efeitos colaterais são desconhecidos.";
    } else if (mnemonic === "ret") {
      translated = "    return result;";
      confidence = "medium";
      explanation = "RET devolve o controle; RAX/EAX é tratado como retorno pela ABI assumida.";
    } else if (mnemonic === "leave") {
      translated = "    /* epílogo: restaura stack e frame pointer */";
      confidence = "medium";
    } else if (mnemonic === "push") {
      translated = `    /* stack push: ${valueExpression(operands[0] ?? "0", registerNames)} */`;
      confidence = "low";
    } else if (mnemonic === "pop") {
      translated = `    /* ${destination} recebe o valor no topo da stack */`;
      confidence = "low";
    } else if (mnemonic === "nop") {
      translated = "    /* nop */";
    } else if (mnemonic === "syscall") {
      translated = "    /* syscall: transição user → kernel; contrato não inferido */";
      confidence = "low";
      explanation = "O número, a ABI e os efeitos da syscall exigem contexto externo.";
    }

    if (translated) {
      supportedInstructions += 1;
      emit(translated, [line], confidence, explanation);
      return;
    }

    unsupported.add(mnemonic);
    emit(`    /* não inferido: ${instruction.source.replace(/\*\//g, "* /")} */`, [line], "low", `O modelo não traduz ${mnemonic}; a evidência Assembly foi preservada.`);
  });

  emit("}");

  if (unsupported.size) warnings.push(`Instruções preservadas sem tradução: ${[...unsupported].sort().join(", ")}.`);
  if (/%[a-z]|\$[-\d]|\([^)]*%[a-z]/i.test(source)) warnings.push("O texto parece usar sintaxe AT&T; este modelo interpreta operandos na ordem Intel.");
  if (instructions.some((instruction) => instruction.mnemonic === "syscall")) warnings.push("Syscalls exigem contexto de ABI e foram mantidas como fronteira conceitual.");

  return {
    code: lines.map((line) => line.text).join("\n"),
    lines,
    supportedInstructions,
    totalInstructions: instructions.length,
    warnings,
    assumptions: [
      "Sintaxe Intel (destino, origem)",
      "ABI System V x86-64",
      "Tipos e nomes provisórios",
      "Gotos preservam o CFG quando a estrutura original é ambígua"
    ]
  };
}
