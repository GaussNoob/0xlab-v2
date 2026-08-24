"use client";

import { ArrowDown, Boxes, Braces, ChevronRight, Cpu, FileKey, Layers3, MemoryStick, Network, RotateCcw, Shield, Workflow } from "lucide-react";
import { useState } from "react";

type ProcessPanel = "anatomy" | "threads" | "modules" | "handles" | "memory" | "environment" | "security";

const panels: readonly { id: ProcessPanel; label: string }[] = [
  { id: "anatomy", label: "Anatomy" },
  { id: "threads", label: "Threads" },
  { id: "modules", label: "Modules" },
  { id: "handles", label: "Handles" },
  { id: "memory", label: "Memory" },
  { id: "environment", label: "Environment" },
  { id: "security", label: "Token" }
];

const threads = [
  { tid: "4824", role: "UI", state: "running", rip: "0x0000000140001630", rsp: "0x0000007FFDEFF6D0", rax: "0x0000000000000001", stack: "Stack A · 2 MiB reserve", start: "0xlab-demo!wWinMain" },
  { tid: "4831", role: "worker", state: "waiting", rip: "0x00007FFB12084210", rsp: "0x0000007FFDCFE940", rax: "0x0000000000000000", stack: "Stack B · 1 MiB reserve", start: "0xlab-demo!worker_main" }
] as const;

const switchStages = [
  { title: "Thread A running", detail: "RIP aponta para o código da UI e RSP para Stack A." },
  { title: "Save registers", detail: "O modelo conserva registers gerais e flags necessários à retomada." },
  { title: "Save RIP + RSP", detail: "Instruction e stack pointers passam a integrar o estado salvo de A." },
  { title: "Scheduler chooses B", detail: "Estado, prioridade e readiness alimentam a escolha conceitual." },
  { title: "Restore Thread B", detail: "RIP, RSP e registers de B voltam a ser o contexto arquitetural." },
  { title: "Thread B running", detail: "A CPU continua B a partir do estado restaurado." }
] as const;

const modules = [
  ["0xlab-demo.exe", "0x0000000140000000", "96 KiB", "signed training image"],
  ["ntdll.dll", "0x00007FFB14000000", "2.1 MiB", "Microsoft · image mapping"],
  ["kernel32.dll", "0x00007FFB12000000", "1.7 MiB", "Microsoft · image mapping"],
  ["lab-plugin.dll", "0x00007FFA81000000", "48 KiB", "controlled 0xLAB plugin"]
] as const;

const handles = [
  ["0x44", "File", "C:\\0xlab\\data\\trace.bin", "Read · Synchronize"],
  ["0xA8", "Event", "LabWorkerReady", "Modify state · Synchronize"],
  ["0xBC", "Section", "lab-shared-state", "Map read/write"],
  ["0xD0", "Process", "self · PID 4820", "Query limited information"]
] as const;

const regions = [
  ["0x0000000140000000", "IMAGE", "RX / R", "0xlab-demo.exe", "expected image"],
  ["0x000001A02C000000", "PRIVATE", "RW", "process heap", "committed"],
  ["0x000001A041000000", "MAPPED", "RW", "lab-shared-state", "section backing"],
  ["0x0000007FFDE00000", "PRIVATE", "RW + guard", "Thread A stack", "guard at low edge"]
] as const;

function ProcessPanelContent({ panel, threadIndex }: { readonly panel: ProcessPanel; readonly threadIndex: number }) {
  const thread = threads[threadIndex] ?? threads[0];
  if (panel === "anatomy") return <div className="px-anatomy">
    <article><header>PROCESS · PID 4820</header><span>Virtual Address Space</span><span>Handle table / resources</span><span>Token + security context</span><span>2 threads</span></article>
    <ChevronRight size={14} />
    <article className="px-peb"><header>PEB · user-mode structure</header><span>ProcessParameters</span><span>loader-related state</span><span>runtime information</span><span>module list view</span></article>
    <ChevronRight size={14} />
    <div className="px-thread-tree"><article><header>Thread A</header><span>TEB A · TLS / stack bounds</span><span>register context A</span></article><article><header>Thread B</header><span>TEB B · TLS / stack bounds</span><span>register context B</span></article></div>
    <p><strong>PCB</strong> é o conceito acadêmico de metadados necessários ao processo. Windows usa vários objetos e estruturas; <strong>EPROCESS/KPROCESS/ETHREAD/KTHREAD são internos, versionados e não constituem ABI pública.</strong></p>
  </div>;

  if (panel === "threads") return <div className="px-thread-detail">
    <div className="px-thread-cards">{threads.map((item, index) => <article data-active={index === threadIndex} key={item.tid}><header><span>TID {item.tid} · {item.role}</span><b>{item.state}</b></header><code>RIP {item.rip}</code><code>RSP {item.rsp}</code><code>RAX {item.rax}</code><small>{item.stack}</small><small>start: {item.start}</small></article>)}</div>
    <div className="px-thread-diagram"><article><strong>THREAD A</strong><span>Registers A</span><span>Stack A</span></article><div><ArrowDown size={13} /><b>Scheduler</b><ArrowDown size={13} /></div><article><strong>THREAD B</strong><span>Registers B</span><span>Stack B</span></article></div>
    <p>Selecionado: TID {thread.tid}. Um thread possui stack e register context próprios; os threads do processo compartilham heap, módulos e mappings.</p>
  </div>;

  if (panel === "modules") return <div className="px-table"><header><span>MODULE</span><span>BASE / SIZE</span><span>PROVENANCE</span></header>{modules.map(([name, base, size, provenance]) => <div key={name}><code>{name}</code><span>{base}<small>{size}</small></span><b>{provenance}</b></div>)}<p>Module inventory é snapshot do loader state. Compare path, signer, range, hash e image-load timeline antes de interpretar ausência ou presença.</p></div>;
  if (panel === "handles") return <div className="px-table"><header><span>HANDLE / TYPE</span><span>OBJECT NAME</span><span>GRANTED ACCESS</span></header>{handles.map(([value, type, name, rights]) => <div key={value}><code>{value}<small>{type}</small></code><span>{name}</span><b>{rights}</b></div>)}<p>HANDLE é uma entrada na tabela do processo com rights; não é endereço do objeto kernel. IDs podem ser reutilizados, handles mantêm referência enquanto válidos.</p></div>;
  if (panel === "memory") return <div className="px-table"><header><span>BASE / TYPE</span><span>PROTECTION / BACKING</span><span>ASSESSMENT</span></header>{regions.map(([base, type, protection, backing, assessment]) => <div key={base}><code>{base}<small>{type}</small></code><span>{protection}<small>{backing}</small></span><b>{assessment}</b></div>)}<p>O lab não lê VADs ou PTEs do host. Esta vista conecta snapshots sintéticos a VirtualQuery, mappings, provenance e threads.</p></div>;
  if (panel === "environment") return <div className="px-environment"><article><header>Process Parameters</header><code>ImagePathName = C:\0xlab\bin\0xlab-demo.exe</code><code>CommandLine = 0xlab-demo.exe --training</code><code>CurrentDirectory = C:\0xlab\sandbox</code></article><article><header>Environment (redacted model)</header><code>LAB_MODE=training</code><code>LANG=pt-BR</code><code>TEMP=C:\0xlab\sandbox\tmp</code></article><p>PEB aponta para informações user-mode usadas pelo runtime e loader; isso não torna esses campos uma fonte de verdade de segurança isolada.</p></div>;
  return <div className="px-security"><Shield size={22} /><article><header>PRIMARY TOKEN · synthetic</header><span>User: LAB\student</span><span>Integrity: Medium</span><span>Elevation: Default</span><span>Privileges enabled: none sensitive</span></article><article><header>INVESTIGATION QUESTIONS</header><span>O signer combina com o path?</span><span>Session e integrity combinam com o parent?</span><span>Os handle rights seguem least privilege?</span></article><p>Token, security descriptor, integrity level e privileges são mecanismos diferentes. Nome do processo ou parentage não substituem autorização e provenance.</p></div>;
}

export function ProcessExplorerWorkbench() {
  const [panel, setPanel] = useState<ProcessPanel>("anatomy");
  const [threadIndex, setThreadIndex] = useState(0);
  const [switchStage, setSwitchStage] = useState(0);

  return <section className="process-explorer-workbench">
    <aside className="px-tree-panel">
      <header><Workflow size={12} /><span>PROCESS TREE</span><small>synthetic snapshot</small></header>
      <div className="px-tree">
        <button type="button"><span>2480</span><div><strong>explorer.exe</strong><small>Microsoft · interactive shell</small></div></button>
        <button type="button" data-level="1" data-active="true"><span>4820</span><div><strong>0xlab-demo.exe</strong><small>controlled training process</small></div></button>
        <button type="button" data-level="2"><span>4860</span><div><strong>lab-helper.exe</strong><small>benign child · waiting</small></div></button>
      </div>
      <dl><div><dt>PID</dt><dd>4820</dd></div><div><dt>Parent</dt><dd>2480</dd></div><div><dt>Session</dt><dd>1</dd></div><div><dt>Architecture</dt><dd>x64</dd></div><div><dt>Threads</dt><dd>2</dd></div><div><dt>Handles</dt><dd>4 shown</dd></div></dl>
      <p>Árvore ajuda a investigação, mas parentage isolado não prova causalidade. Correlacione o evento de criação, token, command line e timeline.</p>
    </aside>

    <div className="px-main-panel">
      <header className="px-header"><div><Cpu size={14} /><span>0xlab-demo.exe · PID 4820</span><small>owned, benign, deterministic</small></div><nav>{panels.map((item) => <button type="button" data-active={panel === item.id} onClick={() => setPanel(item.id)} key={item.id}>{item.label}</button>)}</nav></header>
      <ProcessPanelContent panel={panel} threadIndex={threadIndex} />
    </div>

    <aside className="px-context-panel">
      <header><Braces size={12} /><span>CONTEXT SWITCH MODEL</span><small>simplified · not build-exact</small></header>
      <div className="px-switch-stages">{switchStages.map((stage, index) => <button type="button" data-active={index === switchStage} data-done={index < switchStage} onClick={() => { setSwitchStage(index); setThreadIndex(index < 4 ? 0 : 1); }} key={stage.title}><i>{index + 1}</i><span><strong>{stage.title}</strong><small>{stage.detail}</small></span></button>)}</div>
      <div className="px-context-registers"><span>ARCHITECTURAL STATE</span>{Object.entries(threads[threadIndex] ?? threads[0]).filter(([key]) => ["rip", "rsp", "rax", "state"].includes(key)).map(([key, value]) => <p key={key}><b>{key.toUpperCase()}</b><code>{value}</code></p>)}</div>
      <footer><button type="button" onClick={() => { setSwitchStage(0); setThreadIndex(0); }}><RotateCcw size={11} /></button><button type="button" onClick={() => { const next = Math.min(switchStages.length - 1, switchStage + 1); setSwitchStage(next); setThreadIndex(next < 4 ? 0 : 1); }}>Próxima transição <ChevronRight size={11} /></button></footer>
    </aside>

    <footer className="px-connections"><span><Boxes size={11} />Executable image</span><ChevronRight size={10} /><span><MemoryStick size={11} />Address space</span><ChevronRight size={10} /><span><Layers3 size={11} />Modules / heap / stacks</span><ChevronRight size={10} /><span><FileKey size={11} />Handles / token</span><ChevronRight size={10} /><span><Network size={11} />Behavior telemetry</span><p>Bridge: Windows Internals → System Informer / Process Explorer → debugging → malware analysis.</p></footer>
  </section>;
}
