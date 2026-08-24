import type { LearningModule, ProjectDefinition, Track } from "@/domain/learning/entities";

export const tracks: readonly Track[] = [
  {
    id: "c-core",
    title: "C — da linguagem à máquina",
    shortTitle: "C Core",
    description: "Trilha progressiva: sintaxe e lógica, depois ponteiros e memória, depois a máquina.",
    tone: "cyan",
    progress: 42,
    moduleCount: 12
  },
  {
    id: "cpp-modern",
    title: "C++ moderno e engenharia",
    shortTitle: "Modern C++",
    description: "C++ moderno: classes, RAII, STL, templates, move, concorrência — não apenas C com classes.",
    tone: "violet",
    progress: 12,
    moduleCount: 7
  },
  {
    id: "systems",
    title: "Sistemas e arquitetura",
    shortTitle: "Systems",
    description: "Linux, Windows, processos, memória virtual, syscalls, PE, ELF e assembly.",
    tone: "amber",
    progress: 4,
    moduleCount: 11
  },
  {
    id: "network-security",
    title: "Redes e software seguro",
    shortTitle: "Net / Security",
    description: "Sockets, TCP/IP, HTTP e falhas de memória em laboratórios autorizados.",
    tone: "green",
    progress: 0,
    moduleCount: 10
  }
] as const;

export const cModules: readonly LearningModule[] = [
  {
    id: "c-syntax",
    index: "01",
    title: "Primeiro programa e estrutura",
    description: "Sintaxe, main, headers e o caminho do texto ao executável.",
    progress: 100,
    lessons: [
      { id: "c-structure", slug: "estrutura-do-programa", title: "Estrutura do programa", durationMinutes: 24, status: "completed", href: "/learn/c/c-syntax/estrutura-do-programa" },
      { id: "c-main", slug: "main", title: "main", durationMinutes: 20, status: "completed", href: "/learn/c/c-syntax/main" },
      { id: "c-headers", slug: "headers", title: "Headers", durationMinutes: 22, status: "completed", href: "/learn/c/c-syntax/headers" },
      { id: "c-preproc", slug: "pre-processador", title: "Pré-processador", durationMinutes: 26, status: "completed", href: "/learn/c/c-syntax/pre-processador" }
    ]
  },
  {
    id: "c-values",
    index: "02",
    title: "Variáveis, tipos, operadores e I/O",
    description: "Nomes, storage, operadores e a primeira conversa com o terminal.",
    progress: 100,
    lessons: [
      { id: "c-vars", slug: "variaveis-e-constantes", title: "Variáveis e constantes", durationMinutes: 28, status: "completed", href: "/learn/c/c-values/variaveis-e-constantes" },
      { id: "c-prim", slug: "tipos-primitivos", title: "Tipos primitivos", durationMinutes: 30, status: "completed", href: "/learn/c/c-values/tipos-primitivos" },
      { id: "c-ops", slug: "operadores", title: "Operadores", durationMinutes: 26, status: "completed", href: "/learn/c/c-values/operadores" },
      { id: "c-io", slug: "printf-e-scanf", title: "printf e scanf", durationMinutes: 32, status: "completed", href: "/learn/c/c-values/printf-e-scanf" }
    ]
  },
  {
    id: "c-control",
    index: "03",
    title: "Decisões e repetição",
    description: "Condicionais, switch e loops com invariantes visíveis.",
    progress: 100,
    lessons: [
      { id: "c-if", slug: "if-e-else", title: "if e else", durationMinutes: 22, status: "completed", href: "/learn/c/c-control/if-e-else" },
      { id: "c-switch", slug: "switch", title: "switch", durationMinutes: 20, status: "completed", href: "/learn/c/c-control/switch" },
      { id: "c-loops", slug: "loops", title: "Loops", durationMinutes: 28, status: "completed", href: "/learn/c/c-control/loops" },
      { id: "c-break", slug: "break-e-continue", title: "break e continue", durationMinutes: 18, status: "completed", href: "/learn/c/c-control/break-e-continue" }
    ]
  },
  {
    id: "c-functions",
    index: "04",
    title: "Funções, escopo e tempo de vida",
    description: "Contratos, frames de stack e storage class.",
    progress: 75,
    lessons: [
      { id: "c-fn", slug: "funcoes", title: "Funções", durationMinutes: 30, status: "completed", href: "/learn/c/c-functions/funcoes" },
      { id: "c-scope", slug: "escopo-e-lifetime", title: "Escopo e lifetime", durationMinutes: 28, status: "completed", href: "/learn/c/c-functions/escopo-e-lifetime" },
      { id: "c-static", slug: "static-e-extern", title: "static e extern", durationMinutes: 26, status: "available", href: "/learn/c/c-functions/static-e-extern" },
      { id: "c-rec", slug: "recursao", title: "Recursão", durationMinutes: 24, status: "available", href: "/learn/c/c-functions/recursao" }
    ]
  },
  {
    id: "c-arrays",
    index: "05",
    title: "Arrays e strings",
    description: "Sequências contíguas, terminador NUL e argc/argv.",
    progress: 50,
    lessons: [
      { id: "c-arr", slug: "arrays", title: "Arrays", durationMinutes: 30, status: "completed", href: "/learn/c/c-arrays/arrays" },
      { id: "c-str", slug: "strings", title: "Strings", durationMinutes: 32, status: "available", href: "/learn/c/c-arrays/strings" },
      { id: "c-stringh", slug: "string-h", title: "string.h", durationMinutes: 28, status: "available", href: "/learn/c/c-arrays/string-h" },
      { id: "c-argv", slug: "argc-e-argv", title: "argc e argv", durationMinutes: 22, status: "available", href: "/learn/c/c-arrays/argc-e-argv" }
    ]
  },
  {
    id: "c-pointers",
    index: "06",
    title: "Ponteiros, do zero à aritmética",
    description: "Endereço, indireção, aritmética, ponteiro para ponteiro e passagem por ponteiro.",
    progress: 38,
    lessons: [
      { id: "pointer-address", slug: "pointers", title: "Endereço e indireção", durationMinutes: 36, status: "current", href: "/learn/c/c-pointers/pointers" },
      { id: "pointer-arith", slug: "aritmetica-de-ponteiros", title: "Aritmética de ponteiros", durationMinutes: 40, status: "available", href: "/learn/c/c-pointers/aritmetica-de-ponteiros" },
      { id: "pointer-depth", slug: "ponteiro-para-ponteiro", title: "Ponteiro para ponteiro", durationMinutes: 34, status: "available", href: "/learn/c/c-pointers/ponteiro-para-ponteiro" },
      { id: "pointer-arrays", slug: "arrays-vs-ponteiros", title: "Arrays vs ponteiros", durationMinutes: 36, status: "available", href: "/learn/c/c-pointers/arrays-vs-ponteiros" },
      { id: "pointer-pass", slug: "passagem-por-ponteiro", title: "Passagem por ponteiro", durationMinutes: 32, status: "available", href: "/learn/c/c-pointers/passagem-por-ponteiro" }
    ]
  },
  {
    id: "c-structs",
    index: "07",
    title: "Structs, unions, enums e typedef",
    description: "Dados compostos, layout, padding e nomes de tipos.",
    progress: 0,
    lessons: [
      { id: "c-struct", slug: "struct", title: "struct", durationMinutes: 36, status: "locked", href: "/learn/c/c-structs/struct" },
      { id: "c-union", slug: "union", title: "union", durationMinutes: 28, status: "locked", href: "/learn/c/c-structs/union" },
      { id: "c-enum", slug: "enum", title: "enum", durationMinutes: 22, status: "locked", href: "/learn/c/c-structs/enum" },
      { id: "c-typedef", slug: "typedef", title: "typedef", durationMinutes: 20, status: "locked", href: "/learn/c/c-structs/typedef" }
    ]
  },
  {
    id: "c-memory",
    index: "08",
    title: "Stack, heap e alocação dinâmica",
    description: "malloc, ownership manual e as classes clássicas de bug de memória.",
    progress: 0,
    lessons: [
      { id: "memory-regions", slug: "stack-vs-heap", title: "Stack vs heap", durationMinutes: 40, status: "locked", href: "/learn/c/c-memory/stack-vs-heap" },
      { id: "memory-allocation", slug: "malloc-calloc-realloc-free", title: "malloc, calloc, realloc, free", durationMinutes: 48, status: "locked", href: "/learn/c/c-memory/malloc-calloc-realloc-free" },
      { id: "memory-lifetime", slug: "ownership-em-c", title: "Ownership em C", durationMinutes: 42, status: "locked", href: "/learn/c/c-memory/ownership-em-c" },
      { id: "memory-bugs", slug: "erros-de-memoria", title: "Erros de memória", durationMinutes: 46, status: "locked", href: "/learn/c/c-memory/erros-de-memoria" }
    ]
  },
  {
    id: "c-files",
    index: "09",
    title: "Arquivos, bits e qualificadores",
    description: "I/O em disco, bitwise e const/static/extern/volatile.",
    progress: 0,
    lessons: [
      { id: "c-text", slug: "arquivos-texto", title: "Arquivos texto", durationMinutes: 32, status: "locked", href: "/learn/c/c-files/arquivos-texto" },
      { id: "c-bin", slug: "arquivos-binarios", title: "Arquivos binários", durationMinutes: 36, status: "locked", href: "/learn/c/c-files/arquivos-binarios" },
      { id: "c-bit", slug: "bitwise", title: "Bitwise", durationMinutes: 28, status: "locked", href: "/learn/c/c-files/bitwise" },
      { id: "c-qual", slug: "const-static-volatile", title: "const, static, volatile", durationMinutes: 30, status: "locked", href: "/learn/c/c-files/const-static-volatile" }
    ]
  },
  {
    id: "c-toolchain",
    index: "10",
    title: "Compilação, linking e build",
    description: "Representação, compiler, linker e Makefile/CMake.",
    progress: 0,
    lessons: [
      { id: "c-repr", slug: "representacao", title: "Representação", durationMinutes: 34, status: "locked", href: "/learn/c/c-toolchain/representacao" },
      { id: "c-cc", slug: "compiler", title: "Compiler", durationMinutes: 32, status: "locked", href: "/learn/c/c-toolchain/compiler" },
      { id: "c-ld", slug: "linker", title: "Linker", durationMinutes: 36, status: "locked", href: "/learn/c/c-toolchain/linker" },
      { id: "c-make", slug: "makefile-e-cmake", title: "Makefile e CMake", durationMinutes: 40, status: "locked", href: "/learn/c/c-toolchain/makefile-e-cmake" }
    ]
  },
  {
    id: "c-os",
    index: "11",
    title: "C na fronteira do sistema",
    description: "POSIX, Win32, processos e sockets.",
    progress: 0,
    lessons: [
      { id: "c-posix", slug: "posix", title: "POSIX", durationMinutes: 40, status: "locked", href: "/learn/c/c-os/posix" },
      { id: "c-win32", slug: "win32", title: "Win32", durationMinutes: 40, status: "locked", href: "/learn/c/c-os/win32" },
      { id: "c-proc", slug: "processos-e-pipes", title: "Processos e pipes", durationMinutes: 44, status: "locked", href: "/learn/c/c-os/processos-e-pipes" },
      { id: "c-sock", slug: "sockets", title: "Sockets", durationMinutes: 46, status: "locked", href: "/learn/c/c-os/sockets" }
    ]
  },
  {
    id: "c-binary",
    index: "12",
    title: "Debugging, UB e o código gerado",
    description: "Debugger, sanitizers, undefined behavior, ABI e assembly.",
    progress: 0,
    lessons: [
      { id: "c-dbg", slug: "debugging", title: "Debugging", durationMinutes: 40, status: "locked", href: "/learn/c/c-binary/debugging" },
      { id: "c-ub", slug: "undefined-behavior", title: "Undefined behavior", durationMinutes: 42, status: "locked", href: "/learn/c/c-binary/undefined-behavior" },
      { id: "c-asan", slug: "sanitizers", title: "Sanitizers", durationMinutes: 36, status: "locked", href: "/learn/c/c-binary/sanitizers" },
      { id: "c-asm", slug: "assembly", title: "Assembly", durationMinutes: 38, status: "locked", href: "/learn/c/c-binary/assembly" },
      { id: "c-abi", slug: "abi", title: "ABI", durationMinutes: 40, status: "locked", href: "/learn/c/c-binary/abi" }
    ]
  }
] as const;

export const projects: readonly ProjectDefinition[] = [
  {
    id: "c-calculator",
    title: "Calculadora com parser de expressões",
    level: "Fundamental",
    description: "Evolua de quatro operações para tokens, precedência, parênteses, divisão por zero e mensagens de erro com posição.",
    skills: ["C17", "functions", "parsing"],
    estimatedHours: 5,
    platform: "Cross-platform"
  },
  {
    id: "c-unit-converter",
    title: "Conversor de unidades",
    level: "Fundamental",
    description: "Leia valor e unidade, converta temperatura/comprimento com tabelas e recuse unidades desconhecidas sem overflow nas escalas.",
    skills: ["C17", "scanf/fgets", "functions"],
    estimatedHours: 3,
    platform: "Cross-platform"
  },
  {
    id: "c-guessing-game",
    title: "Jogo de adivinhação no terminal",
    level: "Fundamental",
    description: "Número secreto, loop de tentativas, dicas maior/menor, limite de chances e replay sem vazar o estado da partida anterior.",
    skills: ["loops", "I/O", "control flow"],
    estimatedHours: 3,
    platform: "Cross-platform"
  },
  {
    id: "c-multi-file-lib",
    title: "Biblioteca C em múltiplos arquivos",
    level: "Fundamental",
    description: "Separe header, implementação e app; publique uma API pequena com include guards, Makefile/CMake e testes contra o .a/.lib gerado.",
    skills: ["headers", "linking", "Makefile"],
    estimatedHours: 6,
    platform: "Cross-platform"
  },
  {
    id: "c-tiny-interpreter",
    title: "Interpretador mínimo de expressões",
    level: "Avançado",
    description: "Tokenize, parse e avalie expressões + - * / com parênteses, stack de valores e mensagens de erro com posição — um capstone da trilha C.",
    skills: ["C", "parsing", "stack", "pointers"],
    estimatedHours: 16,
    platform: "Cross-platform"
  },
  {
    id: "c-arguments",
    title: "Parser de argumentos CLI",
    level: "Fundamental",
    description: "Interprete flags curtas/longas, valores, --, help e erros; preserve argc/argv e produza uma API testável.",
    skills: ["argc/argv", "strings", "state machine"],
    estimatedHours: 5,
    platform: "Cross-platform"
  },
  {
    id: "c-file-reader",
    title: "Leitor de arquivos robusto",
    level: "Fundamental",
    description: "Leia texto e binário em chunks, trate short read, EOF, erros e arquivos grandes sem presumir que cabem na memória.",
    skills: ["file I/O", "buffers", "error handling"],
    estimatedHours: 5,
    platform: "Cross-platform"
  },
  {
    id: "c-contacts",
    title: "Agenda de contatos persistente",
    level: "Fundamental",
    description: "Modele contatos, busca e atualização; grave de forma temporária+rename, valide campos e recupere arquivo corrompido.",
    skills: ["structs", "files", "validation"],
    estimatedHours: 9,
    platform: "Cross-platform"
  },
  {
    id: "c-dynamic-list",
    title: "Lista dinâmica de inteiros",
    level: "Fundamental",
    description: "Implemente reserve, push, insert, remove e destroy com overflow checks, realloc transacional e testes de falha de alocação.",
    skills: ["pointers", "realloc", "invariants"],
    estimatedHours: 8,
    platform: "Cross-platform"
  },
  {
    id: "c-dynamic-string",
    title: "String dinâmica",
    level: "Intermediário",
    description: "Mantenha length/capacity/terminador, implemente append/format e trate aliasing, crescimento e falha sem perder o buffer antigo.",
    skills: ["strings", "ownership", "realloc"],
    estimatedHours: 10,
    platform: "Cross-platform"
  },
  {
    id: "c-linked-list",
    title: "Linked list instrumentada",
    level: "Intermediário",
    description: "Construa lista simples e dupla, visualize links, trate remoção nas extremidades e compare localidade com array dinâmico.",
    skills: ["pointers", "nodes", "complexity"],
    estimatedHours: 9,
    platform: "Cross-platform"
  },
  {
    id: "c-stack-queue",
    title: "Stack e queue com testes",
    level: "Intermediário",
    description: "Implemente LIFO e ring buffer FIFO, defina comportamento cheio/vazio e valide wrap-around com testes de propriedade.",
    skills: ["data structures", "ring buffer", "tests"],
    estimatedHours: 9,
    platform: "Cross-platform"
  },
  {
    id: "c-hash-table",
    title: "Hash table de strings",
    level: "Intermediário",
    description: "Implemente hash, buckets, colisões, resize e ownership de chaves; meça load factor sem confundir benchmark com regra universal.",
    skills: ["hashing", "pointers", "amortized cost"],
    estimatedHours: 14,
    platform: "Cross-platform"
  },
  {
    id: "c-csv-parser",
    title: "Parser CSV incremental",
    level: "Intermediário",
    description: "Reconheça delimitadores, campos quoted, aspas escapadas e linhas parciais em uma state machine com limites configuráveis.",
    skills: ["parsing", "state machine", "streaming"],
    estimatedHours: 12,
    platform: "Cross-platform"
  },
  {
    id: "c-binary-parser",
    title: "Parser de formato binário próprio",
    level: "Intermediário",
    description: "Defina magic/version/length/checksum, serialize em endian explícito e rejeite offsets ou tamanhos fora do arquivo.",
    skills: ["binary", "endian", "bounds checking"],
    estimatedHours: 12,
    platform: "Cross-platform"
  },
  {
    id: "c-logger",
    title: "Logger C com rotação",
    level: "Intermediário",
    description: "Implemente níveis, timestamps, formatação limitada, escrita concorrente e rotação sem perder o erro original da aplicação.",
    skills: ["variadic functions", "files", "threads"],
    estimatedHours: 12,
    platform: "Cross-platform"
  },
  {
    id: "c-sqlite-crud",
    title: "CRUD SQLite em C",
    level: "Intermediário",
    description: "Construa schema versionado, prepared statements, bind/step/reset, transactions e índices para uma agenda persistente.",
    skills: ["SQLite C API", "transactions", "migrations"],
    estimatedHours: 16,
    platform: "Cross-platform"
  },
  {
    id: "c-http-client",
    title: "HTTP/1.1 client em C",
    level: "Avançado",
    description: "Resolva DNS, conecte TCP, envie request, parseie status/headers/body e trate Content-Length, chunked, timeout e limites.",
    skills: ["sockets", "HTTP", "incremental parsing"],
    estimatedHours: 18,
    platform: "Cross-platform"
  },
  {
    id: "c-mini-shell",
    title: "Mini shell POSIX",
    level: "Avançado",
    description: "Implemente tokenizer, fork/exec, pipes, redirection, status, sinais e built-ins sem tentar reproduzir toda a gramática de um shell real.",
    skills: ["fork/exec", "pipes", "signals"],
    estimatedHours: 24,
    platform: "Linux"
  },
  {
    id: "c-text-editor",
    title: "Editor de texto terminal",
    level: "Avançado",
    description: "Modele buffer editável, cursor, viewport, input raw e save atômico; adicione undo simples com comandos reversíveis.",
    skills: ["terminal I/O", "dynamic string", "state"],
    estimatedHours: 28,
    platform: "Linux"
  },
  {
    id: "protocol-lab",
    title: "Protocolo Length / Type / Payload / Checksum",
    level: "Intermediário",
    description: "Evolua de LOGIN|user|pass para frames binários versionados, parsing incremental, endian, checksum e rejeição determinística.",
    skills: ["framing", "serialization", "validation"],
    estimatedHours: 14,
    platform: "Cross-platform"
  },
  {
    id: "tcp-echo-pair",
    title: "TCP client/server e echo",
    level: "Fundamental",
    description: "Construa os dois lados, registre estados de connect/listen/accept e trate partial send/recv, EOF e reconexão.",
    skills: ["TCP", "sockets", "debugging"],
    estimatedHours: 10,
    platform: "Cross-platform"
  },
  {
    id: "tcp-file-transfer",
    title: "Transferência de arquivos com retomada",
    level: "Avançado",
    description: "Envie metadata e chunks com hash, limite, ACK e retomada por offset; valide nome, tamanho e escrita temporária no receptor.",
    skills: ["protocols", "files", "integrity"],
    estimatedHours: 22,
    platform: "Cross-platform"
  },
  {
    id: "cpp-contact-book",
    title: "Agenda OOP em C++",
    level: "Fundamental",
    description: "Modele Contact com encapsulamento, um repositório em vector e busca por nome; recuse estados inválidos no construtor e teste sem I/O real.",
    skills: ["C++", "classes", "vector", "RAII"],
    estimatedHours: 8,
    platform: "Cross-platform"
  },
  {
    id: "cpp-cli",
    title: "CLI modular em C++",
    level: "Fundamental",
    description: "Separe parsing, commands, domínio e I/O; use RAII, std::expected-like results e testes sem depender do terminal real.",
    skills: ["C++23", "RAII", "architecture"],
    estimatedHours: 9,
    platform: "Cross-platform"
  },
  {
    id: "cpp-filesystem-indexer",
    title: "Indexador de filesystem",
    level: "Intermediário",
    description: "Percorra diretórios, trate symlinks, permissões e erros por entrada; gere índice consultável sem loops ou paths inválidos.",
    skills: ["std::filesystem", "errors", "search"],
    estimatedHours: 12,
    platform: "Cross-platform"
  },
  {
    id: "cpp-oo-logger",
    title: "Logger orientado a objetos",
    level: "Intermediário",
    description: "Modele sinks, formatter, níveis e rotação com ownership explícito; teste concorrência e falha do destino sem exceptions no destructor.",
    skills: ["interfaces", "RAII", "concurrency"],
    estimatedHours: 13,
    platform: "Cross-platform"
  },
  {
    id: "cpp-event-system",
    title: "Event system com lifetime seguro",
    level: "Intermediário",
    description: "Implemente subscribe/unsubscribe, tokens RAII, dispatch reentrante e fila; evite callbacks dangling e ciclos de shared_ptr.",
    skills: ["callbacks", "RAII tokens", "lifetime"],
    estimatedHours: 14,
    platform: "Cross-platform"
  },
  {
    id: "cpp-resource-manager",
    title: "Resource manager assíncrono",
    level: "Avançado",
    description: "Carregue assets por IDs, cacheie ownership, deduplicate requests e coordene estados loading/ready/failed com shutdown limpo.",
    skills: ["ownership", "cache", "async I/O"],
    estimatedHours: 24,
    platform: "Cross-platform"
  },
  {
    id: "cpp-thread-pool",
    title: "Thread pool com shutdown verificável",
    level: "Avançado",
    description: "Construa workers, bounded queue, futures e cancelamento cooperativo; prove que shutdown não perde tasks nem deadlocka.",
    skills: ["threads", "condition_variable", "futures"],
    estimatedHours: 20,
    platform: "Cross-platform"
  },
  {
    id: "cpp-task-queue",
    title: "Task queue com prioridades",
    level: "Avançado",
    description: "Implemente prioridades, backpressure, fairness e métricas; compare mutex/condition variable antes de considerar atomics complexos.",
    skills: ["queues", "synchronization", "profiling"],
    estimatedHours: 18,
    platform: "Cross-platform"
  },
  {
    id: "cpp-http-client",
    title: "HTTP client com RAII",
    level: "Avançado",
    description: "Modele socket, request, response e timeout como lifetimes; faça parsing incremental e imponha limites a headers/body.",
    skills: ["RAII", "networking", "HTTP"],
    estimatedHours: 20,
    platform: "Cross-platform"
  },
  {
    id: "cpp-tcp-server",
    title: "TCP server concorrente em C++",
    level: "Avançado",
    description: "Use wrappers RAII para sockets, bounded task queue e protocolo framed; coordene disconnect, timeout e shutdown sem handles dangling.",
    skills: ["sockets", "RAII", "thread pool"],
    estimatedHours: 24,
    platform: "Cross-platform"
  },
  {
    id: "cpp-sqlite-repository",
    title: "SQLite repository em C++",
    level: "Intermediário",
    description: "Encapsule connection/statements em RAII, modele migrations e transactions e teste rollback, constraints e consultas indexadas.",
    skills: ["SQLite", "RAII", "repository"],
    estimatedHours: 18,
    platform: "Cross-platform"
  },
  {
    id: "cpp-plugin-system",
    title: "Plugin system versionado",
    level: "Avançado",
    description: "Defina ABI C estável, version negotiation, ownership de handles e unload seguro usando DLL/.so produzidos pelo próprio projeto.",
    skills: ["dynamic linking", "ABI", "plugins"],
    estimatedHours: 24,
    platform: "Cross-platform"
  },
  {
    id: "cpp-memory-pool",
    title: "Memory pool tipado",
    level: "Avançado",
    description: "Implemente slots alinhados, free list, placement construction/destruction e detecção de double free em build de diagnóstico.",
    skills: ["allocators", "alignment", "object lifetime"],
    estimatedHours: 24,
    platform: "Cross-platform"
  },
  {
    id: "cpp-ecs",
    title: "ECS simplificado",
    level: "Avançado",
    description: "Separe entity IDs, sparse sets e component storage; meça iteração contígua e trate invalidation sem prometer uma engine completa.",
    skills: ["data-oriented design", "templates", "cache"],
    estimatedHours: 30,
    platform: "Cross-platform"
  },
  {
    id: "cpp-game-loop",
    title: "Game loop observável",
    level: "Intermediário",
    description: "Separe eventos, fixed update, render e present; registre frame pacing e evite acoplar simulação diretamente ao FPS.",
    skills: ["SDL3", "timing", "profiling"],
    estimatedHours: 14,
    platform: "Cross-platform"
  },
  {
    id: "cpp-basic-renderer",
    title: "Renderer 2D básico",
    level: "Intermediário",
    description: "Integre janela, buffers, shaders, textura, transforms e batching; capture frames e mantenha ownership de recursos em ordem explícita.",
    skills: ["C++", "OpenGL", "render loop"],
    estimatedHours: 24,
    platform: "Cross-platform"
  },
  {
    id: "cpp-serialization",
    title: "Sistema de serialização versionado",
    level: "Avançado",
    description: "Defina schema/version, encode/decode bounded, migração e testes round-trip/corruption sem serializar layout bruto de objetos.",
    skills: ["serialization", "versioning", "parsing"],
    estimatedHours: 22,
    platform: "Cross-platform"
  },
  {
    id: "hex-viewer",
    title: "Hexadecimal viewer",
    level: "Fundamental",
    description: "Leia um arquivo em blocos, renderize offsets, bytes e uma coluna ASCII segura.",
    skills: ["file I/O", "arrays", "formatting"],
    estimatedHours: 3,
    platform: "Cross-platform"
  },
  {
    id: "sqlite-inventory",
    title: "Inventário com SQLite",
    level: "Intermediário",
    description: "CRUD transacional com prepared statements e uma camada de repository em C++.",
    skills: ["SQLite", "RAII", "repository"],
    estimatedHours: 8,
    platform: "Cross-platform"
  },
  {
    id: "tcp-chat",
    title: "Chat TCP concorrente",
    level: "Intermediário",
    description: "Protocolo de mensagens, múltiplos clientes e encerramento coordenado.",
    skills: ["sockets", "threads", "protocols"],
    estimatedHours: 10,
    platform: "Linux"
  },
  {
    id: "elf-inspector",
    title: "ELF inspector",
    level: "Avançado",
    description: "Faça parsing seguro de headers, seções, símbolos e imports sem executar o binário.",
    skills: ["ELF", "binary parsing", "bounds checking"],
    estimatedHours: 18,
    platform: "Linux"
  },
  {
    id: "allocator",
    title: "Allocator educacional",
    level: "Avançado",
    description: "Implemente arena allocation, free list, alinhamento e métricas de fragmentação.",
    skills: ["memory", "alignment", "data structures"],
    estimatedHours: 22,
    platform: "Cross-platform"
  },
  {
    id: "pe-parser",
    title: "PE parser",
    level: "Avançado",
    description: "Inspecione DOS header, NT headers, sections e import table de binários próprios.",
    skills: ["PE", "Win32", "reverse engineering"],
    estimatedHours: 20,
    platform: "Windows"
  },
  {
    id: "assembly-cpp-bridge",
    title: "C++ ↔ Assembly bridge",
    level: "Intermediário",
    description: "Implemente funções NASM/GAS chamadas por C++ e valide parâmetros, retorno, alinhamento e registradores preservados.",
    skills: ["Assembly", "ABI", "linking"],
    estimatedHours: 8,
    platform: "Cross-platform"
  },
  {
    id: "opcode-vm",
    title: "VM e opcode explorer",
    level: "Avançado",
    description: "Defina uma ISA pequena, codifique opcodes e execute bytecode com trace de registradores, flags e memória.",
    skills: ["opcodes", "VM", "disassembly"],
    estimatedHours: 18,
    platform: "Cross-platform"
  },
  {
    id: "cpu-emulator",
    title: "CPU emulator simplificado",
    level: "Avançado",
    description: "Modele fetch, decode e execute, incluindo ALU, instruction pointer, stack e branches condicionais.",
    skills: ["CPU", "instruction set", "testing"],
    estimatedHours: 28,
    platform: "Cross-platform"
  },
  {
    id: "educational-debugger",
    title: "Debugger educacional",
    level: "Avançado",
    description: "Controle um processo próprio, implemente breakpoints e apresente registradores, stack e mapa de memória.",
    skills: ["ptrace", "registers", "process control"],
    estimatedHours: 24,
    platform: "Linux"
  },
  {
    id: "memory-viewer",
    title: "Virtual memory viewer",
    level: "Intermediário",
    description: "Use VirtualQuery no próprio processo para exibir regions, states, protections e módulos carregados.",
    skills: ["VirtualQuery", "pages", "Win32"],
    estimatedHours: 14,
    platform: "Windows"
  },
  {
    id: "process-explorer",
    title: "Task manager educacional",
    level: "Avançado",
    description: "Liste processos, threads, módulos e métricas públicas sem interferir em processos de terceiros.",
    skills: ["process API", "threads", "handles"],
    estimatedHours: 22,
    platform: "Windows"
  },
  {
    id: "win32-workbench",
    title: "Aplicação Win32 completa",
    level: "Intermediário",
    description: "Construa message loop, menus, controles, editor de texto e monitor de eventos usando Win32 puro.",
    skills: ["WndProc", "controls", "file API"],
    estimatedHours: 16,
    platform: "Windows"
  },
  {
    id: "win32-file-explorer",
    title: "File explorer nativo",
    level: "Intermediário",
    description: "Navegue diretórios, leia metadados e conecte seleção de arquivos a um visualizador hexadecimal seguro.",
    skills: ["CreateFile", "directories", "binary viewer"],
    estimatedHours: 18,
    platform: "Windows"
  },
  {
    id: "runtime-dll",
    title: "DLL e runtime linking",
    level: "Intermediário",
    description: "Crie uma DLL própria, exporte uma API versionada e carregue-a com LoadLibrary e GetProcAddress.",
    skills: ["DLL", "exports", "LoadLibrary"],
    estimatedHours: 10,
    platform: "Windows"
  },
  {
    id: "opengl-renderer",
    title: "Renderer OpenGL",
    level: "Intermediário",
    description: "Renderize meshes texturizadas com VAO/VBO/EBO, câmera, iluminação, depth test e framebuffer.",
    skills: ["OpenGL", "GLSL", "camera"],
    estimatedHours: 24,
    platform: "Cross-platform"
  },
  {
    id: "d3d11-renderer",
    title: "Renderer Direct3D 11",
    level: "Avançado",
    description: "Conecte Win32, DXGI, device context, swapchain, buffers e HLSL em um renderer observável.",
    skills: ["Direct3D 11", "HLSL", "DXGI"],
    estimatedHours: 28,
    platform: "Windows"
  },
  {
    id: "d3d12-renderer",
    title: "Renderer Direct3D 12",
    level: "Avançado",
    description: "Implemente command lists, descriptor heaps, PSO, root signature, barriers e fences explicitamente.",
    skills: ["Direct3D 12", "barriers", "fences"],
    estimatedHours: 42,
    platform: "Windows"
  },
  {
    id: "vulkan-renderer",
    title: "Renderer Vulkan",
    level: "Avançado",
    description: "Crie device, swapchain, pipeline, descriptors e command buffers com validation layers habilitadas.",
    skills: ["Vulkan", "SPIR-V", "synchronization"],
    estimatedHours: 45,
    platform: "Cross-platform"
  },
  {
    id: "model-viewer",
    title: "Visualizador de modelos 3D",
    level: "Avançado",
    description: "Carregue um formato documentado, inspecione meshes e materials e ofereça câmera, iluminação e overlays técnicos.",
    skills: ["model loading", "materials", "GPU buffers"],
    estimatedHours: 32,
    platform: "Cross-platform"
  },
  {
    id: "minimal-engine",
    title: "Engine gráfica mínima",
    level: "Avançado",
    description: "Integre plataforma SDL3, renderer, assets, scene graph, profiling e um frame debugger próprio.",
    skills: ["SDL3", "renderer architecture", "profiling"],
    estimatedHours: 70,
    platform: "Cross-platform"
  },
  {
    id: "sres-vulnerable-cli",
    title: "Vulnerable CLI educacional",
    level: "Intermediário",
    description: "Construa um CLI próprio com bugs deliberados de bound e lifetime, reproduza cada falha com sanitizers no sandbox e publique a versão corrigida com testes de regressão.",
    skills: ["C", "buffers", "sanitizers"],
    estimatedHours: 14,
    platform: "Linux"
  },
  {
    id: "sres-fuzz-parser",
    title: "Binary file parser para fuzzing",
    level: "Avançado",
    description: "Implemente um parser de formato simples com um defeito educacional, cubra-o com harness estilo libFuzzer, minimize crashes com ASan e feche cada achado com patch.",
    skills: ["C++", "parsing", "fuzzing"],
    estimatedHours: 18,
    platform: "Linux"
  },
  {
    id: "sres-crackme",
    title: "Crackme collection da plataforma",
    level: "Intermediário",
    description: "Gere binários próprios com validação de senha educacional, localize comparação e branch no disassembly e só então confronte o source original.",
    skills: ["C", "disassembly", "strings"],
    estimatedHours: 12,
    platform: "Cross-platform"
  },
  {
    id: "sres-synthetic-sample",
    title: "Synthetic malware sample",
    level: "Avançado",
    description: "Analise uma amostra sintética que lê config fictícia, fala com C2 local via ECHO e encerra; documente PE, imports, strings, timeline e detecção sem payload nocivo.",
    skills: ["PE", "malware analysis", "telemetry"],
    estimatedHours: 16,
    platform: "Windows"
  },
  {
    id: "sres-mini-edr",
    title: "Mini EDR de laboratório",
    level: "Avançado",
    description: "Monitore apenas processos da sandbox, correlacione file/network/API e escreva regras que detectem o agente educacional sem classificar APIs honestas como maliciosas.",
    skills: ["C++", "telemetry", "detection"],
    estimatedHours: 20,
    platform: "Linux"
  },
  {
    id: "sres-vulnerable-server",
    title: "Vulnerable TCP server",
    level: "Avançado",
    description: "Sirva um protocolo length-prefixed propositalmente frágil na rede isolada: length não validado, parsing incorreto e integer issues para review, fuzz, crash e correção.",
    skills: ["C", "TCP", "parsing"],
    estimatedHours: 16,
    platform: "Linux"
  },
  {
    id: "sres-secure-server",
    title: "Secure TCP server",
    level: "Avançado",
    description: "Reconstrua o mesmo servidor com validação, limites, framing, timeouts, logging de rejeite e defaults seguros, comparando comportamento com a edição vulnerável.",
    skills: ["C++", "TCP", "hardening"],
    estimatedHours: 16,
    platform: "Linux"
  },
  {
    id: "sres-malware-analyzer",
    title: "Malware analyzer de laboratório",
    level: "Avançado",
    description: "Escreva em C++ um analisador read-only de arquivos da plataforma: hash, PE, sections, imports, strings, entropy e flags de mitigação, sem executar a amostra.",
    skills: ["C++", "PE", "binary"],
    estimatedHours: 22,
    platform: "Cross-platform"
  },
  {
    id: "gsec-memory-inspector",
    title: "GAME MEMORY INSPECTOR",
    level: "Avançado",
    description: "Ferramenta de pesquisa que inspeciona o processo do Arena Lab: ponteiros, offsets, dump e watchpoints — somente contra o binário educacional da plataforma.",
    skills: ["C++", "Pointers", "Memory", "Windows API", "Debugger"],
    estimatedHours: 18,
    platform: "Windows"
  },
  {
    id: "gsec-entity-visualizer",
    title: "3D ENTITY VISUALIZER",
    level: "Avançado",
    description: "Visualize entidades, vetores, AABB e world-to-screen do lab game em C++ com preview Three.js, classificado como RESEARCH / DEBUG TOOL.",
    skills: ["C++", "Three.js", "Vectors", "Matrices", "Game State"],
    estimatedHours: 20,
    platform: "Cross-platform"
  },
  {
    id: "gsec-mini-anticheat",
    title: "MINI ANTI-CHEAT",
    level: "Avançado",
    description: "Detector educacional para o próprio jogo: integridade, telemetria e comportamento impossível. O desafio é detectar alterações e reduzir falsos positivos, não esconder de um AC real.",
    skills: ["C++", "Windows API", "Integrity", "Telemetry", "Detection"],
    estimatedHours: 22,
    platform: "Windows"
  },
  {
    id: "gsec-security-analyzer",
    title: "GAME SECURITY ANALYZER",
    level: "Avançado",
    description: "Analise o binário do lab game: funções, structs, strings e o caminho source → assembly → memory, depois compare com o source original.",
    skills: ["C++", "Assembly", "Reverse Engineering", "Binary Analysis"],
    estimatedHours: 24,
    platform: "Cross-platform"
  },
  {
    id: "gsec-local-lab",
    title: "LOCAL GAME SECURITY LAB",
    level: "Avançado",
    description: "Monte o stack completo em loopback: jogo, client, server autoritativo, Mini Anti-Cheat e research tools, sem qualquer título online de terceiros.",
    skills: ["C++", "Game", "Client", "Server", "Anti-Cheat", "Research Tools"],
    estimatedHours: 28,
    platform: "Windows"
  }
] as const;

export const learningStats = {
  completedLessons: 11,
  totalLessons: 716,
  completedExercises: 27,
  studyMinutes: 1_126,
  streakDays: 6,
  weeklyMinutes: [38, 52, 0, 76, 64, 91, 44]
} as const;
