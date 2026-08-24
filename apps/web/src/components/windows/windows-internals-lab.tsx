"use client";

import {
  AppWindow,
  ArrowDown,
  ArrowRight,
  Binary,
  Cpu,
  File,
  Lock,
  MemoryStick,
  MessageSquare,
  Plus,
  RotateCcw,
  Shield,
  Trash2,
  Workflow
} from "lucide-react";
import { useEffect, useState } from "react";
import { ProvenanceBadge } from "@/components/ui/lab-system";
import { ProcessExplorerWorkbench } from "./process-explorer-workbench";

type ViewId = "memory" | "pe" | "messages" | "process";

const baseRegions = [
  { id: "kernel", start: "0xFFFF8000`00000000", end: "0xFFFFFFFF`FFFFFFFF", label: "Kernel space", kind: "kernel", size: "128 TB", protection: "supervisor only", note: "Inacessível diretamente em user mode." },
  { id: "stack", start: "0x0000007F`FDE00000", end: "0x0000007F`FDFFFFFF", label: "Thread stack", kind: "stack", size: "2 MB", protection: "PAGE_READWRITE + guard", note: "Cada thread possui sua própria stack." },
  { id: "reserved", start: "0x0000021A`41000000", end: "0x0000021A`41FFFFFF", label: "Reserved range", kind: "reserved", size: "16 MB", protection: "PAGE_NOACCESS", note: "Endereços reservados, ainda sem backing físico." },
  { id: "heap", start: "0x0000021A`2C000000", end: "0x0000021A`2C3FFFFF", label: "Process heap", kind: "heap", size: "4 MB", protection: "PAGE_READWRITE", note: "Gerenciado pelo heap allocator sobre páginas virtuais." },
  { id: "dll", start: "0x00007FFB`12000000", end: "0x00007FFB`121AFFFF", label: "kernel32.dll", kind: "dll", size: "1.7 MB", protection: "mixed by section", note: "Imagem PE mapeada pelo loader." },
  { id: "exe", start: "0x00000001`40000000", end: "0x00000001`4000FFFF", label: "0xlab-demo.exe", kind: "exe", size: "64 KB", protection: "RX / RW by section", note: "Executable image; entry point is inside .text." }
] as const;

const peNodes = [
  { id: "dos", offset: "0x0000", size: "64 B", title: "DOS Header", signature: "MZ", fields: ["e_magic = 0x5A4D", "e_lfanew = 0x000000F8"], note: "e_lfanew aponta para a assinatura PE." },
  { id: "stub", offset: "0x0040", size: "184 B", title: "DOS Stub", signature: "program", fields: ["legacy compatibility stub"], note: "Mantém compatibilidade histórica; não é o entry point da imagem moderna." },
  { id: "pe", offset: "0x00F8", size: "4 B", title: "PE Signature", signature: "PE\\0\\0", fields: ["0x00004550"], note: "Valida o início dos NT Headers." },
  { id: "coff", offset: "0x00FC", size: "20 B", title: "COFF Header", signature: "AMD64", fields: ["Machine = 0x8664", "NumberOfSections = 6", "Characteristics = executable"], note: "Descreve arquitetura, quantidade de sections e atributos do arquivo." },
  { id: "optional", offset: "0x0110", size: "240 B", title: "Optional Header", signature: "PE32+", fields: ["ImageBase = 0x140000000", "AddressOfEntryPoint = 0x1000", "SectionAlignment = 0x1000", "DataDirectory[16]"], note: "Apesar do nome, é essencial para executáveis carregáveis." },
  { id: "directories", offset: "0x0170", size: "128 B", title: "Data Directories", signature: "16 RVA/size", fields: ["IMPORT RVA 0x3100", "RESOURCE RVA 0x6000", "EXCEPTION RVA 0x5100", "BASERELOC RVA 0x7000"], note: "Cada directory aponta por RVA para uma estrutura específica; não é uma section por si só." },
  { id: "sections", offset: "0x0200", size: "240 B", title: "Section Table", signature: "6 entries", fields: [".text  RVA 0x1000  RX", ".rdata RVA 0x3000 R", ".data  RVA 0x4000 RW", ".pdata · .rsrc · .reloc"], note: "Traduz o layout em disco para regiões mapeadas na imagem; nomes são convenção, Characteristics são autoridade." },
  { id: "imports", offset: "0x0900", size: "80 B", title: "Import Directory", signature: "descriptors", fields: ["KERNEL32.dll", "GetCurrentProcessId", "CreateFileW", "OriginalFirstThunk / FirstThunk"], note: "Descriptors relacionam DLLs a name/ordinal thunks que o loader resolverá." },
  { id: "exports", offset: "0x0980", size: "64 B", title: "Export Directory", signature: "EAT", fields: ["Name = 0xlab-demo.exe", "lab_version @ ordinal 1", "AddressOfFunctions / Names / Ordinals"], note: "Exports publicam RVAs por nome ou ordinal; forwarded exports apontam para outro módulo e símbolo." },
  { id: "iat", offset: "0x0A00", size: "32 B", title: "Import Address Table", signature: "thunks", fields: ["slot[0] → KERNEL32!GetCurrentProcessId", "slot[1] → KERNEL32!CreateFileW", "8-byte entries in PE32+"], note: "O loader preenche slots IAT. O laboratório apenas visualiza ou redireciona slot do próprio binário controlado com restore." },
  { id: "pdata", offset: "0x0B00", size: "36 B", title: ".pdata / Exception", signature: "RUNTIME_FUNCTION", fields: ["BeginAddress", "EndAddress", "UnwindInfoAddress"], note: "Em x64, runtime function entries sustentam unwind e exception handling; o layout depende da arquitetura." },
  { id: "resources", offset: "0x1000", size: "512 B", title: "Resource Tree", signature: "type/name/lang", fields: ["RT_MANIFEST", "RT_VERSION", "training icon"], note: "Resources formam uma árvore e podem conter dados arbitrários; o explorer nunca os executa." },
  { id: "relocations", offset: "0x1200", size: "48 B", title: "Base Relocations", signature: "blocks", fields: ["Page RVA 0x3000", "DIR64 entries", "ASLR delta applied at load"], note: "Relocation blocks ajustam referências quando a imagem não usa o preferred ImageBase." }
] as const;

export function WindowsInternalsLab() {
  const [view, setView] = useState<ViewId>("memory");
  const [selectedRegion, setSelectedRegion] = useState("reserved");
  const [allocated, setAllocated] = useState(false);
  const [executable, setExecutable] = useState(false);
  const [selectedPe, setSelectedPe] = useState("optional");
  const [messages, setMessages] = useState(["WM_CREATE", "WM_SIZE 1280×720", "WM_PAINT"]);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search).get("view");
    if (query === "pe" || query === "messages" || query === "process" || query === "memory") setView(query);
  }, []);

  const regions = allocated ? [
    baseRegions[0]!, baseRegions[1]!,
    { id: "allocation", start: "0x0000021A`41000000", end: "0x0000021A`4100FFFF", label: "Lab allocation", kind: "allocation", size: "64 KB", protection: executable ? "PAGE_EXECUTE_READ" : "PAGE_READWRITE", note: "MEM_RESERVE | MEM_COMMIT: uma região privada do processo." },
    { ...baseRegions[2]!, start: "0x0000021A`41010000", size: "15.94 MB" },
    ...baseRegions.slice(3)
  ] : baseRegions;
  const activeRegion = regions.find((region) => region.id === selectedRegion) ?? regions[2]!;
  const activePe = peNodes.find((node) => node.id === selectedPe) ?? peNodes[0]!;

  function addMessage(message: string) {
    setMessages((current) => [...current.slice(-5), message]);
  }

  function changeView(next: ViewId) {
    setView(next);
    const url = new URL(window.location.href);
    url.searchParams.set("view", next);
    window.history.replaceState({}, "", url);
  }

  return (
    <div className="windows-lab-shell">
      <header className="windows-lab-header">
        <div><span className="eyebrow">Windows API / Internals Lab</span><h1>Do HANDLE ao objeto do kernel.</h1></div>
        <div className="win-lab-status"><ProvenanceBadge kind="model" detail="Win32 · sem execução Windows real" /><span><Shield size={11} /> processo fictício próprio</span><span><Cpu size={11} /> Windows x64</span><span><Binary size={11} /> PE32+</span></div>
      </header>
      <nav className="windows-lab-tabs" aria-label="Ferramentas Windows">
        <button type="button" data-active={view === "memory"} onClick={() => changeView("memory")}><MemoryStick size={13} />Memória virtual</button>
        <button type="button" data-active={view === "pe"} onClick={() => changeView("pe")}><Binary size={13} />Explorador PE</button>
        <button type="button" data-active={view === "messages"} onClick={() => changeView("messages")}><AppWindow size={13} />Message loop</button>
        <button type="button" data-active={view === "process"} onClick={() => changeView("process")}><Workflow size={13} />Processo / thread</button>
      </nav>

      {view === "memory" ? <section className="virtual-memory-workbench">
        <aside className="vm-address-rail"><header>VIRTUAL ADDRESS SPACE <span>user process</span></header><div className="address-ruler"><span>0xFFFFFFFF`FFFFFFFF</span><i /><span>0x00000000`00000000</span></div></aside>
        <div className="vm-region-map">
          <header><span>REGION MAP</span><small>not to physical scale · x64 educational model</small></header>
          <div>{regions.map((region) => <button type="button" data-kind={region.kind} data-active={selectedRegion === region.id} onClick={() => setSelectedRegion(region.id)} key={`${region.id}-${region.start}`}><span><code>{region.start}</code><code>{region.end}</code></span><strong>{region.label}</strong><small>{region.size}</small>{selectedRegion === region.id ? <ArrowRight size={12} /> : null}</button>)}</div>
        </div>
        <aside className="vm-inspector"><header><MemoryStick size={12} /><span>REGION INSPECTOR</span></header><div className="vm-region-title"><i data-kind={activeRegion.kind} /><div><span>{activeRegion.kind.toUpperCase()}</span><strong>{activeRegion.label}</strong></div></div><dl><div><dt>Base address</dt><dd>{activeRegion.start}</dd></div><div><dt>End address</dt><dd>{activeRegion.end}</dd></div><div><dt>Region size</dt><dd>{activeRegion.size}</dd></div><div><dt>State</dt><dd>{activeRegion.kind === "reserved" ? "MEM_RESERVE" : "MEM_COMMIT"}</dd></div><div><dt>Protection</dt><dd>{activeRegion.protection}</dd></div></dl><p>{activeRegion.note}</p><div className="vm-page-model"><span>PAGE TABLE WALK</span><div><b>VA</b><ArrowRight size={9} /><b>PML4</b><ArrowRight size={9} /><b>PDPT</b><ArrowRight size={9} /><b>PD</b><ArrowRight size={9} /><b>PT</b><ArrowRight size={9} /><b>PFN</b></div></div></aside>
        <footer className="vm-controls"><div><button className="button-primary" type="button" onClick={() => { setAllocated(true); setSelectedRegion("allocation"); }} disabled={allocated}><Plus size={12} />VirtualAlloc · reserve + commit</button><button className="button-secondary" type="button" onClick={() => setExecutable((value) => !value)} disabled={!allocated}><Lock size={12} />VirtualProtect · {executable ? "RW" : "RX"}</button><button className="button-secondary" type="button" onClick={() => { setAllocated(false); setExecutable(false); setSelectedRegion("reserved"); }} disabled={!allocated}><Trash2 size={12} />VirtualFree · release</button></div><code>{allocated ? `VirtualAlloc(nullptr, 0x10000, MEM_RESERVE | MEM_COMMIT, ${executable ? "PAGE_EXECUTE_READ" : "PAGE_READWRITE"})` : "// allocate a 64 KiB region to trace reserve, commit and protection"}</code></footer>
      </section> : null}

      {view === "pe" ? <section className="pe-workbench">
        <aside className="pe-file-map"><header><File size={12} /><span>0xlab-demo.exe</span><small>12.5 KiB</small></header><div>{peNodes.map((node) => <button type="button" data-active={node.id === selectedPe} onClick={() => setSelectedPe(node.id)} key={node.id}><code>{node.offset}</code><span><strong>{node.title}</strong><small>{node.size}</small></span></button>)}</div></aside>
        <div className="pe-structure"><header><span>PORTABLE EXECUTABLE STRUCTURE</span><small>file layout → image layout</small></header><div className="pe-flow-line">{peNodes.map((node, index) => <span data-active={node.id === selectedPe} key={node.id}><button type="button" onClick={() => setSelectedPe(node.id)}><code>{node.signature}</code><b>{node.title}</b></button>{index < peNodes.length - 1 ? <ArrowDown size={12} /> : null}</span>)}</div><div className="pe-loader-sequence"><span>WINDOWS LOADER · conceptual</span>{["Create process", "map executable", "map dependencies", "resolve imports", "apply relocations", "TLS / runtime", "entry point"].map((step, index, all) => <b key={step}>{step}{index < all.length - 1 ? <ArrowRight size={10} /> : null}</b>)}</div></div>
        <aside className="pe-inspector"><header><Binary size={12} /><span>STRUCTURE INSPECTOR</span></header><div><span>{activePe.offset} · {activePe.size}</span><h2>{activePe.title}</h2><p>{activePe.note}</p>{activePe.fields.map((field) => <code key={field}>{field}</code>)}</div><section><span>ADDRESS TRANSLATION</span><p><code>VA = loaded base + RVA</code></p><p><code>0x140001000 = 0x140000000 + 0x1000</code></p><small>File offset exige localizar a section que contém o RVA.</small></section></aside>
        <footer className="pe-sections"><span>SECTIONS</span>{[[".text", "RX", "code"], [".rdata", "R", "constants / imports"], [".data", "RW", "initialized data"], [".pdata", "R", "unwind / exception"], [".rsrc", "R", "resources"], [".reloc", "R", "base relocations"]].map(([name, mode, note]) => <p key={name}><code>{name}</code><b>{mode}</b><span>{note}</span></p>)}</footer>
      </section> : null}

      {view === "messages" ? <section className="message-loop-workbench">
        <div className="message-flow"><header><MessageSquare size={12} /><span>MESSAGE DELIVERY</span></header>{["Windows / input", "Thread message queue", "GetMessage", "TranslateMessage", "DispatchMessage", "WndProc(HWND, msg, wParam, lParam)"].map((node, index, all) => <div key={node}><span data-active={index === all.length - 1}>{node}</span>{index < all.length - 1 ? <ArrowDown size={12} /> : null}</div>)}</div>
        <div className="window-preview"><header><span>0xLAB · Win32 window</span><button type="button" onClick={() => addMessage("WM_CLOSE")} aria-label="Fechar janela">×</button></header><div onMouseMove={() => messages.at(-1) !== "WM_MOUSEMOVE" && addMessage("WM_MOUSEMOVE")}><h2>Window procedure monitor</h2><p>Cada interação se transforma em uma mensagem entregue à thread que criou a janela.</p><button type="button" onClick={() => addMessage("WM_LBUTTONDOWN")}>Native BUTTON</button><input aria-label="Input Win32" placeholder="Edit control" onKeyDown={(event) => addMessage(`WM_KEYDOWN · VK_${event.key.toUpperCase()}`)} /><span>Resize observer → WM_SIZE</span></div></div>
        <aside className="message-monitor"><header>EVENT MONITOR <button type="button" onClick={() => setMessages([])}><RotateCcw size={10} /></button></header><div>{messages.length ? messages.map((message, index) => <p key={`${message}-${index}`}><span>{String(index + 1).padStart(2, "0")}</span><code>{message}</code></p>) : <span className="empty-log">Interact with the window preview</span>}</div><section><span>WNDPROC SWITCH</span>{["WM_CREATE", "WM_PAINT", "WM_SIZE", "WM_KEYDOWN / UP", "WM_MOUSEMOVE", "WM_LBUTTONDOWN", "WM_CLOSE", "WM_DESTROY"].map((message) => <code key={message}>{message}</code>)}</section></aside>
        <footer className="message-projects"><strong>PROJECT SEQUENCE</strong>{["Simple window", "Button + input", "Menu", "Text editor", "Hex viewer", "Event monitor"].map((project, index) => <span key={project}><b>{index + 1}</b>{project}</span>)}</footer>
      </section> : null}

      {view === "process" ? <ProcessExplorerWorkbench /> : null}
    </div>
  );
}
