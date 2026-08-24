"use client";

import type { ExecutionJob } from "@0xlab/contracts";
import { AlertTriangle, ArrowDown, ArrowRight, Binary, Braces, Check, CircleDashed, Cpu, FileCode2, Gauge, Info, LoaderCircle, Play, ScanLine, Settings2, TerminalSquare } from "lucide-react";
import { useMemo, useState } from "react";
import { ProvenanceBadge, WorkbenchEmptyState } from "@/components/ui/lab-system";
import { executeSandbox } from "@/lib/sandbox-execution";

type Compiler = "GCC" | "Clang" | "MSVC";
type Optimization = "-O0" | "-O1" | "-O2" | "-O3" | "-Os";
type ArtifactTab = "disassembly" | "sections" | "diagnostics" | "execution";

interface AsmLine {
  readonly address: string;
  readonly bytes: string;
  readonly mnemonic: string;
  readonly operands: string;
  readonly note?: string;
}

const optimizedWindows: readonly AsmLine[] = [
  { address: "0x140001000", bytes: "8B C1", mnemonic: "mov", operands: "eax, ecx", note: "a chega em ECX; EAX carrega o retorno" },
  { address: "0x140001002", bytes: "03 C2", mnemonic: "add", operands: "eax, edx", note: "b chega em EDX" },
  { address: "0x140001004", bytes: "C3", mnemonic: "ret", operands: "", note: "RIP volta ao caller" }
];

const optimizedSysV: readonly AsmLine[] = [
  { address: "0x401000", bytes: "8D 04 37", mnemonic: "lea", operands: "eax, [rdi + rsi]", note: "GCC/Clang usam RDI e RSI no System V ABI" },
  { address: "0x401003", bytes: "C3", mnemonic: "ret", operands: "", note: "o inteiro retorna em EAX" }
];

const unoptimizedWindows: readonly AsmLine[] = [
  { address: "0x140001000", bytes: "89 4C 24 08", mnemonic: "mov", operands: "dword ptr [rsp+8], ecx" },
  { address: "0x140001004", bytes: "89 54 24 10", mnemonic: "mov", operands: "dword ptr [rsp+16], edx" },
  { address: "0x140001008", bytes: "8B 44 24 08", mnemonic: "mov", operands: "eax, dword ptr [rsp+8]" },
  { address: "0x14000100C", bytes: "03 44 24 10", mnemonic: "add", operands: "eax, dword ptr [rsp+16]" },
  { address: "0x140001010", bytes: "C3", mnemonic: "ret", operands: "" }
];

const unoptimizedSysV: readonly AsmLine[] = [
  { address: "0x401000", bytes: "55", mnemonic: "push", operands: "rbp" },
  { address: "0x401001", bytes: "48 89 E5", mnemonic: "mov", operands: "rbp, rsp" },
  { address: "0x401004", bytes: "89 7D FC", mnemonic: "mov", operands: "dword [rbp-4], edi" },
  { address: "0x401007", bytes: "89 75 F8", mnemonic: "mov", operands: "dword [rbp-8], esi" },
  { address: "0x40100A", bytes: "8B 45 FC", mnemonic: "mov", operands: "eax, dword [rbp-4]" },
  { address: "0x40100D", bytes: "03 45 F8", mnemonic: "add", operands: "eax, dword [rbp-8]" },
  { address: "0x401010", bytes: "5D", mnemonic: "pop", operands: "rbp" },
  { address: "0x401011", bytes: "C3", mnemonic: "ret", operands: "" }
];

const optimizationNotes: Readonly<Record<Optimization, { title: string; detail: string }>> = {
  "-O0": { title: "Debug first", detail: "Preserva estrutura e temporários; stack frame explícito." },
  "-O1": { title: "Local cleanup", detail: "Remove tráfego redundante sem transformar agressivamente." },
  "-O2": { title: "Production balance", detail: "Inlining, data flow e simplificações seguras." },
  "-O3": { title: "Throughput", detail: "Inclui vetorização e transformações mais agressivas." },
  "-Os": { title: "Code size", detail: "Favorece um binário menor e cache de instruções." }
};

const sourceDefault = `int soma(int a, int b)
{
    return a + b;
}`;

export function CompilerExplorer() {
  const [compiler, setCompiler] = useState<Compiler>("GCC");
  const [optimization, setOptimization] = useState<Optimization>("-O2");
  const [source, setSource] = useState(sourceDefault);
  const [job, setJob] = useState<ExecutionJob | null>(null);
  const [running, setRunning] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [artifactTab, setArtifactTab] = useState<ArtifactTab>("disassembly");
  const lines = useMemo(() => {
    const optimized = optimization !== "-O0";
    if (compiler === "MSVC") return optimized ? optimizedWindows : unoptimizedWindows;
    return optimized ? optimizedSysV : unoptimizedSysV;
  }, [compiler, optimization]);
  const instructionBytes = lines.flatMap((line) => line.bytes.split(" ")).length;
  const result = job?.result;
  const artifacts = result?.artifacts?.provenance === "real-compiler-artifact" ? result.artifacts : undefined;
  const artifactText = artifactTab === "disassembly"
    ? artifacts?.disassembly
    : artifactTab === "sections"
      ? artifacts?.sections
      : artifactTab === "diagnostics"
        ? result?.diagnostics.map((diagnostic) => `${diagnostic.file ?? "soma.cpp"}:${diagnostic.line ?? "-"}:${diagnostic.column ?? "-"} ${diagnostic.severity}: ${diagnostic.message}`).join("\n")
        : result ? [`stdout:\n${result.stdout || "(vazio)"}`, `stderr:\n${result.stderr || "(vazio)"}`, `exit: ${result.runExitCode ?? "não executado"} · ${result.durationMs} ms`].join("\n\n") : undefined;

  async function compileRealArtifact() {
    if (compiler === "MSVC" || running) return;
    setRunning(true);
    setRequestError(null);
    setJob(null);
    try {
      const nextJob = await executeSandbox({
        language: "cpp",
        compiler: compiler === "GCC" ? "g++" : "clang++",
        flags: ["-Wall", "-Wextra", "-g", optimization, "-std=c++20"],
        files: [{ name: "soma.cpp", content: source }],
        onJob: setJob
      });
      setJob(nextJob);
      if (!nextJob.result?.artifacts) setArtifactTab("diagnostics");
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : "Não foi possível solicitar a compilação.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="compiler-lab-page">
      <header className="compiler-header">
        <div><span className="eyebrow">C/C++ ↔ Assembly ↔ ELF</span><h1>Navegue pela transformação do programa.</h1><p>Compare o modelo de lowering com artefatos realmente extraídos de um job Linux isolado. Cada superfície declara a própria proveniência.</p></div>
        <div className="compiler-controls">
          <label>COMPILADOR<select value={compiler} onChange={(event) => { setCompiler(event.target.value as Compiler); setJob(null); setRequestError(null); }}><option>GCC</option><option>Clang</option><option>MSVC</option></select></label>
          <label>OTIMIZAÇÃO<select value={optimization} onChange={(event) => { setOptimization(event.target.value as Optimization); setJob(null); }}><option>-O0</option><option>-O1</option><option>-O2</option><option>-O3</option><option>-Os</option></select></label>
          <span data-online={Boolean(artifacts)}><i />{compiler === "MSVC" ? "modelo Win32 · sem execução" : artifacts ? "artefato Linux capturado" : "execução disponível no sandbox"}</span>
          <button className="compiler-run" type="button" disabled={compiler === "MSVC" || running} onClick={compileRealArtifact}>{running ? <LoaderCircle className="spin" size={12} /> : <Play size={12} fill="currentColor" />}{compiler === "MSVC" ? "Somente modelo" : running ? "Compilando…" : "Gerar ELF real"}</button>
        </div>
      </header>

      <section className="compiler-pipeline" aria-label="Pipeline de compilação">
        {[
          { icon: Braces, label: "C / C++", detail: "source" },
          { icon: Settings2, label: "Pré-processador", detail: "includes + macros" },
          { icon: Cpu, label: "Compilador", detail: `${compiler} ${optimization}` },
          { icon: FileCode2, label: "Assembly", detail: compiler === "MSVC" ? "Windows x64" : "System V AMD64" },
          { icon: Binary, label: "Assembler", detail: "objeto relocável" },
          { icon: Gauge, label: "Linker", detail: "symbols + sections" },
          { icon: TerminalSquare, label: compiler === "MSVC" ? "PE" : "ELF", detail: artifacts ? "capturado" : "aguardando job" }
        ].map(({ icon: Icon, label, detail }, index, stages) => <div key={label}><span><Icon size={15} /></span><strong>{label}</strong><small>{detail}</small>{index < stages.length - 1 ? <ArrowRight size={14} /> : null}</div>)}
      </section>

      <div className="compiler-provenance-row">
        <ProvenanceBadge kind="model" detail={`lowering didático · ${instructionBytes} bytes representativos`} />
        {artifacts ? <ProvenanceBadge kind="artifact" detail={`${compiler} ${optimization} · Linux x86-64 · endereços de link`} /> : <ProvenanceBadge kind="unavailable" detail={compiler === "MSVC" ? "não há runner Windows" : "execute para extrair objdump/readelf"} />}
      </div>

      <nav className="optimization-strip" aria-label="Níveis de otimização">
        {(Object.keys(optimizationNotes) as Optimization[]).map((level) => <button type="button" data-active={optimization === level} onClick={() => setOptimization(level)} key={level}><strong>{level}</strong><span>{optimizationNotes[level].title}</span></button>)}
      </nav>

      <main className="compiler-workbench">
        <section className="compiler-editor source-editor">
          <header><span><Braces size={11} />SOURCE · soma.cpp</span><small>C++20 editável</small></header>
          <div className="editor-body"><div className="editor-gutter">{source.split("\n").map((_, index) => <span key={index}>{index + 1}</span>)}</div><textarea spellCheck={false} aria-label="Código C++ para compilação" value={source} onChange={(event) => { setSource(event.target.value); setJob(null); }} /></div>
          <footer><span>ENTRADA DO JOB</span><span>{source.length} caracteres</span></footer>
        </section>

        <section className="compiler-editor assembly-output">
          <header><span><FileCode2 size={11} />ASSEMBLY · MODELO</span><small>sintaxe Intel</small></header>
          <div className="asm-output-lines">{lines.map((line, index) => <div key={`${line.address}-${index}`}><span>{index + 1}</span><code className="asm-label">{index === 0 ? "soma:" : ""}</code><code><b>{line.mnemonic}</b>{line.operands ? ` ${line.operands}` : ""}</code></div>)}</div>
          <div className="compiler-decision"><Info size={13} /><div><strong>{optimizationNotes[optimization].title}</strong><p>{optimizationNotes[optimization].detail}</p></div></div>
        </section>

        <aside className="compiler-inspector">
          <header><ScanLine size={11} /><span>NOTAS DE LOWERING</span></header>
          <div className="abi-contract"><span>ABI ATIVA</span><strong>{compiler === "MSVC" ? "Windows x64" : "System V AMD64"}</strong><code>{compiler === "MSVC" ? "a → ECX   b → EDX   retorno → EAX" : "a → EDI   b → ESI   retorno → EAX"}</code></div>
          <div className="lowering-list">{lines.map((line, index) => <p key={`${line.address}-note`} data-active={Boolean(line.note)}><span>{String(index + 1).padStart(2, "0")}</span><code>{line.mnemonic}</code><small>{line.note ?? "support instruction emitted at this optimization level"}</small></p>)}</div>
          <div className="compiler-metrics"><p><span>instruções</span><strong>{lines.length}</strong></p><p><span>código</span><strong>{instructionBytes} B</strong></p><p><span>stack frame</span><strong>{optimization === "-O0" ? "sim" : "não"}</strong></p></div>
        </aside>
      </main>

      <section className="compiler-artifacts" aria-label="Artefatos do compilador">
        <header>
          <div><span className="eyebrow">Explorador de artefatos</span><h2>Do job isolado para objdump e readelf.</h2></div>
          {artifacts ? <ProvenanceBadge kind="artifact" detail="runner Linux · container descartável" /> : <ProvenanceBadge kind="unavailable" detail="nenhuma compilação capturada" />}
        </header>
        <nav aria-label="Artefato exibido">
          {(["disassembly", "sections", "diagnostics", "execution"] as const).map((tab) => (
            <button type="button" data-active={artifactTab === tab} onClick={() => setArtifactTab(tab)} key={tab}>
              {{ disassembly: "Disassembly", sections: "Sections ELF", diagnostics: "Diagnósticos", execution: "Execução" }[tab]}
            </button>
          ))}
        </nav>
        {requestError ? <div className="compiler-artifact-error"><AlertTriangle size={14} /><span><strong>O job não foi criado.</strong>{requestError}</span></div> : null}
        {artifactText ? <pre>{artifactText || "Nenhuma linha produzida para este artefato."}</pre> : (
          <WorkbenchEmptyState
            icon={compiler === "MSVC" ? CircleDashed : Binary}
            title={compiler === "MSVC" ? "Execução Windows não está disponível" : "Nenhum artefato real capturado"}
            description={compiler === "MSVC" ? "Esta aba mantém apenas o modelo conceitual Win32. Selecione GCC ou Clang para gerar um ELF no runner Linux." : "Gere o ELF para inspecionar disassembly, sections, diagnósticos, stdout e o status real do processo."}
          >
            {compiler !== "MSVC" ? <button className="compiler-run" type="button" disabled={running} onClick={compileRealArtifact}>{running ? <LoaderCircle className="spin" size={12} /> : <Play size={12} />} Gerar artefatos</button> : null}
          </WorkbenchEmptyState>
        )}
        {artifacts ? <footer><Check size={11} /> proveniência: real-compiler-artifact · endereços: link-time virtual address · não é um trace de CPU</footer> : null}
      </section>

      <section className="opcode-explorer" id="opcodes">
        <header className="compiler-section-title"><div><span className="eyebrow">Opcode Explorer · modelo educacional</span><h2>Uma instrução também é uma sequência de bytes.</h2></div><p><code>B8 01 00 00 00</code> → <code>mov eax, 1</code></p></header>
        <div className="opcode-table" role="table" aria-label="Opcodes gerados">
          <header role="row"><span>ADDRESS</span><span>BYTES</span><span>INSTRUCTION</span><span>OPERANDS</span><span>SIZE</span></header>
          {lines.map((line) => <div role="row" key={line.address}><code>{line.address}</code><code>{line.bytes}</code><strong>{line.mnemonic}</strong><code>{line.operands || "—"}</code><span>{line.bytes.split(" ").length} B</span></div>)}
        </div>
      </section>

      <section className="abi-comparator" id="abi">
        <header className="compiler-section-title"><div><span className="eyebrow">Calling conventions</span><h2>Mesma função, contratos diferentes.</h2></div><LinkToAssembly /></header>
        <div className="abi-columns">
          <article><header><span>WINDOWS X64</span><strong>Microsoft ABI</strong></header><AbiRow label="Integer args" value="RCX · RDX · R8 · R9" /><AbiRow label="Return" value="RAX / XMM0" /><AbiRow label="Stack" value="16-byte aligned outside prologue" /><AbiRow label="Caller area" value="32-byte shadow space" /><AbiRow label="Caller-saved" value="RAX · RCX · RDX · R8–R11" /><AbiRow label="Callee-saved" value="RBX · RBP · RSI · RDI · R12–R15" /></article>
          <article><header><span>SYSTEM V AMD64</span><strong>Linux / BSD / macOS</strong></header><AbiRow label="Integer args" value="RDI · RSI · RDX · RCX · R8 · R9" /><AbiRow label="Return" value="RAX / XMM0" /><AbiRow label="Stack" value="16-byte aligned before call" /><AbiRow label="Below RSP" value="128-byte red zone for leaf work" /><AbiRow label="Caller-saved" value="RAX · RCX · RDX · RSI · RDI · R8–R11" /><AbiRow label="Callee-saved" value="RBX · RBP · R12–R15" /></article>
        </div>
        <div className="abi-call-flow"><span>CALLER</span><ArrowDown size={12} /><span>place args + preserve volatile state</span><ArrowDown size={12} /><span className="active">call / return address on stack</span><ArrowDown size={12} /><span>CALLEE · prologue · body · epilogue</span></div>
      </section>
    </div>
  );
}

function AbiRow({ label, value }: { readonly label: string; readonly value: string }) {
  return <p><span>{label}</span><code>{value}</code><Check size={10} /></p>;
}

function LinkToAssembly() {
  return <a href="/labs/assembly"><Gauge size={12} />ver no Visualizador de Assembly <ArrowRight size={11} /></a>;
}
