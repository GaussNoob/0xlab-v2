import type { LucideIcon } from "lucide-react";
import { AppWindow, ArrowRight, Binary, Boxes, Braces, Cpu, FlaskConical, Gamepad2, MemoryStick, Network, ScanLine, ShieldAlert } from "lucide-react";
import Link from "next/link";

const labs: readonly { title: string; eyebrow: string; description: string; href: string; icon: LucideIcon; tone: string; capabilities: readonly string[]; status: string }[] = [
  { title: "Low-Level Lab", eyebrow: "C / ASM / CPU", description: "IDE, explorador de compilação, simulação de CPU, debugger educacional, memória e visualização 2D/3D em uma única bancada.", href: "/labs/low-level", icon: Cpu, tone: "green", capabilities: ["Monaco multi-arquivo", "Artefatos reais do compilador", "Estado editável da CPU"], status: "PRINCIPAL" },
  { title: "Assembly Visualizer", eyebrow: "CPU / ISA", description: "Execute x86-64 instrução por instrução e observe registradores, RFLAGS, RIP, memória e stack.", href: "/labs/assembly", icon: Cpu, tone: "amber", capabilities: ["Intel + AT&T", "NASM / MASM / GAS", "Trace por etapa"], status: "INTERATIVO" },
  { title: "C/C++ ↔ Assembly", eyebrow: "COMPILADOR / ABI", description: "Compare GCC, Clang e MSVC, níveis de otimização, opcodes e convenções de chamada.", href: "/labs/compiler", icon: Braces, tone: "cyan", capabilities: ["-O0…-O3 / -Os", "Explorador de opcodes", "Comparador de ABI"], status: "INTERATIVO" },
  { title: "Windows Internals Lab", eyebrow: "WIN32 / PE / PROCESSO", description: "Navegue PE e loader, processo sintético, PEB/TEB, threads, contexto, módulos, handles, token e memória.", href: "/labs/windows", icon: AppWindow, tone: "blue", capabilities: ["Explorador de PE + loader", "Modelo de processo e contexto", "Monitor de WndProc"], status: "INTERATIVO" },
  { title: "Graphics Playground", eyebrow: "GPU / RENDERIZAÇÃO", description: "Siga vértices até pixels, edite shaders, inspecione frames e compare OpenGL, DirectX e Vulkan.", href: "/labs/graphics", icon: Boxes, tone: "violet", capabilities: ["Prévia 3D", "Depurador de frame", "Linha do tempo CPU/GPU"], status: "WEBGL" },
  { title: "Memory Visualizer", eyebrow: "PONTEIROS / CACHE / PAGINAÇÃO", description: "Conecte ponteiros a layouts, linhas de cache e um page-table walk x86-64 inteiramente educacional.", href: "/labs/memory", icon: MemoryStick, tone: "cyan", capabilities: ["Ponteiro + lifetime", "Localidade de cache", "Paginação em 4/5 níveis"], status: "INTERATIVO" },
  { title: "Network Visualizer", eyebrow: "PACOTES / PROTOCOLOS", description: "Percorra encapsulamento, sockets e o caminho entre processo, kernel, NIC e rede.", href: "/labs/network", icon: Network, tone: "green", capabilities: ["Linha do tempo TCP", "Camadas do pacote", "Fluxo HTTP"], status: "INTERATIVO" },
  { title: "Security Lab", eyebrow: "VULNERABILIDADES / MALWARE", description: "Corrupção, fuzzing e análise integrada de PE, disassembly, comportamento, memória e achados — sempre com artefatos sintéticos.", href: "/labs/security", icon: ShieldAlert, tone: "rose", capabilities: ["Visualizador de overflow", "Bancada de análise de malware", "Análise + detecção"], status: "INTERATIVO" },
  { title: "Game Security Lab", eyebrow: "PESQUISA / ANTI-CHEAT", description: "Jogo educacional, memória ao vivo, world-to-screen, Mini Anti-Cheat fictício e servidor loopback — nunca títulos online ou AC reais como alvo.", href: "/labs/game-security", icon: Gamepad2, tone: "amber", capabilities: ["Arena + offsets", "W2S / matemática de mira", "AC fictício"], status: "INTERATIVO" }
] as const;

export const metadata = { title: "Laboratórios" };

export default function LabsPage() {
  return (
    <div className="labs-index-page">
      <header className="labs-index-header">
        <div><h1>Não imagine o estado.<br />Inspecione-o.</h1><p>Laboratórios determinísticos conectam o mesmo evento entre código-fonte, compilador, CPU, memória, sistema operacional, driver e hardware.</p></div>
        <div className="labs-signal"><FlaskConical size={22} /><strong>09</strong><span>LABS ATIVOS</span><small>local · determinístico</small></div>
      </header>
      <section className="labs-grid">
        {labs.map(({ title, eyebrow, description, href, icon: Icon, tone, capabilities, status }, index) => <Link className="lab-index-card" data-tone={tone} href={href} key={title}><header><span>{String(index + 1).padStart(2, "0")}</span><Icon size={18} /><b>{status}</b></header><div><span>{eyebrow}</span><h2>{title}</h2><p>{description}</p></div><footer>{capabilities.map((capability) => <code key={capability}>{capability}</code>)}<ArrowRight size={14} /></footer></Link>)}
      </section>
      <section className="lab-method"><header><ScanLine size={14} /><span>MÉTODO DOS LABS</span></header><div>{[{ icon: Braces, title: "Código-fonte", detail: "Comece por uma intenção expressa em C, C++ ou shader." }, { icon: Binary, title: "Tradução", detail: "Observe ABI, instruções, bytes e fluxos de comandos." }, { icon: Cpu, title: "Estado", detail: "Congele registradores, memória, handles, recursos e flags." }, { icon: Boxes, title: "Hardware", detail: "Relacione o estado observável à CPU, GPU, driver ou dispositivo." }].map(({ icon: Icon, title, detail }, index) => <article key={title}><span>0{index + 1}</span><Icon size={15} /><strong>{title}</strong><p>{detail}</p></article>)}</div></section>
    </div>
  );
}
