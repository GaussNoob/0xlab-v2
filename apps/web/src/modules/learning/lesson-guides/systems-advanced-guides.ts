import { guide, type GuideMap } from "./types";

export const systemsAdvancedGuides: GuideMap = {
  "sys-cache": guide({
    thesis: "A hierarquia de memória troca capacidade por latência: registradores e caches pequenos alimentam a CPU, RAM sustenta o working set e storage conserva dados; o padrão de acesso decide quanto dessa distância o programa realmente paga.",
    context: [
      "Caches movem linhas, não variáveis isoladas. Localidade temporal reutiliza uma linha antes da evicção; localidade espacial consome bytes vizinhos já trazidos. Um hit evita a próxima camada, enquanto um miss adiciona latência e ocupa largura de banda.",
      "Este é um modelo educacional, não a topologia exata de um processador. Tamanhos, políticas, prefetchers e latências variam; compare padrões e medidas, não números universais."
    ],
    flow: ["registers", "L1 cache", "L2 cache", "L3 cache", "RAM", "SSD / storage"],
    topicNotes: {
      "hierarquia de memória": "Registers são o estado diretamente nomeado pela ISA; L1/L2/L3 guardam cache lines em escalas crescentes; RAM mantém páginas residentes e storage fornece backing persistente. Cada descida costuma ganhar capacidade e perder latência.",
      "localidade temporal e espacial": "Temporal locality é reutilizar o mesmo dado em pouco tempo; spatial locality é acessar endereços próximos. Loops e layouts contíguos permitem que cache e prefetcher amortizem uma transferência por vários usos.",
      "cache lines, hits e misses": "Uma cache line é a unidade transferida entre níveis. Hit encontra a linha no nível consultado; miss busca abaixo e pode expulsar outra. Meça miss rate e bytes úteis por linha, não apenas número de loads no source.",
      "associatividade e alinhamento": "Associatividade limita onde uma linha pode residir em um set. Alinhamento ajuda loads e evita cruzar linhas, mas arrays com strides ruins ainda podem competir pelos mesmos sets e produzir conflict misses.",
      "latência e throughput": "Latência é o tempo até uma dependência receber o dado; throughput é o volume sustentado com trabalho independente. Muitas requisições em voo podem esconder parte da latência sem tornar cada acesso individual mais rápido.",
      "matrizes em C/C++": "Arrays bidimensionais C/C++ são row-major. Percorrer matrix[row][column] com column no loop interno lê posições contíguas; inverter os loops cria stride de uma linha e desperdiça grande parte de cada cache line.",
      "false sharing": "False sharing ocorre quando threads alteram objetos logicamente independentes que ocupam a mesma cache line. O protocolo de coerência transfere a linha entre cores, gerando contenção mesmo sem uma race de linguagem."
    },
    code: { language: "cpp", filename: "matrix-locality.cpp", source: `constexpr int N = 1024;
static int matrix[N][N];

long long row_major() {
    long long sum = 0;
    for (int row = 0; row < N; ++row)
        for (int column = 0; column < N; ++column)
            sum += matrix[row][column];
    return sum;
}`, explanation: "Mantenha column no loop interno para consumir cada linha de cache de forma contígua. Compare com a ordem invertida usando o mesmo build, dados e metodologia." },
    mechanics: [{ title: "Calcular endereço", detail: "A instrução forma o endereço efetivo do elemento a partir de base, índices, escala e displacement." }, { title: "Consultar níveis", detail: "Tags e sets determinam hit ou miss; uma linha ausente é requisitada ao nível seguinte." }, { title: "Preencher e expulsar", detail: "A linha retorna, um candidato pode ser evicted e o load dependente finalmente prossegue." }, { title: "Manter coerência", detail: "Writes coordenam ownership da linha entre cores; false sharing faz essa coordenação trabalhar sem compartilhar uma variável." }],
    invariants: ["Benchmarks preservam o mesmo trabalho e impedem que o compilador elimine o resultado.", "Conclusões declaram layout, stride, tamanho e hardware medido.", "Dados compartilhados obedecem ao memory model C++ além do protocolo de cache."],
    pitfalls: [{ title: "Cache como mapa de variáveis", detail: "O hardware guarda linhas identificadas por endereço; nomes e campos do source não formam entradas independentes." }, { title: "Um tempo como lei universal", detail: "Frequência, prefetch, tamanho de cache, NUMA e ruído mudam o resultado; procure razão causal e repita." }],
    practice: { prompt: "Compare duas travessias de matriz e um contador por thread.", tasks: ["Meça row-major e column-major com warm-up.", "Registre stride e bytes úteis por linha.", "Separe contadores por cache line e compare false sharing."], evidence: "Tabela de tempos/contadores acompanhada de layout, hipótese, ambiente e explicação por linhas de cache." }
  }),

  "sys-pipeline": guide({
    thesis: "Uma CPU moderna pode ter muitas instruções em voo, mas precisa aposentar efeitos na ordem arquitetural; pipeline, execução superscalar/out-of-order, prediction e reorder buffer são maneiras de encontrar trabalho independente sem mudar o programa observável.",
    context: [
      "O modelo separa fetch, decode, issue, execute, memory e retirement. Uma implementação real funde ou subdivide estágios e possui estruturas proprietárias; o laboratório rotula tudo como simulação conceitual.",
      "Dependências verdadeiras, recursos ocupados, cache misses e branches desconhecidos criam stalls. Speculation executa antes da certeza, mas resultados só se tornam arquiteturais quando podem ser aposentados corretamente."
    ],
    flow: ["fetch", "decode", "rename / issue", "execute / memory", "reorder buffer", "retire"],
    topicNotes: {
      "instruction pipeline": "Pipeline sobrepõe fases de instruções diferentes, como uma linha de produção. Isso aumenta throughput; não significa que uma instrução isolada atravessa todos os estágios em um único ciclo.",
      "instruction dependencies": "RAW é dependência verdadeira: o consumidor espera o produtor. WAR/WAW podem ser dependências de nome removidas por register renaming; dependências de memória exigem análise ou speculation cuidadosa.",
      stalls: "Stall ocorre quando o próximo trabalho não pode avançar: dado ausente, unidade ocupada, fila cheia, cache miss ou branch não resolvido. O pipeline preserva estado enquanto aguarda ou injeta bubbles.",
      "superscalar execution": "Uma máquina superscalar pode emitir várias operações no mesmo ciclo quando existem unidades e dependências permitem. Largura declarada é um teto; código serial e misses impedem atingi-lo.",
      "out-of-order execution": "Out-of-order seleciona operações prontas antes de outras bloqueadas, usando renaming e filas. Aposentadoria em ordem mantém exceptions precisas e o mesmo estado arquitetural esperado.",
      "branch prediction": "Predictor escolhe direção e alvo para manter fetch ocupado. Um acerto economiza bolhas; um erro descarta trabalho especulativo e redireciona o front end, com custo variável.",
      "speculative execution": "Speculation executa por um caminho ainda não confirmado. O modelo ensina desempenho e separa claramente estado especulativo de estado arquitetural; não reproduz detalhes de uma CPU comercial.",
      "reorder buffer": "O reorder buffer acompanha operações em ordem de programa, resultados e exceptions. Quando a cabeça está pronta e válida, retirement torna seus efeitos arquiteturais; falhas recuperam um checkpoint anterior."
    },
    code: { language: "text", filename: "pipeline.trace", source: `cycle  fetch       issue       execute       ROB
01     load A      —           —             [load A]
02     add         load A      cache miss    [load A, add]
03     independent independent ALU done      [load A, add, independent]
04     branch      —           data returns  [load A, add, independent, branch]
05     target?     add         ALU done      retire in program order`, explanation: "A operação independente pode executar enquanto o load espera, mas o ROB publica resultados na ordem arquitetural. Tempos são ilustrativos, não ciclos reais." },
    mechanics: [{ title: "Buscar e prever", detail: "Front end escolhe bytes e caminho provável para alimentar o decoder." }, { title: "Decodificar e renomear", detail: "Instruções viram operações internas e nomes arquiteturais recebem storage físico temporário." }, { title: "Agendar e executar", detail: "Operações prontas usam unidades disponíveis; dependências e misses mantêm outras esperando." }, { title: "Aposentar ou recuperar", detail: "ROB publica na ordem ou descarta o caminho especulativo quando branch/exception invalida a previsão." }],
    invariants: ["Estado aposentado respeita a ordem e semântica da ISA.", "Exceptions são atribuídas à instrução correta no modelo.", "Toda contagem de ciclos do lab é explicitamente ilustrativa."],
    pitfalls: [{ title: "Out-of-order muda o resultado", detail: "O objetivo é executar internamente fora de ordem preservando o estado arquitetural definido; races de software são outra questão." }, { title: "Prediction como execução garantida", detail: "Trabalho especulativo pode ser descartado; nunca o trate como efeito arquitetural confirmado." }],
    practice: { prompt: "Agende um trace curto com dependências e um branch.", tasks: ["Marque RAW e operações independentes.", "Simule um cache miss e um mispredict.", "Mostre issue, completion e retirement separadamente."], evidence: "Timeline com filas/ROB e justificativa de cada stall, execução antecipada e flush." }
  }),

  "sys-concurrency": guide({
    thesis: "Uma thread é contexto executável — registradores, instruction pointer, stack e estado de scheduler — dentro de recursos compartilhados do processo; sincronização cria ordem observável entre esses contextos.",
    context: [
      "Cada thread possui stack e register context próprios, mas heap, modules e handles do processo são compartilhados. Race condition depende de acessos concorrentes sem happens-before, não apenas de duas threads existirem.",
      "Context switch é um modelo conceitual: salvar estado suficiente de A, escolher B e restaurar B. Sistemas e versões reais preservam estruturas adicionais, usam lazy state e executam políticas mais complexas."
    ],
    flow: ["thread A running", "save RIP/RSP/registers", "scheduler", "restore thread B context", "thread B running"],
    topicNotes: {
      "stack e contexto por thread": "Cada thread possui uma stack com frames e um contexto de registradores. Heap, globals e mappings pertencem ao processo; portanto pointers compartilhados exigem lifetime e sincronização além da validade do endereço.",
      "context switch": "Preemption, wait ou yield podem levar o kernel a salvar RIP, RSP e registradores necessários, mudar estado/filas e restaurar outra thread. O diagrama é conceitual e não uma lista exata de uma versão de Windows/Linux.",
      "RIP RSP e general registers": "RIP indica onde retomar, RSP ancora a stack e os general registers carregam valores vivos. ABI e arquitetura definem o estado visível; scheduler preserva o contexto necessário para retomada correta.",
      "mutex e semaphore": "Mutex serializa uma região com ownership; semaphore representa uma contagem de recursos. Escolher um pelo nome sem modelar a propriedade protegida produz waits corretos sobre um design incorreto.",
      "atomics e memory ordering": "Atomics evitam data race no objeto e permitem ordens como acquire/release. Relaxed preserva atomicidade, não estabelece por si só a publicação de um estado composto; use a ordem mais simples que possa provar.",
      "race conditions": "Uma data race C/C++ envolve acessos conflitantes não atômicos sem happens-before e é undefined behavior. Race condition mais ampla também inclui sequências logicamente erradas apesar de operações individuais seguras.",
      deadlock: "Deadlock exige espera cíclica sem progresso. Ordem global de locks, escopo curto, try/timeout consciente e desenho sem callbacks sob lock reduzem ciclos; timeout detecta, mas não corrige a causa."
    },
    code: { language: "text", filename: "context-switch.txt", source: `THREAD A                         THREAD B
RIP=A+0x24                      RIP=B+0x90
RSP=stack_A                     RSP=stack_B
registers_A                     registers_B
      \                         /
       save A → scheduler → restore B

Educational model: actual kernel details are version-specific.`, explanation: "O scheduler alterna qual contexto ocupa a CPU; ele não mistura as stacks. Estado do processo continua compartilhado por A e B." },
    mechanics: [{ title: "Bloquear ou preemptar", detail: "Evento muda A de running para waiting/ready e solicita uma decisão de scheduling." }, { title: "Salvar contexto", detail: "RIP, RSP e estado necessário são associados à thread A." }, { title: "Escolher", detail: "Política considera ready queues, prioridade, afinidade e fairness." }, { title: "Restaurar", detail: "Contexto de B volta aos registradores e execução continua do RIP salvo." }],
    invariants: ["Cada stack só é usada por sua thread enquanto o contexto está ativo.", "Shared state possui uma ordem explícita de sincronização.", "Locks são adquiridos em ordem que exclui ciclos."],
    pitfalls: [{ title: "Context switch igual syscall", detail: "Uma syscall pode retornar na mesma thread; um switch também pode ocorrer por timer, fault ou wait. São eventos relacionados, não equivalentes." }, { title: "volatile como sincronização", detail: "Em C/C++, volatile não fornece atomicidade nem happens-before entre threads." }],
    practice: { prompt: "Analise dois workers que incrementam e publicam resultados.", tasks: ["Desenhe stacks e dados compartilhados.", "Marque pontos de preemption e o contexto salvo.", "Corrija a race e demonstre uma ordem sem deadlock."], evidence: "Timeline A/B com RIP/RSP conceituais, propriedade protegida e relação happens-before." }
  }),

  "sys-privilege": guide({
    thesis: "Privilégio separa código de aplicação de operações que controlam memória, dispositivos e isolamento; APIs e runtimes transformam contratos de alto nível em entradas verificáveis pela fronteira de system call.",
    context: [
      "Interrupts externos, exceptions síncronas e system calls intencionais podem transferir controle ao kernel por caminhos configurados. Uma transição de privilégio não implica necessariamente trocar de processo ou thread.",
      "C/C++ normalmente chama POSIX/Win32 ou biblioteca, que pode resolver em user mode, realizar uma ou várias syscalls e traduzir status. O diagrama é uma cadeia possível, não relação 1:1 entre APIs e serviços."
    ],
    flow: ["C/C++", "POSIX / Win32 API", "runtime / library", "system-call boundary", "kernel subsystem", "driver", "hardware"],
    topicNotes: {
      "privilege levels": "x86 oferece rings, mas sistemas comuns concentram aplicações em user mode e kernel em nível privilegiado. Page permissions e controles de entrada importam mais que decorar números sem contexto.",
      "interrupts vs exceptions": "Interrupt é tipicamente assíncrono a instruções e vem de timer/device; exception decorre da instrução corrente; trap/syscall é entrada deliberada. Todos precisam preservar retorno e identificar a causa.",
      "system-call boundary": "A fronteira recebe identificador e argumentos por uma ABI, muda para um entry point autorizado e valida pointers, handles e tamanhos antes de tocar recursos privilegiados.",
      "user to kernel transition": "A CPU troca controle e contexto de stack conforme configuração arquitetural. O processo pode continuar o mesmo; scheduling é uma decisão separada tomada se o serviço bloqueia ou há preemption.",
      "kernel address space": "O kernel mantém mappings privilegiados e dados não acessíveis diretamente em user mode. O desenho exato varia e pode usar mitigations; a aula preserva apenas a separação conceitual.",
      "runtime and API wrappers": "libc, CRT, Win32 e outras bibliotecas validam, adaptam estruturas, mantêm buffers ou traduzem erros. Nem toda função wrapper cruza a fronteira e uma operação pode cruzá-la várias vezes.",
      "drivers and subsystems": "Managers/subsystems aplicam política e drivers traduzem I/O para devices. Uma syscall raramente fala com hardware diretamente; caches e filas podem completar sem operação física imediata."
    },
    code: { language: "text", filename: "privilege-flow.txt", source: `C/C++ request
  ↓ documented API / runtime
  ↓ (zero, one, or several transitions)
system-call boundary: capture + validate
  ↓ kernel manager / subsystem
  ↓ driver / device when needed
result → status translation → application`, explanation: "A cadeia evita prometer relação 1:1. O ponto de investigação é qual contrato e qual validação existem em cada fronteira." },
    mechanics: [{ title: "Adaptar argumentos", detail: "Wrapper converte representação e prepara a ABI da camada seguinte." }, { title: "Entrar", detail: "CPU transfere controle somente a um target privilegiado configurado." }, { title: "Capturar e validar", detail: "Kernel trata pointers/lengths/rights vindos de user mode como não confiáveis." }, { title: "Retornar ou bloquear", detail: "Status volta ao wrapper ou a thread espera enquanto scheduler executa outra entidade." }],
    invariants: ["User pointers são validados no contexto e momento de uso.", "Aplicações dependem de APIs documentadas, não de IDs internos fixos.", "Erro é interpretado no domínio que o produziu antes da tradução."],
    pitfalls: [{ title: "Uma API, uma syscall", detail: "Caching, batching, user-mode fast paths e composição de serviços quebram essa equivalência simplista." }, { title: "Kernel mode como processo separado", detail: "Privilégio é modo de execução; muitos serviços ocorrem no contexto da thread chamadora." }],
    practice: { prompt: "Siga read/CreateFile e uma API inteiramente user-mode.", tasks: ["Marque wrappers e status domains.", "Identifique a transição real com trace.", "Explique onde driver/hardware pode não ser tocado por causa do cache."], evidence: "Dois diagramas contrastantes com retorno, erro, contexto de thread e evidência observada." }
  }),

  "sys-linking-loading": guide({
    thesis: "Compiler produz unidades relocáveis; linker resolve o que pode e descreve o que resta; loader transforma o arquivo em mappings, completa dependências e entrega uma máquina pronta ao entry point.",
    context: [
      "Object files contêm código, dados, símbolos e relocations sem conhecer todos os endereços finais. Static linking incorpora membros; dynamic linking preserva dependências para resolução durante load ou primeira chamada.",
      "ABI conecta módulos: calling convention, layout, symbol naming, exception/unwind e ownership. PE e ELF expressam esses contratos de modos diferentes e não devem ser reduzidos a uma tabela de equivalências."
    ],
    flow: ["translation units", "object files", "linker", "ELF / PE", "loader", "mapped pages", "entry point"],
    topicNotes: {
      "translation units and objects": "Cada source pré-processado vira uma translation unit. O compiler/assembler emite sections, symbols e relocations em .o/.obj; o objeto ainda não é um processo nem possui endereços runtime finais.",
      "symbols and relocations": "Symbols nomeiam definições/referências com binding e visibilidade; relocations dizem onde aplicar um cálculo quando endereço ou base for conhecido. Tipo, largura e overflow fazem parte da operação.",
      "static and dynamic linking": "Static linking copia membros necessários de archives; dynamic linking registra shared-library dependencies e thunks/tables. As escolhas alteram deployment, sharing, ABI e update surface.",
      "ABI contract": "ABI define como módulos concordam sobre argumentos, retornos, stack, registers preservados, layout e symbols. Source compatível não garante ABI compatível entre toolchains/configurações.",
      "loader contract": "Loader valida imagem, cria mappings com permissões, carrega dependências, aplica relocations, resolve imports e prepara runtime/TLS antes do entry point conforme plataforma.",
      "ELF and PE mappings": "ELF usa program headers como autoridade de load; PE combina Optional Header, section table e data directories. Sections, segments e pages possuem relações distintas em cada formato."
    },
    code: { language: "text", filename: "build-to-run.txt", source: `source.c → compiler → source.s → assembler → object.o
object.o + libraries → linker → executable (ELF/PE)
executable → loader → code/data/import mappings
runtime/TLS initialization → entry point → CPU`, explanation: "Cada seta produz um artefato observável: preprocessed source, assembly, object tables, executable headers e finalmente mappings do processo." },
    mechanics: [{ title: "Emitir objeto", detail: "Compiler/assembler registram bytes, symbols e fixups ainda não resolvidos." }, { title: "Resolver e compor", detail: "Linker escolhe definitions, layouts e relocations estáticas, deixando imports dinâmicos quando necessário." }, { title: "Mapear e completar", detail: "Loader projeta faixas no address space, aplica delta e preenche tabelas de ligação." }, { title: "Inicializar", detail: "TLS, runtime e constructors executam sob regras da plataforma antes do código de aplicação." }],
    invariants: ["Toda relocation é aplicada ao campo e tipo corretos.", "Mappings finais respeitam permissões mínimas e alinhamento.", "Módulos concordam sobre ABI e permanecem carregados enquanto seus pointers são usados."],
    pitfalls: [{ title: "Linker igual loader", detail: "O linker constrói o arquivo; o loader cria a imagem do processo e termina resoluções runtime." }, { title: "Section igual mapping", detail: "Loader pode juntar, alinhar e zero-fill faixas; consulte headers de load e mapa real." }],
    practice: { prompt: "Siga uma função add de C até a primeira instrução em memória.", tasks: ["Inspecione símbolo e relocation no objeto.", "Compare section/segment ou PE directory.", "Localize mapping, entry point e endereço da função."], evidence: "Ledger source → assembly → bytes → file range → VA mapping com ferramentas e hashes do build." }
  }),

  "linux-internals": guide({
    thesis: "Linux organiza execução em tasks, memória em VMAs/page tables, nomes em VFS e autoridade em credentials; syscalls são apenas a porta para esses subsistemas conectados.",
    context: [
      "Process e thread compartilham a representação task_struct em diferentes graus de recursos; isso é detalhe interno versionado, não ABI de aplicação. A API observável continua POSIX/Linux syscalls e /proc.",
      "VFS uniformiza filesystems e muitos objetos como file descriptors. Scheduler escolhe tasks runnable; MM mantém VMAs e faults; credentials acompanham decisões de acesso."
    ],
    flow: ["user task", "syscall / exception", "kernel subsystem", "kernel object", "scheduler / MM / VFS", "observable result"],
    topicNotes: {
      "kernel and user space": "User space executa com mappings e operações limitadas; kernel space atende entradas controladas e gerencia hardware/isolamento. A divisão é privilégio e address space, não dois computadores independentes.",
      "task and process model": "Uma task representa contexto schedulable; threads podem compartilhar mm, files e signal state enquanto possuem contexto próprio. Estruturas internas mudam e não são ABI pública para aplicações.",
      scheduler: "Scheduler mantém entidades runnable e equilibra cores segundo política, prioridade e afinidade. Uma task em wait sai da fila até o evento; wakeup não garante execução imediata.",
      VFS: "VFS fornece inode/dentry/file e operações comuns sobre diferentes filesystems. Um file descriptor indexa uma open file description; dup/fork podem compartilhar offset e flags.",
      "virtual memory areas": "VMAs descrevem intervalos com permissões e backing; PTEs materializam mappings por página. mmap altera o mapa, enquanto page fault traz/cria páginas sob demanda.",
      "credentials and signals": "Credentials carregam IDs, groups e capabilities usados em checks. Signals são eventos assíncronos com mask/disposition e handlers limitados a operações async-signal-safe."
    },
    code: { language: "text", filename: "linux-process.txt", source: `task
├─ register context + kernel stack + scheduler state
├─ mm → VMAs → page tables
├─ files → fd table → open file descriptions
├─ credentials → uid/gid/capabilities
└─ signal handlers / pending mask`, explanation: "O desenho é conceitual. Nomes de estruturas reais ajudam a ler documentação do kernel, mas layout e campos variam entre versões." },
    mechanics: [{ title: "Entrar", detail: "Task cruza a boundary por syscall, fault ou signal-related event." }, { title: "Localizar objeto", detail: "Descriptor, mapping, task ou credential conecta a solicitação ao estado do kernel." }, { title: "Aplicar política", detail: "Subsystem valida bounds, permissions e estado antes de alterar recursos." }, { title: "Observar", detail: "Retorno, errno, /proc, tracepoints e logs fornecem evidência sem depender de layout interno." }],
    invariants: ["Detalhes de kernel são rotulados por versão e nunca tratados como ABI estável.", "File descriptors e mappings têm owners/lifetimes definidos.", "Signals não executam operações fora do conjunto seguro do handler."],
    pitfalls: [{ title: "Processo igual task_struct", detail: "O conceito acadêmico inclui recursos compartilhados; uma estrutura interna é apenas parte de uma implementação versionada." }, { title: "wakeup igual running", detail: "Wake torna a task elegível; scheduler ainda decide quando e onde ela executa." }],
    practice: { prompt: "Mapeie um processo Linux próprio por /proc e strace.", tasks: ["Relacione threads/tasks e descriptors.", "Anote VMAs e backing.", "Siga uma syscall até VFS ou MM sem depender de offsets internos."], evidence: "Tabela conceito → objeto observado → ferramenta → limite da inferência." }
  }),

  "linux-memory": guide({
    thesis: "No Linux, VMAs declaram intervalos e intenção; PTEs e faults materializam páginas a partir de anonymous memory, files, page cache ou copy-on-write, tornando /proc/maps um mapa de política e não uma lista de frames residentes.",
    context: [
      "mmap cria ou altera um intervalo virtual com flags de proteção e sharing. O primeiro acesso pode provocar minor/major fault; fork compartilha páginas até um write exigir cópia privada.",
      "Shared mappings comunicam através do mesmo backing e precisam de sincronização. /proc/PID/maps mostra ranges e permissions; smaps/mincore/perf oferecem outras lentes, nenhuma equivalendo diretamente à page table física."
    ],
    flow: ["mmap / fork", "VMA", "TLB/page-table lookup", "page fault", "anonymous/file backing", "PTE + resident frame"],
    topicNotes: {
      "mmap and VMAs": "mmap registra range, protection, flags, offset e file/anonymous backing. VMA é metadata de intervalo; PTEs podem ainda estar ausentes até cada página ser tocada.",
      "demand paging": "Demand paging adia carregar/zerar uma página. O fault handler valida VMA e acesso, encontra backing, instala PTE e reinicia a instrução; fault legítimo não é necessariamente erro.",
      "copy-on-write": "Após fork ou mapping privado, parent/child apontam para frames read-only compartilhados. O primeiro write autorizado aloca/copia e atualiza apenas o PTE do writer.",
      "shared mappings": "MAP_SHARED torna updates visíveis através do backing comum, mas visibilidade e atomicidade de objetos ainda exigem protocolo. msync trata writeback, não locks de aplicação.",
      "proc maps": "/proc/PID/maps lista VMAs com ranges, rwx, private/shared, offset e path. Ele não prova residency, origem causal ou intenção maliciosa; correlacione com smaps, faults e eventos.",
      "page faults": "Minor fault resolve sem storage I/O; major normalmente requer I/O. Protection fault falha porque permissão não permite a operação. Contadores precisam ser interpretados com workload e cache."
    },
    code: { language: "c", filename: "cow-model.c", source: `int *shared = mmap(NULL, 4096, PROT_READ | PROT_WRITE,
    MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
if (shared == MAP_FAILED) return 1;
*shared = 7;
pid_t child = fork();
if (child == 0) { *shared = 9; _exit(*shared == 9 ? 0 : 1); }
waitpid(child, NULL, 0);
munmap(shared, 4096);`, explanation: "MAP_PRIVATE mais fork permite observar COW: o child escreve sua cópia lógica; o valor do parent permanece 7. Use apenas no processo de laboratório." },
    mechanics: [{ title: "Registrar VMA", detail: "Kernel valida alignment/flags e adiciona intenção ao mapa do processo." }, { title: "Falhar sob demanda", detail: "MMU encontra PTE ausente/protegida e entrega endereço + causa ao kernel." }, { title: "Resolver backing", detail: "Handler fornece zero page, page-cache data ou cópia privada conforme VMA." }, { title: "Instalar e retomar", detail: "PTE/TLB recebem mapping e a instrução é reiniciada ou signal é entregue." }],
    invariants: ["O endereço do fault pertence a uma VMA compatível.", "MAP_PRIVATE não é usado como canal de updates entre processos.", "Toda inferência de residency declara a ferramenta e o instante observado."],
    pitfalls: [{ title: "maps mostra RAM", detail: "maps mostra intervalos virtuais; páginas podem não estar residentes e frames mudam." }, { title: "fault é crash", detail: "Demand paging usa faults como mecanismo normal; apenas faults não resolvidos chegam como erro ao processo." }],
    practice: { prompt: "Observe mmap, fork e COW em um child controlado.", tasks: ["Capture maps antes/depois.", "Conte faults ao tocar páginas.", "Demonstre que parent e child divergem após write."], evidence: "Timeline VMA → fault → PTE conceitual → valores parent/child com ferramenta e versão registradas." }
  }),

  "linux-elf-pe": guide({
    thesis: "ELF e PE resolvem problemas semelhantes de composição e carregamento com estruturas diferentes; comparar é útil quando preserva a autoridade de cada formato, não quando força pares um-para-um.",
    context: [
      "ELF program headers guiam mappings; sections são centrais ao linker e às ferramentas. PE usa headers, section table e data directories para image layout e serviços como imports/resources.",
      "PLT/GOT e IAT participam de chamadas dinâmicas, mas lazy binding, thunks, exports, forwarding e políticas de loader diferem. .so/DLL também carregam ABIs e lifecycle distintos."
    ],
    flow: ["source/object intent", "ELF or PE structures", "platform linker", "platform loader", "mapped image", "resolved call"],
    topicNotes: {
      "ELF vs PE": "Ambos descrevem arquitetura, mappings e dynamic linking, mas seus headers e authorities diferem. Compare o mesmo pequeno programa compilado para cada plataforma em vez de traduzir nomes isolados.",
      "segments vs sections": "ELF PT_LOAD segments são a visão principal do loader; ELF sections servem linking/análise. PE sections participam do image mapping junto de Optional Header e directories, portanto a palavra section não tem papel idêntico.",
      "PLT/GOT vs IAT": "ELF GOT armazena addresses e PLT pode encaminhar calls com binding lazy/eager; PE IAT contém thunks preenchidos pelo loader. Parecem pointer tables, mas resolução, hardening e metadados diferem.",
      ".so vs DLL": "Shared objects e DLLs fornecem código/dados compartilháveis, porém symbol visibility, versioning, search, initialization e ABI conventions seguem suas plataformas; extensão não implica intercambialidade.",
      "ld.so vs Windows loader": "ld.so participa como dynamic linker user-space do processo Linux; o Windows loader em ntdll e componentes do sistema segue outro contrato. Ambos map/resolve, mas detalhes e lifecycle não são equivalentes.",
      "symbols vs exports": "ELF dynamic symbol tables e PE export directory publicam names/ordinals de formas distintas. Debug symbols podem residir fora do arquivo e não devem ser confundidos com a interface exportada."
    },
    code: { language: "text", filename: "elf-pe-comparison.txt", source: `Linux / ELF                    Windows / PE
PT_LOAD mappings              sections + image headers/directories
DT_NEEDED                     import descriptors
GOT / PLT                     IAT / import thunks
.so + ld.so                   DLL + Windows loader
.dynsym                       export directory

Similar purpose does not imply identical lifecycle or ABI.`, explanation: "Use a tabela como índice de investigação, não como equivalência formal. Abra os headers de cada artefato controlado para confirmar o caminho real." },
    mechanics: [{ title: "Escolher artefatos equivalentes", detail: "Compile a mesma função/import para Linux e Windows com arquitetura registrada." }, { title: "Ler autoridade do formato", detail: "Use program headers ELF ou image headers/directories PE conforme o problema." }, { title: "Seguir uma import", detail: "Localize dependency, symbol/thunk e slot resolvido em cada modelo." }, { title: "Comparar limites", detail: "Documente diferenças de search, initialization, symbols e protection hardening." }],
    invariants: ["Cada afirmação nomeia o formato e a plataforma.", "File offset, RVA/VA e ELF VA são convertidos pelo intervalo correto.", "Amostras são controladas e nunca executadas apenas para fazer parsing."],
    pitfalls: [{ title: "Section = segment", detail: "A mesma palavra visual não dá o mesmo papel ao loader; consulte os headers efetivamente usados." }, { title: "PLT/GOT = IAT", detail: "A analogia explica indireção, mas esconde lazy binding, directory layout e hardening específicos." }],
    practice: { prompt: "Compare dois builds controlados de add + puts/MessageBox.", tasks: ["Liste mappings e sections.", "Siga uma chamada importada.", "Anote relocations e initialization diferentes."], evidence: "Tabela lado a lado com offsets/addresses, ferramenta usada e uma coluna explícita 'onde a analogia termina'." }
  }),

  "mem-paging": guide({
    thesis: "Paging x86-64 separa um endereço virtual em índices hierárquicos e offset; cada entrada contribui frame e permissões, enquanto canonicality e page size determinam quais bits têm significado.",
    context: [
      "Em páginas de 4 KiB, o offset usa 12 bits e cada nível tradicional usa 9. Paging de quatro níveis cobre 48 bits canônicos; LA57 adiciona PML5 e amplia o intervalo canônico, quando suportado e habilitado.",
      "O Paging Visualizer usa tabelas e frames sintéticos determinísticos. Ele nunca lê CR3 nem page tables do host; valores de PFN existem apenas para ensinar a tradução."
    ],
    flow: ["virtual address", "canonicality", "PML5? / PML4", "PDPT", "PD", "PT / huge-page leaf", "physical frame + offset"],
    topicNotes: {
      "4 KiB pages": "Uma página 4 KiB preserva os 12 bits inferiores como offset. Bits acima escolhem uma PTE; physical address resulta de frame base alinhada OR offset, sujeito à largura física da CPU.",
      "4-level page walk": "No modelo de 48 bits, VA[47:39], [38:30], [29:21] e [20:12] indexam PML4, PDPT, PD e PT. Cada entrada aponta ao próximo nível até a PTE leaf.",
      "5-level paging": "LA57 acrescenta índice PML5 em VA[56:48] e exige canonical sign extension de bit 56. Suporte de hardware não significa que o sistema atual habilitou esse modo.",
      "canonical addresses": "No modo 4-level, bits 63:48 repetem bit 47; no 5-level, bits 63:57 repetem bit 56. Endereço não canônico falha antes de um page walk normal.",
      "PTE permissions": "Present, R/W, U/S e NX combinam com bits dos níveis superiores. A permissão efetiva é a interseção; uma leaf writable não supera um parent read-only.",
      "NX and read/write": "NX impede instruction fetch quando habilitado; R/W controla writes. Execute não implica read/write como uma política de linguagem, e sistemas constroem W^X evitando páginas simultaneamente writable/executable.",
      "user/supervisor and present": "U/S restringe acesso de user mode; supervisor pages exigem privilégio. Present=0 pode representar página ausente ou metadata do SO, e leva o fault handler a decidir se o acesso é resolvível.",
      "accessed and dirty bits": "Hardware marca Accessed quando translation é usada e Dirty quando leaf recebe write, conforme arquitetura. SO pode limpar/observar bits para políticas; eles não registram quem causou cada acesso.",
      "huge pages": "Uma leaf no PD pode mapear 2 MiB e no PDPT 1 GiB, eliminando níveis inferiores e ampliando offset. Reduz pressão de TLB, mas aumenta granularidade de allocation/protection e desperdício potencial."
    },
    code: { language: "text", filename: "page-walk.txt", source: `Virtual Address (4-level, 4 KiB)
┌─────────┬─────────┬─────────┬─────────┬────────────┐
│ PML4 9b │ PDPT 9b │ PD  9b  │ PT  9b  │ offset 12b │
└────┬────┴────┬────┴────┬────┴────┬────┴────────────┘
     ↓         ↓         ↓         ↓
page-table hierarchy → PTE {PFN, P/RW/US/NX/A/D}
                         ↓
                 physical frame + offset`, explanation: "Os índices selecionam entradas; o offset não é traduzido. O lab mostra cada valor em binário, hex e decimal." },
    mechanics: [{ title: "Validar canonicality", detail: "Bits altos precisam ser sign extension do bit canônico do modo selecionado." }, { title: "Separar índices", detail: "Shifts e masks extraem 9 bits por nível e 12 de offset em 4 KiB." }, { title: "Percorrer e combinar", detail: "Cada entry precisa estar present e suas permissões restringem o acesso efetivo." }, { title: "Formar ou falhar", detail: "Leaf fornece PFN; caso contrário CPU gera fault com causa para o kernel." }],
    invariants: ["Offset fica inalterado na tradução.", "Cada table/frame base respeita o alinhamento do page size.", "Todo endereço e PFN exibido pelo lab é explicitamente sintético."],
    pitfalls: [{ title: "VA de 64 bits usa todos os bits", detail: "Implementações usam largura virtual menor e exigem canonical addresses; quatro e cinco níveis têm regras diferentes." }, { title: "PTE isolada define tudo", detail: "Permissões efetivas incluem parent entries, modo da CPU e controles adicionais do sistema." }],
    practice: { prompt: "Altere bits de um VA no Paging Visualizer.", tasks: ["Mude um bit de offset e confirme índices estáveis.", "Mude bits 12/21/30/39 e identifique o nível.", "Compare 4-level, 5-level e uma huge page conceitual."], evidence: "Capturas de três walks com índices, flags, frame sintético e physical address resultante." }
  }),

  "mem-virtual-lifecycle": guide({
    thesis: "Uma região virtual passa por reserva/mapping, faults, residency, sharing, protection e teardown; entender o lifecycle explica por que um pointer numérico pode existir sem frame, permissão ou lifetime válido.",
    context: [
      "Demand paging e memory-mapped files usam faults como mecanismo normal. Copy-on-write compartilha até o primeiro write; guard pages detectam crescimento/limites; shared mappings compartilham backing, não sincronização.",
      "Kernel/user separation e working set são políticas observáveis por mappings e counters, mas frames podem mudar. Nunca trate um endereço virtual como prova de localização física estável."
    ],
    flow: ["reserve / map", "first access", "page fault", "backing + frame", "PTE/protection", "share/evict/unmap"],
    topicNotes: {
      "demand paging": "Reserve/map pode criar apenas metadata. O primeiro acesso gera fault; kernel valida a região, fornece zero-fill ou conteúdo de arquivo, instala PTE e retoma a instrução.",
      "copy-on-write": "Mappings privados compartilham frame read-only até um write. O fault handler aloca frame, copia bytes e atualiza o writer; isso economiza trabalho quando páginas nunca mudam.",
      "guard pages": "Guard page provoca evento no primeiro acesso para crescimento controlado de stack ou detecção de limite. Após o evento, política do SO decide commit, rearm ou exceção; não é uma cerca mágica por objeto.",
      "shared mappings": "Processos podem mapear o mesmo backing e enxergar writes, mas precisam de atomics/mutex/protocolo. Address values podem diferir entre processos mesmo quando os bytes compartilhados são os mesmos.",
      "memory-mapped files": "File mapping associa offsets a páginas e usa page cache/faults para trazer dados. Modificar mapping shared pode sujar páginas; flush e durabilidade seguem contratos separados.",
      "kernel/user separation": "Page permissions e privilege bit impedem user mode de acessar mappings supervisor. O layout real e mitigations variam; o curso não publica endereços ou estruturas internas como constantes.",
      "working set and residency": "Working set é o conjunto residente/recentemente usado segundo a plataforma; eviction remove frame sem necessariamente remover VMA. Residency é estado temporal, não propriedade permanente do pointer."
    },
    code: { language: "text", filename: "mapping-lifecycle.txt", source: `VA reserved / VMA created
        ↓ first read
not-present fault → zero page or file page → PTE present
        ↓ first private write
write-protection fault → copy-on-write frame → dirty PTE
        ↓ pressure / teardown
evict (mapping remains) or unmap (address no longer valid)`, explanation: "Faults diferentes conduzem a resoluções diferentes. O analista registra causa, backing, protection e o estado antes/depois." },
    mechanics: [{ title: "Declarar intenção", detail: "Region records size, protection, sharing and backing without requiring residency." }, { title: "Resolver fault", detail: "Kernel classifica absence, COW, guard ou violation e aplica a política correspondente." }, { title: "Administrar residency", detail: "Frames entram/saem do working set enquanto mapping virtual pode permanecer." }, { title: "Encerrar", detail: "Unmap/protection/lifetime revogam uso; stale pointers não readquirem autoridade porque o número persiste." }],
    invariants: ["Backing, sharing e protection são conhecidos para cada mapping.", "Shared data possui protocolo de sincronização explícito.", "Pointer só é usado com mapping, permission e object lifetime simultaneamente válidos."],
    pitfalls: [{ title: "Fault sempre é bug", detail: "Demand, COW e guard growth são mecanismos legítimos; a causa e a resolução distinguem o caso." }, { title: "Resident igual allocated", detail: "Uma região pode estar committed/mapped e não residente; counters e conceitos variam por sistema." }],
    practice: { prompt: "Construa uma timeline de mapping anônimo, COW e file mapping.", tasks: ["Registre regions antes do touch.", "Classifique faults e PTE conceitual.", "Diferencie eviction de unmap e flush de synchronization."], evidence: "Tabela estado virtual/backing/residency/protection/lifetime em cada transição." }
  })
};
