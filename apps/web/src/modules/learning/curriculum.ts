export type CurriculumTone = "cyan" | "violet" | "amber" | "green" | "blue" | "rose";

export interface CurriculumLab {
  readonly label: string;
  readonly href: string;
}

export type CurriculumBand = "Iniciante" | "Intermediário" | "Avançado";

export interface CurriculumModule {
  readonly id: string;
  readonly index: string;
  readonly title: string;
  readonly summary: string;
  readonly topics: readonly string[];
  readonly bridge: string;
  readonly lessons: number;
  readonly band?: CurriculumBand;
  readonly lab?: CurriculumLab;
}

export interface CurriculumTrack {
  readonly id: string;
  readonly title: string;
  readonly shortTitle: string;
  readonly kicker: string;
  readonly description: string;
  readonly tone: CurriculumTone;
  readonly href: string;
  readonly lessons: number;
  readonly labs: number;
  readonly projects: number;
  readonly level: "Fundamentos" | "Intermediário" | "Avançado";
  readonly prerequisites: readonly string[];
  readonly outcomes: readonly string[];
  readonly modules: readonly CurriculumModule[];
}

const compactTracks: readonly CurriculumTrack[] = [
  {
    id: "c",
    title: "C — da linguagem à máquina",
    shortTitle: "C",
    kicker: "Language foundation",
    description: "Trilha progressiva: sintaxe e lógica, depois ponteiros e memória, depois o que o compilador, o sistema operacional e a CPU realmente fazem com o seu programa.",
    tone: "cyan",
    href: "/learn/c",
    lessons: 50,
    labs: 16,
    projects: 12,
    level: "Fundamentos",
    prerequisites: ["Nenhum. Comece aqui se nunca programou em C."],
    outcomes: [
      "Escrever programas C do zero com tipos, funções, arrays e strings",
      "Explicar ponteiros, stack, heap e ownership com evidência",
      "Organizar projetos com headers, linking e Makefile/CMake",
      "Diagnosticar undefined behavior e erros clássicos de memória"
    ],
    modules: [
      { id: "c-syntax", index: "01", band: "Iniciante", title: "Primeiro programa e estrutura", summary: "Sintaxe, main, headers e o caminho do texto ao executável.", topics: ["estrutura do programa", "main", "headers", "pré-processador"], bridge: "source.c → preprocessor → compiler → object → linker → executable", lessons: 4, lab: { label: "Compiler Explorer", href: "/labs/compiler" } },
      { id: "c-values", index: "02", band: "Iniciante", title: "Variáveis, tipos, operadores e I/O", summary: "Nomes, storage, operadores e a primeira conversa com o terminal.", topics: ["variáveis e constantes", "tipos primitivos", "operadores", "printf e scanf"], bridge: "nome → objeto → bytes → printf/scanf → terminal", lessons: 4 },
      { id: "c-control", index: "03", band: "Iniciante", title: "Decisões e repetição", summary: "Condicionais, switch e loops com invariantes visíveis.", topics: ["if e else", "switch", "loops", "break e continue"], bridge: "condição → comparação → flags → branch", lessons: 4, lab: { label: "Low-Level Lab", href: "/labs/low-level" } },
      { id: "c-functions", index: "04", band: "Iniciante", title: "Funções, escopo e tempo de vida", summary: "Contratos, frames de stack e storage class.", topics: ["funções", "escopo e lifetime", "static e extern", "recursão"], bridge: "chamada → argumentos (ABI) → frame → retorno", lessons: 4 },
      { id: "c-arrays", index: "05", band: "Iniciante", title: "Arrays e strings", summary: "Sequências contíguas, terminador NUL e argc/argv.", topics: ["arrays", "strings", "string.h", "argc e argv"], bridge: "array → endereço do primeiro elemento → bytes + sentinela", lessons: 4, lab: { label: "Memory Visualizer", href: "/labs/memory" } },
      { id: "c-pointers", index: "06", band: "Intermediário", title: "Ponteiros, do zero à aritmética", summary: "Endereço, indireção, aritmética, ponteiro para ponteiro e passagem por ponteiro.", topics: ["pointers", "aritmética de ponteiros", "ponteiro para ponteiro", "arrays vs ponteiros", "passagem por ponteiro"], bridge: "variável → endereço → ponteiro → dereference → load/store", lessons: 5, lab: { label: "Memory Visualizer", href: "/labs/memory" } },
      { id: "c-structs", index: "07", band: "Intermediário", title: "Structs, unions, enums e typedef", summary: "Dados compostos, layout, padding e nomes de tipos.", topics: ["struct", "union", "enum", "typedef"], bridge: "campos → offsets → padding → objeto na memória", lessons: 4, lab: { label: "Memory Visualizer", href: "/labs/memory" } },
      { id: "c-memory", index: "08", band: "Intermediário", title: "Stack, heap e alocação dinâmica", summary: "malloc, ownership manual e as classes clássicas de bug de memória.", topics: ["stack vs heap", "malloc calloc realloc free", "ownership em C", "erros de memória"], bridge: "pedido → allocator → bloco → uso → free", lessons: 4, lab: { label: "Memory Visualizer", href: "/labs/memory" } },
      { id: "c-files", index: "09", band: "Intermediário", title: "Arquivos, bits e qualificadores", summary: "I/O em disco, bitwise e o significado de const, static, extern e volatile.", topics: ["arquivos texto", "arquivos binários", "bitwise", "const static volatile"], bridge: "bytes do processo → FILE* → kernel → disco", lessons: 4 },
      { id: "c-toolchain", index: "10", band: "Intermediário", title: "Compilação, linking, bibliotecas e build", summary: "Representação, compiler, linker, libs e Makefile/CMake.", topics: ["representação", "compiler", "linker", "Makefile e CMake"], bridge: "C → compiler → assembly → objeto → linker → executável", lessons: 4, lab: { label: "Compiler Explorer", href: "/labs/compiler" } },
      { id: "c-os", index: "11", band: "Avançado", title: "C na fronteira do sistema", summary: "POSIX, Win32, processos e sockets a partir das APIs nativas.", topics: ["POSIX", "Win32", "processos e pipes", "sockets"], bridge: "função C → libc/Win32 → syscall → kernel", lessons: 4 },
      { id: "c-binary", index: "12", band: "Avançado", title: "Debugging, UB e o código gerado", summary: "Debugger, sanitizers, undefined behavior, ABI e assembly.", topics: ["debugging", "undefined behavior", "sanitizers", "assembly", "ABI"], bridge: "source → assembly → machine code → CPU", lessons: 5, lab: { label: "Low-Level Lab", href: "/labs/low-level" } }
    ]
  },
  {
    id: "cpp",
    title: "C++ — abstrações com custo visível",
    shortTitle: "C++",
    kicker: "Systems engineering",
    description: "C++ moderno de verdade: tipos, classes, RAII, STL, templates, move, concorrência e aplicações nativas — não apenas C com classes.",
    tone: "violet",
    href: "/learn/cpp",
    lessons: 33,
    labs: 14,
    projects: 10,
    level: "Intermediário",
    prerequisites: ["C ou programação estruturada", "Ponteiros e memória (trilha C, módulos 06–08)"],
    outcomes: [
      "Modelar tipos com encapsulamento, herança e polimorfismo",
      "Usar RAII, smart pointers e move semantics com ownership explícito",
      "Escrever código genérico com templates, STL e lambdas",
      "Construir programas concorrentes e nativos observáveis"
    ],
    modules: [
      { id: "cpp-basics", index: "01", band: "Iniciante", title: "C++ a partir de C", summary: "O que muda na linguagem: referências, auto, enum class, constexpr e const.", topics: ["C++ vs C", "auto", "referências", "enum class", "constexpr"], bridge: "fonte C++ → tipos → código gerado → objeto", lessons: 5 },
      { id: "cpp-objects", index: "02", band: "Iniciante", title: "Classes, encapsulamento e RAII", summary: "Objetos, lifetime, move e smart pointers.", topics: ["classes", "encapsulamento", "RAII", "move", "smart pointers"], bridge: "objeto C++ → layout → constructors/destructors → resource", lessons: 5, lab: { label: "Memory Visualizer", href: "/labs/memory" } },
      { id: "cpp-oop", index: "03", band: "Intermediário", title: "Herança, polimorfismo e exceções", summary: "Hierarquias, virtual, override e tratamento de erros.", topics: ["herança", "polimorfismo", "virtual e override", "exceções"], bridge: "chamada virtual → vtable → função concreta", lessons: 4 },
      { id: "cpp-generic", index: "04", band: "Intermediário", title: "Templates, STL e lambdas", summary: "Programação genérica e a biblioteca padrão moderna.", topics: ["templates", "STL", "vector e string", "map e set", "iteradores", "lambdas"], bridge: "template → instanciação → código gerado", lessons: 6, lab: { label: "Compiler Explorer", href: "/labs/compiler" } },
      { id: "cpp-modern", index: "05", band: "Intermediário", title: "C++ moderno: move, concepts, CMake e debug", summary: "Rvalue references, concepts, build e diagnóstico.", topics: ["rvalue references", "concepts", "CMake", "debugging C++"], bridge: "abstração C++ → ABI → binário → debugger", lessons: 4 },
      { id: "cpp-runtime", index: "06", band: "Avançado", title: "Concorrência e memory model", summary: "Threads, mutex, atomics e profiling.", topics: ["threads", "mutex e condition_variable", "atomics", "memory model", "profiling"], bridge: "std::thread → OS thread → scheduler → core", lessons: 5 },
      { id: "cpp-native", index: "07", band: "Avançado", title: "Aplicações e renderers nativos", summary: "Win32, SDL3 e APIs gráficas com ownership visível.", topics: ["Win32", "SDL3", "OpenGL", "Vulkan"], bridge: "C++ → window system → graphics API → GPU", lessons: 4, lab: { label: "Graphics Playground", href: "/labs/graphics" } }
    ]
  },
  {
    id: "systems",
    title: "Sistemas operacionais e arquitetura",
    shortTitle: "Systems",
    kicker: "Machine model",
    description: "Da arquitetura da CPU ao sistema operacional: instruction cycle, caches, pipeline, processos, threads, memória virtual, syscalls, I/O e loaders.",
    tone: "amber",
    href: "/learn/systems",
    lessons: 69,
    labs: 10,
    projects: 6,
    level: "Intermediário",
    prerequisites: ["Binário e hexadecimal para os módulos 01–03", "C e ponteiros antes dos módulos de processos, memória virtual e I/O"],
    outcomes: ["Explicar como uma instrução atravessa CPU, caches e pipeline", "Explicar isolamento de processos e uma troca de contexto", "Seguir uma syscall e um page-table walk", "Relacionar ABI, linker, loader e kernel"],
    modules: [
      { id: "sys-cpu", index: "01", band: "Iniciante", title: "Arquitetura de computadores", summary: "Von Neumann, CPU, ALU, controle, clock, barramentos e o ciclo completo de uma instrução.", topics: ["CPU", "modelo de Von Neumann", "Harvard vs Von Neumann", "ALU e unidade de controle", "clock e instruction cycle", "fetch decode execute", "memória e barramentos", "interrupts", "user mode", "kernel mode"], bridge: "programa armazenado → fetch → decode → execute → estado arquitetural", lessons: 10, lab: { label: "CPU Model", href: "/labs/low-level" } },
      { id: "sys-cache", index: "02", band: "Iniciante", title: "Hierarquia de memória e localidade", summary: "Registers, L1/L2/L3, RAM e storage conectados aos padrões de acesso de C/C++.", topics: ["hierarquia de memória", "localidade temporal e espacial", "cache lines, hits e misses", "associatividade e alinhamento", "latência e throughput", "matrizes em C/C++", "false sharing"], bridge: "load/store → cache line → L1/L2/L3 → RAM → storage", lessons: 7, lab: { label: "Memory Lab", href: "/labs/memory?tool=cache" } },
      { id: "sys-pipeline", index: "03", band: "Intermediário", title: "Pipeline moderno de CPU", summary: "Um modelo educacional de paralelismo entre instruções sem fingir reproduzir uma microarquitetura comercial.", topics: ["instruction pipeline", "instruction dependencies", "stalls", "superscalar execution", "out-of-order execution", "branch prediction", "speculative execution", "reorder buffer"], bridge: "fetch/decode → issue → execute → reorder buffer → retirement", lessons: 8, lab: { label: "Pipeline Stepper", href: "/labs/low-level" } },
      { id: "sys-process", index: "04", band: "Intermediário", title: "Processos e recursos", summary: "Programa versus processo, address space, criação, relações parent/child, recursos e término.", topics: ["process", "programa vs processo", "address space e resources", "process creation", "parent e child", "process termination", "thread", "scheduler", "IPC"], bridge: "executable → process object → address space/resources → threads", lessons: 9, lab: { label: "Process Explorer", href: "/labs/windows?view=process" } },
      { id: "sys-concurrency", index: "05", band: "Intermediário", title: "Threads, sincronização e context switch", summary: "Contexto por thread, scheduler, mutexes, semáforos, atomics, races e deadlocks em uma história única.", topics: ["stack e contexto por thread", "context switch", "RIP RSP e general registers", "mutex e semaphore", "atomics e memory ordering", "race conditions", "deadlock"], bridge: "thread A state → save context → scheduler → restore thread B → shared state", lessons: 7, lab: { label: "Thread Scheduler Model", href: "/labs/windows?view=process" } },
      { id: "sys-memory", index: "06", band: "Intermediário", title: "Memória virtual e executáveis", summary: "Address spaces, pages, MMU, PTE/TLB, faults e o primeiro contato com imagens PE/ELF.", topics: ["pages", "MMU", "PE", "ELF", "virtual vs physical addresses", "address spaces", "page frames", "page tables e PTE", "TLB e page faults", "demand paging e copy-on-write", "mapped files e shared mappings"], bridge: "virtual address → TLB/page tables → physical frame or backing file", lessons: 11, lab: { label: "Paging Visualizer", href: "/labs/memory?tool=paging" } },
      { id: "sys-privilege", index: "07", band: "Intermediário", title: "Privilégios, exceções e system calls", summary: "A fronteira user/kernel, seus eventos e o caminho de C/C++ até serviços e hardware.", topics: ["privilege levels", "interrupts vs exceptions", "system-call boundary", "user to kernel transition", "kernel address space", "runtime and API wrappers", "drivers and subsystems"], bridge: "C/C++ → POSIX/Win32 → runtime → syscall boundary → kernel → driver → hardware", lessons: 7 },
      { id: "sys-linking-loading", index: "08", band: "Avançado", title: "ABI, linker e loader", summary: "Objetos, símbolos, relocations, bibliotecas e a transformação do executável em memória virtual.", topics: ["translation units and objects", "symbols and relocations", "static and dynamic linking", "ABI contract", "loader contract", "ELF and PE mappings"], bridge: "source → object → linker → executable → loader → mapped pages → entry point", lessons: 6, lab: { label: "Compiler Explorer", href: "/labs/compiler" } },
      { id: "sys-io", index: "09", band: "Avançado", title: "I/O, filesystem e drivers", summary: "Handles, descritores, cache, DMA e dispositivos vistos através da fronteira do kernel.", topics: ["I/O", "filesystem", "drivers", "DMA"], bridge: "API → kernel → driver → hardware", lessons: 4 }
    ]
  },
  {
    id: "linux",
    title: "Linux e interfaces POSIX",
    shortTitle: "Linux",
    kicker: "Kernel boundary",
    description: "Syscalls, processos, sinais, arquivos, mmap, sockets e o formato ELF.",
    tone: "green",
    href: "/learn/linux",
    lessons: 42,
    labs: 9,
    projects: 5,
    level: "Intermediário",
    prerequisites: ["C", "Sistemas"],
    outcomes: ["Usar POSIX com segurança", "Inspecionar ELF", "Observar processos e syscalls"],
    modules: [
      { id: "linux-internals", index: "01", band: "Intermediário", title: "Arquitetura interna do Linux", summary: "Kernel/user space, tasks, scheduler, VFS, VMAs, credenciais e sinais antes das APIs específicas.", topics: ["kernel and user space", "task and process model", "scheduler", "VFS", "virtual memory areas", "credentials and signals"], bridge: "process → task state → kernel subsystem → hardware/resource", lessons: 6 },
      { id: "linux-syscalls", index: "02", title: "Syscalls e libc", summary: "Wrappers, argumentos, retorno, ABI e observação com strace.", topics: ["syscall", "libc", "strace", "errno", "arguments and return ABI", "user kernel transition"], bridge: "C → libc wrapper → register ABI → syscall → kernel service", lessons: 6 },
      { id: "linux-process", index: "03", title: "Processos e execução", summary: "fork, execve, relações parent/child, sinais, descriptors e pipes.", topics: ["fork", "execve", "signals", "pipes", "parent and child", "file descriptors across exec"], bridge: "shell → fork/COW → child setup → execve → ELF loader", lessons: 6 },
      { id: "linux-memory", index: "04", band: "Intermediário", title: "VMAs, mmap e paginação", summary: "Como mappings, COW, faults e /proc conectam a memória virtual de um processo Linux ao backing.", topics: ["mmap and VMAs", "demand paging", "copy-on-write", "shared mappings", "proc maps", "page faults"], bridge: "mmap/fork → VMA → page fault → page cache/frame → /proc evidence", lessons: 6, lab: { label: "Paging Visualizer", href: "/labs/memory?tool=paging" } },
      { id: "linux-network", index: "05", title: "Sockets e epoll", summary: "I/O bloqueante e event-driven.", topics: ["socket", "epoll", "TCP", "UDP"], bridge: "socket API → network stack → NIC", lessons: 4 },
      { id: "linux-elf", index: "06", title: "ELF, linking e runtime", summary: "Headers, segments, sections, PLT/GOT, símbolos e loader dinâmico.", topics: ["ELF", "ld.so", "symbols", "relocations", "ELF header", "program headers and segments", "sections and symbols", "PLT and GOT"], bridge: "ELF headers → PT_LOAD mappings → relocations/PLT/GOT → entry point", lessons: 8 },
      { id: "linux-elf-pe", index: "07", band: "Avançado", title: "ELF versus PE sem falsas equivalências", summary: "Compare objetivos e mecanismos parecidos, preservando as diferenças de formato, linking e loader.", topics: ["ELF vs PE", "segments vs sections", "PLT/GOT vs IAT", ".so vs DLL", "ld.so vs Windows loader", "symbols vs exports"], bridge: "same source intent → different object formats → different loader contracts", lessons: 6, lab: { label: "PE Explorer", href: "/labs/windows?view=pe" } }
    ]
  },
  {
    id: "memory",
    title: "Memória, ponteiros e allocators",
    shortTitle: "Memory",
    kicker: "Data in motion",
    description: "Do bit ao endereço virtual: representação, cache, stack, heap e segurança.",
    tone: "cyan",
    href: "/learn/memory",
    lessons: 41,
    labs: 13,
    projects: 5,
    level: "Fundamentos",
    prerequisites: ["C básico"],
    outcomes: ["Visualizar layouts e a hierarquia de memória", "Traduzir um endereço virtual por page tables x86-64", "Raciocinar sobre lifetime, mappings e permissões", "Diagnosticar corrupção e falhas de proteção"],
    modules: [
      { id: "mem-layout", index: "01", title: "Representação e layout", summary: "Bits, bytes, endian, padding, alinhamento e o lugar do objeto na hierarquia.", topics: ["binary", "hex", "endian", "alignment", "physical memory", "cache line layout"], bridge: "tipo → bytes → endereço → cache line → load/store", lessons: 6 },
      { id: "mem-regions", index: "02", title: "Stack, heap e memória virtual", summary: "Do ponteiro ao address space, page table, frame e proteção.", topics: ["stack", "heap", "pages", "protection", "virtual addresses", "physical frames", "address spaces", "page tables", "PTE", "TLB", "page faults"], bridge: "C pointer → virtual address → TLB/page table → physical frame + offset", lessons: 11, lab: { label: "Memory Visualizer", href: "/labs/memory" } },
      { id: "mem-paging", index: "03", band: "Intermediário", title: "Paging x86-64 em profundidade", summary: "Um page-table walk educacional com índices, bits, permissões, páginas grandes e endereços canônicos.", topics: ["4 KiB pages", "4-level page walk", "5-level paging", "canonical addresses", "PTE permissions", "NX and read/write", "user/supervisor and present", "accessed and dirty bits", "huge pages"], bridge: "VA bits → PML4/PML5 → PDPT → PD → PT/PTE → frame + offset", lessons: 9, lab: { label: "Paging Visualizer", href: "/labs/memory?tool=paging" } },
      { id: "mem-virtual-lifecycle", index: "04", band: "Intermediário", title: "Lifecycle de páginas e mappings", summary: "Faults legítimos, COW, guard pages, shared/file mappings, residency e separação kernel/user.", topics: ["demand paging", "copy-on-write", "guard pages", "shared mappings", "memory-mapped files", "kernel/user separation", "working set and residency"], bridge: "mapping intent → PTE state → fault → backing/frame → protection and sharing", lessons: 7, lab: { label: "Paging Visualizer", href: "/labs/memory?tool=paging" } },
      { id: "mem-alloc", index: "05", title: "Allocators e localidade", summary: "Arenas, free lists, fragmentação e cache.", topics: ["malloc", "arenas", "fragmentation", "cache"], bridge: "allocation → virtual pages → working set", lessons: 4 },
      { id: "mem-safety", index: "06", title: "Falhas e mitigação", summary: "Overflow, UAF, ASLR, DEP e sanitizers.", topics: ["overflow", "UAF", "ASLR", "DEP"], bridge: "bug de lifetime → memória corrompida → mitigação", lessons: 4 }
    ]
  },
  {
    id: "networking",
    title: "Redes, TCP/IP e HTTP",
    shortTitle: "Networking",
    kicker: "Bytes across machines",
    description: "Pacotes, sockets, protocolos e segurança do processo à placa de rede.",
    tone: "green",
    href: "/learn/networking",
    lessons: 19,
    labs: 12,
    projects: 6,
    level: "Intermediário",
    prerequisites: ["C", "I/O e processos"],
    outcomes: ["Ler capturas de pacotes", "Implementar protocolos", "Relacionar socket e kernel"],
    modules: [
      { id: "net-model", index: "01", title: "Ethernet a TCP/IP", summary: "Frames, packets, routing e transporte.", topics: ["Ethernet", "IP", "TCP", "UDP"], bridge: "bytes → packet → route → remote process", lessons: 9, lab: { label: "Network Visualizer", href: "/labs/network" } },
      { id: "net-sockets", index: "02", title: "Sockets e I/O concorrente", summary: "POSIX e Winsock: lifecycle, ownership, erros, readiness e completion.", topics: ["sockets", "select", "epoll", "IOCP", "Winsock lifecycle", "SOCKET vs HANDLE", "WSA errors and shutdown"], bridge: "application → POSIX/Winsock → socket object → kernel buffers → NIC", lessons: 7 },
      { id: "net-http", index: "03", title: "HTTP, TLS e aplicações", summary: "Mensagens, estado e transporte seguro.", topics: ["HTTP", "DNS", "TLS", "WebSocket"], bridge: "HTTP message → TLS records → TCP segments", lessons: 8 },
      { id: "net-security", index: "04", title: "Protocolos robustos", summary: "Parsing seguro, limites e observabilidade.", topics: ["parsing", "timeouts", "fuzzing", "logging"], bridge: "untrusted bytes → parser → validated state", lessons: 6 }
    ]
  },
  {
    id: "reverse-engineering",
    title: "Engenharia reversa autorizada",
    shortTitle: "Reverse Engineering",
    kicker: "Observe compiled systems",
    description: "Do arquivo desconhecido ao relatório: triage, PE/ELF, disassembly, debugging, comportamento e análise defensiva de amostras sintéticas — só em binários seus ou da plataforma.",
    tone: "rose",
    href: "/learn/reverse-engineering",
    lessons: 78,
    labs: 14,
    projects: 7,
    level: "Avançado",
    prerequisites: ["C/C++", "Assembly", "Sistemas", "Windows ou Linux internals", "PE ou ELF e loader"],
    outcomes: [
      "Decodificar um binário próprio até basic blocks e CFG",
      "Reconstruir argumentos, structs e retornos a partir da ABI",
      "Explicar IAT, trampoline e function-pointer hook no laboratório",
      "Conduzir análise estática, dinâmica e de memória em amostras sintéticas",
      "Usar IDA/Ghidra/WinDbg/x64dbg com expectativas realistas",
      "Documentar observação versus hipótese com evidência reproduzível"
    ],
    modules: [
      { id: "re-workflow", index: "01", band: "Iniciante", title: "Triage de um arquivo desconhecido", summary: "Proveniência, hashes, formato, strings/imports e um ledger explícito de hipóteses antes do disassembly.", topics: ["unknown file triage", "hashes and provenance", "file format", "strings and imports", "hypothesis ledger"], bridge: "unknown file → provenance/hash → format → cheap facts → testable hypothesis", lessons: 5, lab: { label: "Malware Analysis Lab", href: "/labs/security?view=analysis" } },
      { id: "re-binary", index: "02", band: "Iniciante", title: "Binaries e disassembly", summary: "Bytes, instruções, basic blocks, symbols e control flow.", topics: ["disassembly", "CFG", "symbols", "strings", "basic blocks"], bridge: "bytes → instructions → basic blocks → behavior", lessons: 5, lab: { label: "Opcode Explorer", href: "/labs/compiler#opcodes" } },
      { id: "re-formats", index: "03", band: "Intermediário", title: "PE, ELF e loaders", summary: "Headers, mapping, imports, IAT/GOT e relocations sem equivalências falsas entre formatos.", topics: ["PE", "ELF", "imports", "relocations", "IAT / GOT", "PE vs ELF", "loader mappings"], bridge: "file layout → loader contract → mapped process image", lessons: 7, lab: { label: "PE Explorer", href: "/labs/windows?view=pe" } },
      { id: "re-c-recovery", index: "04", band: "Intermediário", title: "Do assembly de volta ao C", summary: "Calling convention, locals, structs, retorno e o que o optimizer apaga.", topics: ["calling convention", "stack locals", "reconstructing structs", "return ABI", "compiler leftovers"], bridge: "registers/stack → inferred C types → function contract", lessons: 5, lab: { label: "Compiler Explorer", href: "/labs/compiler" } },
      { id: "re-debug", index: "05", band: "Intermediário", title: "Debugging e instrumentação", summary: "Breakpoints, registradores, stack, memória e watchpoints orientados por hipótese.", topics: ["debugger", "breakpoints", "registers", "memory", "watchpoints"], bridge: "hypothesis → stop event → process state → evidence → next hypothesis", lessons: 5, lab: { label: "Assembly Visualizer", href: "/labs/assembly" } },
      { id: "re-debuggers", index: "06", band: "Intermediário", title: "WinDbg e x64dbg para user mode", summary: "Workflow gradual de registers, stack, modules, symbols, breakpoints, memory, disassembly e exceptions.", topics: ["WinDbg user-mode", "x64dbg workflow", "registers and call stack", "modules and symbols", "breakpoints and exceptions", "memory and disassembly"], bridge: "debug event → thread context → symbols/stack → memory/disassembly → validated behavior", lessons: 6, lab: { label: "Low-Level Lab", href: "/labs/low-level" } },
      { id: "re-tools", index: "07", band: "Intermediário", title: "Ferramentas profissionais como extensões do método", summary: "IDA/Ghidra para estrutura, PE-bear para formato e API Monitor/Wireshark para evidência — sem tratar ferramenta como oráculo.", topics: ["IDA workflow", "Ghidra workflow", "functions and xrefs", "call graph and CFG", "renaming and annotations", "type reconstruction", "decompiler limitations", "PE-bear workflow", "API Monitor and Wireshark"], bridge: "bytes → tool-specific view → normalized evidence → annotations → tested explanation", lessons: 9 },
      { id: "re-hooks", index: "08", band: "Avançado", title: "Hooks em C no próprio processo", summary: "Function pointer, IAT, trampoline e detour — só contra funções deste binário.", topics: ["function pointer hook", "IAT hook", "trampoline", "prologue detour", "restore and telemetry"], bridge: "original fn → controlled hook → logger → original fn → restore", lessons: 5, lab: { label: "Hook Lab", href: "/labs/game-security?view=hook" } },
      { id: "re-static-malware", index: "09", band: "Avançado", title: "Análise estática de amostras sintéticas", summary: "Hashes, strings/xrefs, entropy, sections, imports, resources, signatures, timestamps e anomalias de PE.", topics: ["hashes", "strings, encodings and xrefs", "entropy", "sections and permissions", "imports and exports", "resources and signatures", "timestamps as imperfect evidence", "packer indicators", "PE anomalies"], bridge: "sample bytes → PE facts → indicators → competing hypotheses", lessons: 9, lab: { label: "Malware Analysis Lab", href: "/labs/security?view=analysis" } },
      { id: "re-dynamic-malware", index: "10", band: "Avançado", title: "Análise dinâmica controlada", summary: "Processos, threads, modules, handles, files, registry, network e timeline em programas benignos de treinamento.", topics: ["processes and threads", "modules and handles", "file activity", "registry activity", "network behavior", "memory mappings", "behavior timeline"], bridge: "controlled execution → telemetry streams → correlated behavior → hypothesis validation", lessons: 7, lab: { label: "Behavior Simulator", href: "/labs/security?view=malware" } },
      { id: "re-memory-malware", index: "11", band: "Avançado", title: "Memória e artefatos de execução", summary: "Regions privadas executáveis, start addresses, mudanças de proteção, mappings e relações de processo como evidência contextual.", topics: ["private executable memory", "thread start addresses", "protection changes", "image vs private mappings", "process relationships", "memory findings"], bridge: "process snapshot → regions/threads → provenance and permissions → finding", lessons: 6, lab: { label: "Process Explorer", href: "/labs/windows?view=process" } },
      { id: "re-report", index: "12", band: "Avançado", title: "Hipótese, validação e relatório", summary: "Transforme triage, static, debugger, comportamento e memória em findings reproduzíveis e limitados pela evidência.", topics: ["evidence vs inference", "indicators and findings", "hypothesis validation", "reproducible timeline", "analyst report"], bridge: "observations → hypotheses → tests → findings → defensible report", lessons: 5, lab: { label: "Analyst Missions", href: "/labs/security?view=challenges" } },
      { id: "re-graphics", index: "13", band: "Avançado", title: "Arquitetura gráfica observável", summary: "Render loops, swapchains, buffers e matrices em programas próprios.", topics: ["render loop", "swapchain", "shaders", "camera"], bridge: "frame capture → draw calls → resources → pixels", lessons: 4, lab: { label: "Frame Debugger", href: "/labs/graphics?view=frame" } }
    ]
  },
  {
    id: "cybersecurity",
    title: "Cibersegurança de sistemas",
    shortTitle: "Cybersecurity",
    kicker: "Build, break, harden",
    description: "Threat modeling, APIs C inseguras, memory safety, protocolos hostis e hardening — sempre em laboratório isolado, com correção no mesmo experimento.",
    tone: "rose",
    href: "/learn/cybersecurity",
    lessons: 17,
    labs: 12,
    projects: 6,
    level: "Avançado",
    prerequisites: ["C", "Memory", "Networking", "Systems"],
    outcomes: ["Modelar ameaças com fluxos concretos", "Reproduzir falhas C com sanitizer", "Validar mitigações no binário"],
    modules: [
      { id: "sec-model", index: "01", band: "Iniciante", title: "Ameaças e superfícies", summary: "Trust boundaries, assets e abuse cases.", topics: ["threat model", "attack surface", "trust", "risk"], bridge: "architecture → trust boundary → control", lessons: 4 },
      { id: "sec-memory", index: "02", band: "Intermediário", title: "Memory safety em C/C++", summary: "APIs unbounded, overflow, UAF, inteiros e mitigações.", topics: ["unsafe C APIs", "overflow", "UAF", "integer bounds", "ASLR"], bridge: "unsafe operation → corruption → crash evidence", lessons: 5, lab: { label: "Security Lab", href: "/labs/security?view=corruption" } },
      { id: "sec-protocol", index: "03", band: "Intermediário", title: "Parsing e protocolos hostis", summary: "Fuzzing, validação e limites de recursos.", topics: ["fuzzing", "parsing", "DoS", "auth"], bridge: "untrusted input → validation → bounded processing", lessons: 4, lab: { label: "Fuzzing Lab", href: "/labs/security?view=fuzzing" } },
      { id: "sec-hardening", index: "04", band: "Avançado", title: "Hardening e observabilidade", summary: "Compiler flags, sandbox, logging e resposta.", topics: ["hardening", "sandbox", "telemetry", "response"], bridge: "source policy → binary properties → runtime controls", lessons: 4 }
    ]
  }
] as const;

const assemblyTrack: CurriculumTrack = {
  id: "assembly",
  title: "Assembly x86 e x86-64",
  shortTitle: "Assembly",
  kicker: "Instructions are the ground truth",
  description: "Siga uma função do source aos opcodes: registradores, ABI, stack, syscalls, SIMD e integração real com C/C++.",
  tone: "amber",
  href: "/learn/assembly",
  lessons: 57,
  labs: 21,
  projects: 9,
  level: "Intermediário",
  prerequisites: ["C básico", "Hexadecimal e ponteiros"],
  outcomes: ["Ler Intel e AT&T syntax", "Rastrear uma chamada pela ABI", "Relacionar instruções, bytes e estado da CPU", "Integrar NASM, MASM ou GAS com C/C++"],
  modules: [
    { id: "asm-bits", index: "01", band: "Iniciante", title: "Bits, bases e representação", summary: "Binário, hexadecimal, signed integers e ordenação dos bytes.", topics: ["binary", "hex", "two's complement", "little endian", "big endian"], bridge: "valor C → representação binária → bytes na memória", lessons: 5, lab: { label: "Opcode Explorer", href: "/labs/compiler#opcodes" } },
    { id: "asm-registers", index: "02", band: "Iniciante", title: "Modelo da CPU x86-64", summary: "RAX–R15, RIP, RSP, RBP, RFLAGS e subregistradores de 32/16/8 bits.", topics: ["RAX–R15", "RIP", "RSP", "RBP", "x86 vs x86-64", "subregisters", "RFLAGS"], bridge: "variável → register allocation → architectural register and width", lessons: 7, lab: { label: "Register Visualizer", href: "/labs/assembly" } },
    { id: "asm-flags", index: "03", band: "Iniciante", title: "Instruções, flags e controle", summary: "MOV/LEA preservados como estudo especial; depois aritmética, lógica, shifts, compare, branches e loops.", topics: ["mov / lea", "add / sub / imul / idiv", "and / or / xor", "jmp / jcc", "ZF CF OF SF PF", "cmp / test", "shifts and rotates", "loops"], bridge: "if/loop C → arithmetic/cmp/test → RFLAGS → branch/back-edge", lessons: 8, lab: { label: "Instruction Stepper", href: "/labs/assembly" } },
    { id: "asm-memory", index: "04", band: "Intermediário", title: "Memória, addressing e stack", summary: "Effective addresses, operands, push/pop, frames e alinhamento.", topics: ["addressing modes", "stack", "heap", "push / pop", "alignment"], bridge: "pointer expression → effective address → load/store → cache", lessons: 6, lab: { label: "Stack Trace", href: "/labs/assembly?scenario=stack" } },
    { id: "asm-syntax", index: "05", band: "Intermediário", title: "Sintaxes e assemblers", summary: "Intel vs AT&T e workflows com NASM, MASM e GNU as.", topics: ["Intel syntax", "AT&T syntax", "NASM", "MASM", "GAS"], bridge: "same instruction semantics → different source notation → same opcode", lessons: 5 },
    { id: "asm-abi", index: "06", band: "Intermediário", title: "Funções e calling conventions", summary: "Parâmetros, retorno, caller/callee-saved, alinhamento, prólogo e epílogo.", topics: ["Windows x64", "System V AMD64", "shadow space", "stack frame", "call / ret", "caller and callee saved", "stack alignment"], bridge: "C++ call → ABI contract → registers/stack frame → return", lessons: 7, lab: { label: "ABI Comparator", href: "/labs/compiler#abi" } },
    { id: "asm-compiler", index: "07", band: "Avançado", title: "C/C++ → Assembly → machine code", summary: "GCC, Clang e MSVC de -O0 a -O3/-Os, opcodes e instruction encoding.", topics: ["compiler", "optimization", "opcodes", "instruction bytes", "disassembly"], bridge: "source → IR → assembly → opcodes → CPU", lessons: 7, lab: { label: "Compiler Explorer", href: "/labs/compiler" } },
    { id: "asm-syscalls", index: "08", band: "Avançado", title: "Syscalls, interrupções e privilégio", summary: "Linux syscall e a cadeia Win32 → ntdll → Native API → kernel.", topics: ["syscall", "interrupts", "user mode", "kernel mode", "Native API"], bridge: "application → API wrapper → transition → kernel service", lessons: 5 },
    { id: "asm-simd", index: "09", band: "Avançado", title: "SIMD e vetorização", summary: "SSE, SSE2, AVX, AVX2 e introdução responsável ao AVX-512.", topics: ["SIMD", "SSE/SSE2", "AVX/AVX2", "AVX-512", "aligned memory"], bridge: "scalar loop → compiler vectorizer → vector registers → data lanes", lessons: 4 },
    { id: "asm-capstone", index: "10", band: "Avançado", title: "Otimização, emulação e análise", summary: "Medição, pequena VM, CPU simplificada e disassembler educacional.", topics: ["profiling", "microarchitecture", "VM", "emulator", "disassembler"], bridge: "performance hypothesis → instruction trace → measured evidence", lessons: 2 }
  ]
};

const windowsTrack: CurriculumTrack = {
  id: "windows",
  title: "Windows API e internals",
  shortTitle: "Windows",
  kicker: "From HWND to kernel object",
  description: "Da arquitetura do Windows às APIs documentadas: Executive, kernel/HAL, processos, threads, memória, PEB/TEB, DLLs, PE, loader, Native API e investigação.",
  tone: "blue",
  href: "/learn/windows",
  lessons: 115,
  labs: 24,
  projects: 11,
  level: "Intermediário",
  prerequisites: ["C/C++", "Ponteiros", "Noções de sistemas"],
  outcomes: ["Explicar Executive, Kernel, HAL e managers sem tratar internals como ABI estável", "Construir uma GUI e utilitários Win32 com handles/Unicode corretos", "Navegar um PE próprio e seguir o Windows loader", "Investigar processo, threads, PEB/TEB, mappings e tokens em modelos controlados"],
  modules: [
    { id: "win-architecture", index: "01", band: "Intermediário", title: "Arquitetura do Windows", summary: "User/kernel mode, Executive, Kernel, HAL, system processes e os managers que organizam recursos.", topics: ["user mode vs kernel mode", "Windows Executive", "Kernel and HAL", "system processes", "Object Manager", "Memory Manager", "Process Manager", "I/O Manager", "Security Reference Monitor", "versioned internals"], bridge: "application → subsystem/API → executive managers → kernel/HAL → hardware", lessons: 10, lab: { label: "Windows Internals Lab", href: "/labs/windows?view=process" } },
    { id: "win-model", index: "02", title: "Modelo Win32 e tipos fundamentais", summary: "Windows.h, handles, integers, callbacks e contratos de erro estruturados.", topics: ["HWND / HANDLE", "DWORD / BOOL", "WPARAM / LPARAM", "HINSTANCE / HMODULE", "LRESULT", "GetLastError and error contracts"], bridge: "typedef Win32 → ABI x64 → kernel/user object → documented status contract", lessons: 6 },
    { id: "win-text", index: "03", title: "Unicode, console e ambiente", summary: "UTF-16 e APIs W conectados a command line, environment e handles de console próprios.", topics: ["Unicode", "UTF-16", "MessageBoxA", "MessageBoxW", "TCHAR", "environment and command line", "console handles and modes"], bridge: "process parameters → validated encoding → Win32 W API / console boundary", lessons: 7 },
    { id: "win-gui", index: "04", title: "Win32 GUI e message loop", summary: "WinMain, classes de janela, criação, dispatch e WndProc.", topics: ["WNDCLASSEX", "CreateWindowEx", "GetMessage", "DispatchMessage", "WndProc"], bridge: "input device → message queue → WndProc → application state", lessons: 5, lab: { label: "Message Loop Lab", href: "/labs/windows?view=messages" } },
    { id: "win-paint", index: "05", title: "Mensagens, pintura e controles", summary: "WM_CREATE, PAINT, SIZE, keyboard, mouse e controles nativos.", topics: ["WM_PAINT", "WM_SIZE", "WM_KEYDOWN", "WM_MOUSEMOVE", "WM_DESTROY"], bridge: "window event → message → state update → repaint", lessons: 5 },
    { id: "win-process", index: "06", title: "Processos, handles e módulos", summary: "CreateProcess, OpenProcess, IDs, address spaces, recursos e módulos.", topics: ["CreateProcess", "OpenProcess", "GetProcessId", "handles", "modules", "current process", "address space and resources", "parent child and termination"], bridge: "EXE → process object → address space/resources → primary thread → loader", lessons: 8, lab: { label: "Process Explorer", href: "/labs/windows?view=process" } },
    { id: "win-process-anatomy", index: "07", band: "Avançado", title: "Anatomia de um processo Windows", summary: "PEB, TEB, loader state, thread-local data e a distinção entre PCB acadêmico e estruturas internas versionadas.", topics: ["academic PCB vs Windows structures", "PEB and process parameters", "TEB and thread-local state", "loader data and modules", "EPROCESS and KPROCESS concept", "ETHREAD and KTHREAD concept"], bridge: "process concept → PEB/process environment → TEB/thread state → versioned kernel objects", lessons: 6, lab: { label: "Process Explorer", href: "/labs/windows?view=process" } },
    { id: "win-threads", index: "08", title: "Threads, contexto e sincronização", summary: "Thread context, scheduler, context switch, waits, mutexes, semáforos, events e critical sections.", topics: ["CreateThread", "WaitForSingleObject", "mutex", "event / semaphore", "CriticalSection", "thread context", "RIP RSP and registers", "scheduler and context switch", "race condition and deadlock"], bridge: "thread registers/stack → scheduler → core → shared memory and synchronization", lessons: 9, lab: { label: "Context Switch Model", href: "/labs/windows?view=process" } },
    { id: "win-memory", index: "09", title: "Memória virtual e heaps", summary: "Reserve/commit, protection, queries, mappings, guard pages e allocators de processo.", topics: ["VirtualAlloc", "VirtualProtect", "VirtualQuery", "HeapAlloc", "PAGE_*", "process address space", "guard pages", "mapped files", "working set"], bridge: "VirtualAlloc/mapping → VAD/pages → PTE protection → MMU/working set", lessons: 9, lab: { label: "Virtual Memory Visualizer", href: "/labs/memory?tool=paging" } },
    { id: "win-files", index: "10", title: "Files, diretórios e I/O", summary: "CreateFile, ReadFile, WriteFile, offsets e operações de filesystem.", topics: ["CreateFile", "ReadFile", "WriteFile", "SetFilePointer", "directories"], bridge: "HANDLE → I/O manager → filesystem driver → storage", lessons: 5 },
    { id: "win-dll", index: "11", title: "DLLs e linking dinâmico", summary: "Imports, exports, LoadLibrary, GetProcAddress e search path.", topics: ["LoadLibrary", "GetProcAddress", "FreeLibrary", "import table", "DLL search path"], bridge: "import → loader → mapped DLL → resolved address", lessons: 5 },
    { id: "win-pe", index: "12", title: "Portable Executable", summary: "DOS/PE/COFF headers, Optional Header, directories, sections, IAT, resources e relocations.", topics: ["PE headers", ".text/.data/.rdata", "RVA / VA", "imports / exports", "resources / relocations", "DOS header and PE signature", "COFF and Optional Header", "Data Directories and Section Table", ".pdata and unwind data", "IAT"], bridge: "PE bytes → validated headers/directories → mapped sections → loader services", lessons: 10, lab: { label: "PE Explorer", href: "/labs/windows?view=pe" } },
    { id: "win-loader", index: "13", band: "Avançado", title: "Windows Loader", summary: "Da criação do processo ao entry point: image mapping, dependencies, imports, relocations, TLS, runtime e ASLR.", topics: ["process creation handoff", "map executable image", "map dependencies", "resolve imports and IAT", "apply relocations", "TLS initialization", "runtime initialization", "entry point", "ASLR"], bridge: "CreateProcess → map EXE/DLLs → imports/relocations → TLS/runtime → entry point", lessons: 9, lab: { label: "PE Explorer", href: "/labs/windows?view=pe" } },
    { id: "win-native", index: "14", title: "Win32, Native API e syscalls", summary: "Camadas de compatibilidade, ntdll e transição user/kernel sem números fixos ou receitas de evasão.", topics: ["Win32 API", "ntdll", "Native API", "syscall", "kernel", "system-call boundary", "NTSTATUS and Win32 errors", "direct and indirect syscalls as indicators"], bridge: "application → Win32 → ntdll/NT API → system-call boundary → executive", lessons: 8 },
    { id: "win-investigation", index: "15", band: "Avançado", title: "Investigação de processos Windows", summary: "System Informer, Process Explorer/Monitor e WinDbg como extensões do modelo interno do 0xLAB.", topics: ["System Informer workflow", "process tree", "threads and stacks", "modules and handles", "memory regions", "tokens and security", "WinDbg user-mode workflow", "Process Monitor and Process Explorer"], bridge: "process snapshot → threads/modules/handles/memory/token → correlated finding", lessons: 8, lab: { label: "Process Explorer", href: "/labs/windows?view=process" } },
    { id: "win-graphics", index: "16", title: "Windows como plataforma gráfica", summary: "HWND, swapchains, Direct3D e apresentação pelo compositor.", topics: ["HWND", "DXGI", "Direct3D", "swapchain", "DWM"], bridge: "C++ → Win32 → DirectX → driver → GPU → DWM", lessons: 5, lab: { label: "Graphics Playground", href: "/labs/graphics" } }
  ]
};

const graphicsTrack: CurriculumTrack = {
  id: "graphics",
  title: "Computer Graphics e APIs gráficas",
  shortTitle: "Graphics",
  kicker: "From vertices to photons",
  description: "Renderização do primeiro triângulo ao frame explícito: matemática, shaders, OpenGL, Direct3D, Vulkan, SDL3 e arquitetura de GPU.",
  tone: "violet",
  href: "/learn/graphics",
  lessons: 55,
  labs: 31,
  projects: 12,
  level: "Intermediário",
  prerequisites: ["C++", "Memória e ponteiros", "Álgebra básica"],
  outcomes: ["Explicar cada estágio do pipeline", "Construir renderers em APIs modernas", "Diagnosticar CPU/GPU bottlenecks", "Seguir um draw call até o framebuffer"],
  modules: [
    { id: "gfx-model", index: "01", title: "CPU, driver e GPU", summary: "Graphics API, command streams, VRAM, framebuffer e apresentação.", topics: ["CPU/GPU", "driver", "VRAM", "framebuffer", "swapchain"], bridge: "application → graphics API → driver → GPU → display", lessons: 5, lab: { label: "CPU/GPU Visualizer", href: "/labs/graphics?view=cpu-gpu" } },
    { id: "gfx-pipeline", index: "02", title: "Pipeline gráfico", summary: "Vertices, primitives, rasterization, fragments e framebuffer.", topics: ["vertex", "index", "rasterization", "fragment", "draw call"], bridge: "vertex data → shaders → rasterizer → pixels", lessons: 7, lab: { label: "Pipeline Visualizer", href: "/labs/graphics?view=pipeline" } },
    { id: "gfx-math", index: "03", title: "Matemática visual para gráficos", summary: "Vetores, matrizes, transforms, câmera, projeção, clipping e quaternions.", topics: ["vectors", "matrices", "MVP", "quaternions", "perspective"], bridge: "model coordinates → world → view → clip → screen", lessons: 9, lab: { label: "3D Transform Lab", href: "/labs/graphics?view=math" } },
    { id: "gfx-shaders", index: "04", title: "Shaders e dados programáveis", summary: "GLSL, HLSL, SPIR-V, uniforms, buffers, interpolation e sampling.", topics: ["GLSL", "HLSL", "SPIR-V", "vertex/fragment", "compute"], bridge: "shader source → compiler → GPU ISA → shader cores", lessons: 8, lab: { label: "Shader Preview", href: "/labs/graphics?view=playground" } },
    { id: "gfx-opengl", index: "05", title: "OpenGL", summary: "Context, VAO/VBO/EBO, textures, depth, blending, FBO e câmera.", topics: ["OpenGL context", "VAO/VBO/EBO", "GLSL", "textures", "framebuffer"], bridge: "state calls → driver state machine → GPU commands", lessons: 10 },
    { id: "gfx-d3d11", index: "06", title: "Direct3D 11", summary: "Device, context, swapchain, render targets, buffers e shaders.", topics: ["Device", "DeviceContext", "SwapChain", "RenderTargetView", "buffers"], bridge: "immediate context → driver → command stream", lessons: 7 },
    { id: "gfx-d3d12", index: "07", title: "Direct3D 12", summary: "Queues, command lists, descriptors, PSO, root signature, fences e barriers.", topics: ["CommandQueue/List", "DescriptorHeap", "PSO", "RootSignature", "Fence/Barrier"], bridge: "explicit recording → submission → synchronization → execution", lessons: 8 },
    { id: "gfx-vulkan", index: "08", title: "Vulkan", summary: "Instance a present: devices, queues, swapchain, render pass, pipeline e descriptors.", topics: ["Instance/Device", "Queue/Swapchain", "CommandBuffer", "Descriptor", "Semaphore/Fence"], bridge: "explicit resources → command buffers → queues → presentation", lessons: 10 },
    { id: "gfx-sdl", index: "09", title: "SDL3 como camada de plataforma", summary: "Window, events, input, audio e integração OpenGL/Vulkan.", topics: ["SDL3 window", "event loop", "input", "audio", "OpenGL/Vulkan"], bridge: "portable platform API → native window/input/audio", lessons: 5 },
    { id: "gfx-gpu", index: "10", title: "GPU programming e compute", summary: "Cores, warps/wavefronts, SIMD, caches, occupancy e compute shaders.", topics: ["warp/wavefront", "SIMD", "VRAM/cache", "compute", "parallelism"], bridge: "parallel workload → dispatch → GPU lanes → memory hierarchy", lessons: 5 },
    { id: "gfx-frame", index: "11", title: "Frames, sincronização e performance", summary: "Frame time, CPU/GPU bound, VSync, buffering, barriers e profiling.", topics: ["frame time", "CPU/GPU bound", "VSync", "double/triple buffering", "profiling"], bridge: "frame events → timings → bottleneck → evidence", lessons: 4, lab: { label: "Frame Debugger", href: "/labs/graphics?view=frame" } }
  ]
};

const securityResearchTrack: CurriculumTrack = {
  id: "security-research",
  title: "Security Research — vulnerabilidades, malware sintético e defesa",
  shortTitle: "Security Research",
  kicker: "Understand, break, observe, fix, detect",
  description: "Laboratório avançado de C/C++ para estudar como ataques, malware e defesas funcionam internamente: corrupção de memória, fuzzing, binários próprios, Windows/Linux, redes isoladas e detecção — sempre em sandbox descartável, com amostras sintéticas e ênfase em correção.",
  tone: "rose",
  href: "/learn/security-research",
  lessons: 83,
  labs: 18,
  projects: 8,
  level: "Avançado",
  prerequisites: ["C/C++", "Ponteiros e memória", "Assembly", "Windows ou Linux", "Reverse Engineering fundamentals (triage, PE/ELF, disassembly e debugging)", "Cybersecurity"],
  outcomes: [
    "Explicar como uma vulnerabilidade nasce no código, aparece na memória e chega ao assembly",
    "Diagnosticar corrupção com sanitizers, debugger e comparação patched/unpatched",
    "Analisar amostras sintéticas e construir detecção no próprio laboratório",
    "Reescrever o mesmo programa com contratos seguros, limites e telemetria"
  ],
  modules: [
    { id: "sres-fundamentals", index: "01", band: "Iniciante", title: "Hacking fundamentals em C/C++", summary: "Memória, ponteiros, buffers, processos, sockets e a superfície que erros desses componentes abrem.", topics: ["C memory model", "unsafe APIs", "processes and privileges", "sockets and files", "trust boundaries"], bridge: "C/C++ → pointers → memory → OS API → attack surface", lessons: 5, lab: { label: "Security Lab", href: "/labs/security?view=corruption" } },
    { id: "sres-corruption", index: "02", band: "Iniciante", title: "Memory Corruption Lab", summary: "Classes espaciais e temporais: overflow, UAF, integer, format string — do código à causa e à correção.", topics: ["stack overflow", "heap overflow", "use-after-free", "integer overflow", "format string"], bridge: "vulnerable code → memory → crash → debugger → root cause → secure version", lessons: 5, lab: { label: "Overflow Visualizer", href: "/labs/security?view=corruption" } },
    { id: "sres-mitigations", index: "03", band: "Intermediário", title: "Mitigações e Secure Compiler Lab", summary: "ASLR, NX/DEP, canaries, PIE, RELRO, CFG e sanitizers: o que dificultam, como aparecem no binário e o que não corrigem.", topics: ["ASLR", "NX and DEP", "stack canaries", "PIE RELRO CFG", "sanitizers"], bridge: "source flags → binary properties → runtime → remaining risk", lessons: 5, lab: { label: "Compiler Mitigations", href: "/labs/security?view=compiler" } },
    { id: "sres-fuzzing", index: "04", band: "Intermediário", title: "Fuzzing de software próprio", summary: "Mutação, cobertura, corpus, crashes, minimização e harness com ASan/UBSan contra parsers da plataforma.", topics: ["mutation fuzzing", "coverage-guided", "corpus", "crash triage", "harness design"], bridge: "input → fuzzer → program → crash → ASAN → fix", lessons: 5, lab: { label: "Fuzzing Lab", href: "/labs/security?view=fuzzing" } },
    { id: "sres-binary", index: "05", band: "Intermediário", title: "Binary security educacional", summary: "Frames, fluxo de controle, crashes e patch analysis em binários deliberadamente vulneráveis criados pelo laboratório.", topics: ["stack frames", "control flow", "crash analysis", "patch comparison", "secure rewrite"], bridge: "C buffer → stack → RSP/RBP → RIP → crash evidence", lessons: 5, lab: { label: "Low-Level Lab", href: "/labs/low-level" } },
    { id: "sres-windows", index: "06", band: "Avançado", title: "Windows security internals", summary: "APIs duais, PE, artefatos de persistência, injeção em teoria e tokens — com foco em observação e detecção.", topics: ["Win32 dual use", "PE security flags", "persistence artifacts", "process injection theory", "tokens and privileges"], bridge: "C++ → Win32 → ntdll → kernel → object / process / memory", lessons: 5, lab: { label: "PE Security Analyzer", href: "/labs/security?view=analysis" } },
    { id: "sres-malware-mechanisms", index: "07", band: "Avançado", title: "Abuso de processos e threads — artefatos", summary: "Primeiro o mecanismo legítimo; depois abuso observado, artefatos, ferramentas, modelo sintético e exercício defensivo.", topics: ["process injection artifacts", "DLL injection artifacts", "remote-thread indicators", "thread hijacking indicators", "APC-related execution", "process hollowing artifacts", "parent process relationships", "PPID spoofing indicators"], bridge: "legitimate process/thread primitive → suspicious state transition → telemetry → analyst finding", lessons: 8, lab: { label: "Analyst Missions", href: "/labs/security?view=challenges" } },
    { id: "sres-hooks", index: "08", band: "Avançado", title: "Hooking em C no laboratório", summary: "Function pointer, IAT, trampoline e detour só contra funções e processos da plataforma.", topics: ["function pointer hook", "IAT redirection", "trampoline", "detour prologue", "restore original"], bridge: "original fn → hook logger → original fn", lessons: 5, lab: { label: "Hook Lab", href: "/labs/game-security?view=hook" } },
    { id: "sres-loader-artifacts", index: "09", band: "Avançado", title: "Loader, hooks e syscalls — sinais de análise", summary: "Reconheça redirecionamentos e loaders incomuns por seus artefatos sem construir injector, mapper ou syscall de evasão.", topics: ["IAT hooking indicators", "inline hooks and trampolines", "API hooking", "reflective loading indicators", "manual mapping indicators", "direct syscall indicators", "indirect syscall indicators", "syscall stub manipulation"], bridge: "loader/call mechanism → modified provenance or bytes → cross-view evidence → detection", lessons: 8, lab: { label: "Malware Analysis Lab", href: "/labs/security?view=analysis" } },
    { id: "sres-evasion-analysis", index: "10", band: "Avançado", title: "Persistência e anti-analysis como investigação", summary: "Correlacione persistence, packing, obfuscation e anti-analysis pelos sintomas e limitações do analista, nunca como receita de evasão.", topics: ["persistence evidence correlation", "packing", "obfuscation", "anti-debugging indicators", "anti-VM indicators", "timing anomalies", "behavioral correlation"], bridge: "artifact anomaly → alternative explanations → controlled observation → defensible conclusion", lessons: 7, lab: { label: "Analyst Missions", href: "/labs/security?view=challenges" } },
    { id: "sres-linux", index: "11", band: "Avançado", title: "Linux security internals", summary: "ELF, /proc, capabilities, cron/systemd e seccomp como evidência e contenção, não como receita de persistência furtiva.", topics: ["ELF and mappings", "capabilities", "proc evidence", "cron systemd artifacts", "seccomp"], bridge: "C → libc → syscall → kernel → /proc evidence", lessons: 5 },
    { id: "sres-network", index: "12", band: "Avançado", title: "Network security com C/C++", summary: "Parsing de pacotes sintéticos, bugs de protocolo, C2 isolado educacional e redesenho seguro.", topics: ["packet parsing", "protocol bugs", "isolated lab protocol", "replay and framing", "secure redesign"], bridge: "bytes → parser → validated state → isolated peer", lessons: 5, lab: { label: "Network Security Lab", href: "/labs/security?view=fuzzing" } },
    { id: "sres-reverse", index: "13", band: "Avançado", title: "Reverse engineering aplicada", summary: "Source→binary, crackmes próprios, strings/imports, ofuscação e indicadores anti-análise com ênfase em reconhecimento.", topics: ["source to binary", "crackme method", "strings and imports", "obfuscation analysis", "anti-analysis indicators"], bridge: "source → compiler → binary → disassembly → explanation", lessons: 5, lab: { label: "Lab Challenges", href: "/labs/security?view=challenges" } },
    { id: "sres-malware", index: "14", band: "Avançado", title: "Malware research sintético", summary: "Famílias, anatomia, simuladores benignos, ransomware e infostealer apenas com dados fictícios na sandbox.", topics: ["malware families", "loader anatomy", "synthetic samples", "ransomware simulation", "infostealer simulation"], bridge: "architecture → observable behavior → indicators → detection → mitigation", lessons: 5, lab: { label: "Malware Behavior Simulator", href: "/labs/security?view=malware" } },
    { id: "sres-detection", index: "15", band: "Avançado", title: "Detection engineering e coding seguro", summary: "IOC versus comportamento, YARA, Mini EDR, telemetria e o par ofensivo↔defensivo de cada classe de bug.", topics: ["IOC vs behavior", "YARA", "Mini EDR", "telemetry", "secure coding pairs"], bridge: "lab events → detection rule → evidence → developer fix", lessons: 5, lab: { label: "Mini EDR Simulator", href: "/labs/security?view=detection" } }
  ]
};

const gameSecurityTrack: CurriculumTrack = {
  id: "game-security",
  title: "Game Security & Cheat Research",
  shortTitle: "Game Security",
  kicker: "Understand the game, then protect it",
  description: "Pesquisa de baixo nível sobre estado de jogo, memória, binários e anti-cheat: jogos educacionais da plataforma, ferramentas de debug e detecção — nunca títulos online ou anti-cheats reais como alvo.",
  tone: "amber",
  href: "/learn/game-security",
  lessons: 57,
  labs: 16,
  projects: 5,
  level: "Avançado",
  prerequisites: ["C/C++", "Ponteiros e memória", "Assembly", "Windows ou Linux", "Graphics básico", "Security Research"],
  outcomes: [
    "Mapear game state, entities e offsets no processo do laboratório",
    "Explicar world-to-screen, input e hooking como arquitetura, não como produto",
    "Construir ferramentas de pesquisa e um mini anti-cheat contra o próprio jogo",
    "Validar estado no servidor e corrigir falhas do anti-cheat fictício"
  ],
  modules: [
    { id: "gsec-fundamentals", index: "01", title: "Cheat fundamentals", summary: "Game process, game state, entities e o loop que as atualiza — no jogo educacional da plataforma.", topics: ["game state", "entity", "player state", "game loop", "lab process"], bridge: "Game → process → memory → game state → research tool", lessons: 8, lab: { label: "Arena Lab", href: "/labs/game-security?view=arena" } },
    { id: "gsec-memory", index: "02", title: "Memory research", summary: "Layout de Player, stack/heap/globals e inspeção ao vivo enquanto o lab game executa.", topics: ["Player layout", "stack heap globals", "live inspection", "watchpoints", "version offsets"], bridge: "struct Player → address → fields → changing bytes", lessons: 8, lab: { label: "Memory Inspector", href: "/labs/game-security?view=arena" } },
    { id: "gsec-pointers", index: "03", title: "Pointer chains e offsets", summary: "Cadeias GameState → Manager → Player → Position e offsets que mudam entre builds.", topics: ["pointer chains", "nested structs", "offsets", "multi-level pointers", "layout discovery"], bridge: "GameState → PlayerManager → Player → Position → X/Y/Z", lessons: 8, lab: { label: "Pointer Chain", href: "/labs/game-security?view=chains" } },
    { id: "gsec-world", index: "04", title: "World, camera e world-to-screen", summary: "Entity list, coordenadas, view/projection e a matemática 3D→2D no jogo do laboratório.", topics: ["entity list", "world coordinates", "view matrix", "projection", "world-to-screen"], bridge: "3D world → camera → projection → 2D screen", lessons: 8, lab: { label: "World-to-Screen", href: "/labs/game-security?view=world" } },
    { id: "gsec-aim", index: "05", title: "Aim math educacional", summary: "Vetores, distância, ângulos, interpolação e line of sight — compreensão, não assistência contra jogadores reais.", topics: ["vectors", "distance", "angles", "interpolation", "line of sight"], bridge: "player → enemy → camera → crosshair math", lessons: 6, lab: { label: "Aim Math", href: "/labs/game-security?view=world" } },
    { id: "gsec-input", index: "06", title: "Input system", summary: "Polling versus eventos, teclado/mouse e APIs Win32 observadas na própria janela do laboratório.", topics: ["polling", "event-driven input", "Win32 input", "mouse delta", "lab observer"], bridge: "device → OS queue → game poll/event → command", lessons: 6, lab: { label: "Input System", href: "/labs/game-security?view=input" } },
    { id: "gsec-tools", index: "07", band: "Avançado", title: "Internal, external e hooking em C", summary: "Fronteiras de processo e interceptação só entre processos do laboratório, com restore e telemetria.", topics: ["internal tools", "external tools", "process boundary", "function hook", "IAT trampoline", "calling original", "hook restore"], bridge: "original function → hook → logger → original function", lessons: 7, lab: { label: "Hook Lab", href: "/labs/game-security?view=hook" } },
    { id: "gsec-assembly", index: "08", title: "Assembly para game research", summary: "De float distance() ao assembly e aos registradores no binário compilado pela plataforma.", topics: ["source to asm", "distance function", "registers", "compiler lowering", "ABI"], bridge: "C++ → compiler → assembly → machine code → CPU", lessons: 6, lab: { label: "Low-Level Lab", href: "/labs/low-level" } },
    { id: "gsec-reverse", index: "09", title: "Game reverse engineering", summary: "Binários próprios em níveis: strings, funções, structs, game state e rendering — depois o source.", topics: ["strings", "functions", "structures", "game state RE", "rendering RE"], bridge: "binary → facts → hypothesis → original source", lessons: 8, lab: { label: "RE Challenges", href: "/labs/game-security?view=challenges" } },
    { id: "gsec-anticheat", index: "10", title: "Anti-cheat research", summary: "Integridade, telemetria, AC fictício da plataforma e o desafio de achar a fraqueza para depois corrigi-la.", topics: ["integrity", "telemetry", "behavioral detection", "fictional AC", "hardening the AC"], bridge: "game → telemetry → detection engine → explanation → patch", lessons: 8, lab: { label: "Mini Anti-Cheat", href: "/labs/game-security?view=anticheat" } },
    { id: "gsec-network", index: "11", title: "Server-side e packets", summary: "Servidor autoritativo local, sanity checks, packet viewer e replay do lab game.", topics: ["authoritative server", "sanity checks", "packets", "replay", "sequence"], bridge: "client → TCP/UDP lab → server validation → state", lessons: 8, lab: { label: "Packet / Replay", href: "/labs/game-security?view=network" } }
  ]
};

export const curriculumTracks: readonly CurriculumTrack[] = [
  compactTracks[0]!,
  compactTracks[1]!,
  assemblyTrack,
  compactTracks[2]!,
  windowsTrack,
  compactTracks[3]!,
  compactTracks[4]!,
  compactTracks[5]!,
  graphicsTrack,
  compactTracks[6]!,
  compactTracks[7]!,
  securityResearchTrack,
  gameSecurityTrack
] as const;

export interface CurriculumConceptPath {
  readonly id: string;
  readonly concept: string;
  readonly introducedIn: readonly string[];
  readonly deepenedIn: readonly string[];
  readonly usedIn: readonly string[];
  readonly lab: CurriculumLab;
}

/**
 * Cross-track spine used to keep repeated concepts progressive rather than
 * accidental duplicates. References use stable `track/module` identifiers.
 */
export const curriculumConceptPaths: readonly CurriculumConceptPath[] = [
  {
    id: "computer-architecture",
    concept: "Arquitetura e instruction cycle",
    introducedIn: ["systems/sys-cpu"],
    deepenedIn: ["systems/sys-pipeline", "assembly/asm-registers"],
    usedIn: ["assembly/asm-compiler", "memory/mem-regions", "reverse-engineering/re-binary"],
    lab: { label: "CPU Model", href: "/labs/low-level" }
  },
  {
    id: "memory-hierarchy",
    concept: "Hierarquia de memória e localidade",
    introducedIn: ["systems/sys-cache"],
    deepenedIn: ["memory/mem-layout", "memory/mem-alloc", "cpp/cpp-runtime"],
    usedIn: ["graphics/gfx-gpu", "game-security/gsec-memory"],
    lab: { label: "Memory Lab", href: "/labs/memory?tool=cache" }
  },
  {
    id: "source-to-machine",
    concept: "Source → Assembly → bytes → CPU",
    introducedIn: ["c/c-toolchain"],
    deepenedIn: ["assembly/asm-compiler", "assembly/asm-abi"],
    usedIn: ["reverse-engineering/re-c-recovery", "security-research/sres-binary"],
    lab: { label: "Low-Level Lab", href: "/labs/low-level" }
  },
  {
    id: "virtual-memory",
    concept: "Endereço virtual, paging e mappings",
    introducedIn: ["systems/sys-memory"],
    deepenedIn: ["memory/mem-regions", "memory/mem-paging", "memory/mem-virtual-lifecycle"],
    usedIn: ["windows/win-memory", "linux/linux-memory", "reverse-engineering/re-memory-malware"],
    lab: { label: "Paging Visualizer", href: "/labs/memory?tool=paging" }
  },
  {
    id: "process-thread",
    concept: "Processos, threads e context switch",
    introducedIn: ["systems/sys-process"],
    deepenedIn: ["systems/sys-concurrency", "windows/win-process-anatomy", "windows/win-threads"],
    usedIn: ["reverse-engineering/re-dynamic-malware", "security-research/sres-malware-mechanisms"],
    lab: { label: "Process Explorer", href: "/labs/windows?view=process" }
  },
  {
    id: "privilege-syscall",
    concept: "Privilégio e system-call boundary",
    introducedIn: ["systems/sys-privilege"],
    deepenedIn: ["linux/linux-syscalls", "windows/win-native", "assembly/asm-syscalls"],
    usedIn: ["security-research/sres-loader-artifacts", "security-research/sres-detection"],
    lab: { label: "Low-Level Lab", href: "/labs/low-level" }
  },
  {
    id: "executable-loader",
    concept: "ELF, PE, linker e loader",
    introducedIn: ["systems/sys-linking-loading"],
    deepenedIn: ["linux/linux-elf", "windows/win-pe", "windows/win-loader"],
    usedIn: ["reverse-engineering/re-formats", "reverse-engineering/re-static-malware"],
    lab: { label: "PE Explorer", href: "/labs/windows?view=pe" }
  },
  {
    id: "hooking",
    concept: "Imports, IAT e hooking como mecanismo e artefato",
    introducedIn: ["windows/win-dll", "windows/win-pe"],
    deepenedIn: ["windows/win-loader", "reverse-engineering/re-hooks"],
    usedIn: ["security-research/sres-loader-artifacts", "security-research/sres-detection"],
    lab: { label: "Hook Lab", href: "/labs/game-security?view=hook" }
  },
  {
    id: "malware-analysis",
    concept: "Análise defensiva de malware",
    introducedIn: ["reverse-engineering/re-workflow", "reverse-engineering/re-static-malware"],
    deepenedIn: ["security-research/sres-malware-mechanisms", "security-research/sres-loader-artifacts", "security-research/sres-evasion-analysis"],
    usedIn: ["reverse-engineering/re-dynamic-malware", "reverse-engineering/re-memory-malware", "reverse-engineering/re-report", "security-research/sres-detection"],
    lab: { label: "Malware Analysis Lab", href: "/labs/security?view=analysis" }
  }
] as const;

export const curriculumTotals = curriculumTracks.reduce(
  (totals, track) => ({
    lessons: totals.lessons + track.modules.reduce((count, module) => count + module.topics.length, 0),
    labs: totals.labs + track.labs,
    projects: totals.projects + track.projects,
    modules: totals.modules + track.modules.length
  }),
  { lessons: 0, labs: 0, projects: 0, modules: 0 }
);

export function getCurriculumTrack(id: string): CurriculumTrack | undefined {
  return curriculumTracks.find((track) => track.id === id);
}
