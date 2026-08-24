import { guide, type GuideMap } from "./types";

export const coreGuides: GuideMap = {
  "sys-cpu": guide({
    thesis: "Uma arquitetura de programa armazenado conecta CPU, registers, ALU, control unit, memória e I/O por interconnects; o instruction cycle transforma bytes buscados em mudanças arquiteturais observáveis e só depois introduz privilégio e interrupções.",
    context: [
      "Von Neumann unifica conceitualmente instruções e dados na memória; Harvard separa caminhos ou memórias. CPUs modernas misturam as ideias, por exemplo com address space coerente e caches L1 de instruções e dados separados.",
      "O diagrama e as fases fetch/decode/execute/memory/writeback são um modelo educacional explícito. Pipelines comerciais subdividem, fundem e executam operações fora de ordem sem mudar o estado arquitetural que o programa observa."
    ],
    flow: ["program bytes in memory", "address / data paths", "fetch at RIP", "decode + control", "ALU or memory operation", "registers + flags", "next RIP / interrupt check"],
    topicNotes: {
      CPU: "A CPU mantém registradores arquiteturais, flags e instruction pointer, mas performance também depende de pipeline, caches, prediction e execução fora de ordem.",
      "modelo de Von Neumann": "No modelo de programa armazenado, instruções e dados residem em uma memória endereçável e atravessam a interface da CPU. É um modelo didático de organização, não a descrição completa de caches modernos.",
      "Harvard vs Von Neumann": "Harvard separa caminhos ou memórias de instruções e dados; Von Neumann os unifica conceitualmente. CPUs modernas podem expor memória coerente e ainda usar caches L1 I/D separados internamente.",
      "ALU e unidade de controle": "A ALU realiza operações aritméticas/lógicas e produz flags; a unidade de controle decodifica instruções e coordena registers, execução e memória. Implementações reais distribuem esse trabalho.",
      "clock e instruction cycle": "Clock coordena transições de estado, mas uma instrução pode ocupar vários ciclos e várias instruções podem se sobrepor. Frequência isolada não determina performance sem trabalho por ciclo e memória.",
      "fetch decode execute": "Fetch obtém bytes em RIP, decode identifica operação e operandos, e execute calcula efeitos; memory/writeback completam loads e estado. O Low-Level Lab usa fases simplificadas e rotuladas.",
      "memória e barramentos": "Address, data e control paths conectam CPU, controladores e memória. Interconnects atuais são mais complexos, mas o modelo ainda explica quem solicita, transporta e confirma cada transferência.",
      "user mode": "User mode executa aplicações com page tables e privilégios restritos. Uma violação vira exception, não acesso silencioso ao kernel.",
      "kernel mode": "Kernel mode pode configurar MMU, dispositivos e interrupções. Esse poder amplia o impacto de bugs e justifica fronteiras pequenas e validadas.",
      interrupts: "Interrupções assíncronas sinalizam dispositivos ou timers; exceptions são síncronas à instrução; syscalls são traps intencionais."
    },
    code: { language: "text", filename: "stored-program-model.txt", source: `         ┌──────── CPU ────────┐
         │ Registers · RIP     │
         │ ALU                 │
         │ Control Unit        │
         └─────────┬───────────┘
                   │ address / data / control paths
         ┌─────────▼───────────┐
         │ Memory: code + data │
         └─────────────────────┘

FETCH → DECODE → EXECUTE → MEMORY → WRITEBACK → NEXT RIP`, explanation: "O desenho mostra responsabilidades e fluxo lógico, não a quantidade real de buses, caches ou estágios de um processador específico." },
    mechanics: [{ title: "Fetch", detail: "RIP identifica bytes de instrução no address space; a interface de memória e caches os entrega ao frontend." }, { title: "Decode", detail: "Opcode, operands e largura viram operações e dependências que a control unit coordena." }, { title: "Execute / memory", detail: "ALU calcula resultado/endereço, enquanto loads e stores atravessam a hierarquia respeitando proteção." }, { title: "Writeback / next", detail: "Registers e flags recebem efeitos arquiteturais; RIP avança, toma branch ou cede a uma interrupção/exceção controlada." }],
    invariants: ["Cada etapa distingue bytes de instrução, dados e estado arquitetural.", "O modelo simplificado é rotulado e não atribui timing universal a uma CPU real.", "User/kernel privilege e memory protection continuam sendo verificados em qualquer acesso ou transição."],
    pitfalls: [{ title: "Uma instrução por clock", detail: "Latency, pipeline e paralelismo tornam essa equivalência falsa; clock apenas coordena transições de estado." }, { title: "Diagrama como chip físico", detail: "Interconnects, caches, decoders e execution units reais são distribuídos; o desenho explica relações, não floorplan." }],
    practice: { prompt: "Execute quatro instruções no CPU Model e conte a história inteira.", tasks: ["Marque fetch, decode, execute, memory e writeback.", "Registre RIP, operands, ALU result e flags antes/depois.", "Introduza uma interrupção conceitual entre duas instruções e mostre a retomada."], evidence: "Timeline rotulada com bytes, control decision, mudanças de registers/memory e limite explícito do modelo." }
  }),

  "sys-process": guide({
    thesis: "Processo é um contêiner de recursos e address space; thread é a unidade escalonável que carrega registradores e stack dentro desse processo.",
    context: [
      "Isolamento vem principalmente de page tables e checks do kernel, não de o processo possuir memória física exclusiva. Duas imagens podem compartilhar páginas read-only e bibliotecas.",
      "O scheduler alterna contextos executáveis segundo política, prioridade e disponibilidade de cores. IPC cria canais explícitos entre domínios que não compartilham endereços por padrão."
    ],
    flow: ["executable", "process object", "virtual address space", "threads", "scheduler", "cores", "IPC"],
    topicNotes: {
      process: "O processo agrupa mapa virtual, handles/descriptors, credenciais e accounting. Ele não executa sem ao menos uma thread.",
      "programa vs processo": "Programa é o arquivo e a descrição estática; processo é uma instância viva com address space, recursos e threads. O mesmo executável pode originar processos independentes com PIDs e estado diferentes.",
      "address space e resources": "O address space contém image, modules, heap, mappings e stacks; metadata agrega PID, handles/descriptors, security e accounting. Esses recursos têm lifetime separado do executável.",
      "process creation": "Criação estabelece objeto e metadata, address space, recursos herdados e thread inicial; então o loader mapeia a imagem. fork/exec e CreateProcess constroem essa história por contratos diferentes.",
      "parent e child": "Parentage registra relação de criação e telemetria, não prova intenção nem controle contínuo. Recursos podem ser herdados ou duplicados, e o parent pode terminar antes do child.",
      "process termination": "Termination encerra threads, sinaliza estado e libera referências quando owners fecham; exit status persiste conforme a API. Encerramento forçado pode pular cleanup de user mode.",
      thread: "Cada thread possui registradores, stack e estado de scheduling, mas compartilha heap, globals e recursos do processo.",
      scheduler: "O scheduler escolhe entidades runnable e pode preemptá-las. Afinidade, prioridade e estado de espera influenciam latency e fairness.",
      IPC: "Pipes, sockets, shared memory e message queues trocam dados com diferentes custos, framing e modelos de confiança."
    },
    code: { language: "text", filename: "process-model.txt", source: `Process 4820
├─ address space: code | heap | mapped files
├─ handles: file 0x44 | event 0xA8
└─ threads
   ├─ T1: RIP + registers + stack → RUNNING
   └─ T2: RIP + registers + stack → WAITING(event)`, explanation: "Threads compartilham o contêiner, mas seus contextos de execução são independentes. Um race acontece justamente na interseção entre contextos separados e dados compartilhados." },
    mechanics: [{ title: "Criar processo", detail: "Kernel cria objetos, address space e recursos herdados; loader mapeia a imagem e prepara a thread inicial." }, { title: "Tornar runnable", detail: "Thread entra em fila de execução quando não está bloqueada por I/O ou sincronização." }, { title: "Trocar contexto", detail: "Scheduler salva registradores da thread anterior e carrega os da próxima, ajustando address space quando necessário." }, { title: "Comunicar", detail: "IPC copia dados pelo kernel ou mapeia memória comum com sincronização explícita." }],
    invariants: ["Cada thread usa uma stack válida dentro do address space.", "Shared memory exige protocolo de sincronização separado.", "Handles só são válidos no processo e contexto de herança/duplicação definidos."],
    pitfalls: [{ title: "Processo igual programa", detail: "O mesmo executável pode originar muitos processos com estado independente." }, { title: "IPC sem framing", detail: "Stream preserva bytes, não necessariamente limites de mensagens." }],
    practice: { prompt: "Modele um worker isolado controlado por um processo pai.", tasks: ["Escolha IPC e formato de mensagens.", "Defina timeout e encerramento.", "Mapeie recursos herdados e permissões."], evidence: "Documente estados do processo/thread e comportamento quando o worker trava ou sai." }
  }),

  "sys-memory": guide({
    thesis: "Memória virtual separa endereços usados pelo programa de frames físicos; loaders constroem esse mapa a partir de segmentos de executáveis e bibliotecas.",
    context: [
      "Pages têm estado, backing e permissões. Reservar endereço, comprometer storage e tocar a página são eventos diferentes; demand paging adia trabalho até o primeiro acesso.",
      "PE e ELF descrevem layout em arquivo e requisitos de memória. O loader mapeia segmentos, aplica relocations e resolve imports antes de transferir controle."
    ],
    flow: ["virtual address", "TLB", "page tables", "physical frame / file", "permissions", "fault handler"],
    topicNotes: {
      pages: "Pages são unidades de mapping e proteção. Uma região contínua virtual pode apontar para frames físicos dispersos ou para um arquivo mapeado.",
      MMU: "A MMU traduz endereços através de page tables e cacheia resultados no TLB. Falhas de presença ou permissão geram page fault.",
      PE: "PE organiza headers, sections e data directories para o loader Windows. RVA é relativo ao image base mapeado.",
      ELF: "ELF distingue sections úteis ao linker e program headers usados pelo loader. Segmentos PT_LOAD determinam mappings executáveis, read-only e graváveis.",
      "virtual vs physical addresses": "Software usa virtual addresses dentro de um address space; a MMU resolve cada page para um physical frame ou gera fault. A mesma VA em dois processos pode apontar para bytes distintos.",
      "address spaces": "Um address space isola mappings de code, modules, heap, files e stacks. Kernel cria canais explícitos para sharing; um pointer numérico sem mapping não concede acesso.",
      "page frames": "Frame é unidade alinhada de memória física que pode sustentar uma página virtual. Frames podem ser compartilhados, migrados ou evicted; o número físico não é identidade estável da aplicação.",
      "page tables e PTE": "A hierarquia de page tables indexa níveis até uma PTE leaf com PFN e attributes. Entries superiores também restringem permissões; formato e número de níveis dependem do modo.",
      "TLB e page faults": "TLB cacheia traduções recentes. Miss inicia page walk; falha de presença ou permissão gera fault para o kernel, que pode carregar, copiar, ajustar estado ou rejeitar o acesso.",
      "demand paging e copy-on-write": "Demand paging adia frames até o primeiro touch; COW compartilha read-only até o primeiro write autorizado. Ambos usam faults legítimos para completar o mapping.",
      "mapped files e shared mappings": "File mapping associa pages a offsets de arquivo; shared mapping permite bytes comuns entre processos. Visibilidade, flush, durability e synchronization são contratos separados."
    },
    code: { language: "text", filename: "mapping.txt", source: `VA 0x00007f12_00403120
  → PML4 / PDPT / PD / PT
  → PTE { present=1, writable=0, executable=1 }
  → physical frame 0x91ab + offset 0x120
  → bytes backed by executable .text`, explanation: "O offset dentro da page é preservado; os níveis superiores selecionam a entrada que fornece frame e permissões efetivas." },
    mechanics: [{ title: "Reservar mapa", detail: "Kernel encontra faixa virtual livre e registra a região sem necessariamente alocar RAM." }, { title: "Mapear backing", detail: "Páginas são associadas a arquivo, zero-fill, swap ou frames privados." }, { title: "Traduzir", detail: "MMU consulta TLB/page tables e combina permissões de todos os níveis." }, { title: "Resolver fault", detail: "Kernel carrega, cria copy-on-write ou encerra o processo conforme causa e política." }],
    invariants: ["Permissões refletem uso: código RX, dados RW sempre que possível.", "Endereço virtual não revela frame físico estável.", "Mappings sobrevivem apenas enquanto região e backing permanecem válidos."],
    pitfalls: [{ title: "Confundir section e segment", detail: "Sections são visão de linkedição; o loader usa program headers/section mapping apropriado ao formato." }, { title: "RAM no reserve", detail: "Reserva de VA não implica commit nem página residente." }],
    practice: { prompt: "Compare o layout em disco e memória de um executável próprio.", tasks: ["Liste sections/segments.", "Leia o mapa do processo.", "Converta RVA/offset e localize o entry point."], evidence: "Tabela mostrando arquivo, VA, permissões e backing de cada região relevante." }
  }),

  "sys-io": guide({
    thesis: "I/O atravessa abstrações de arquivo e device até drivers; caches e DMA permitem mover dados sem manter a CPU copiando cada byte.",
    context: [
      "Filesystem traduz nomes e offsets em objetos, blocos e políticas de consistência. O page cache pode atender reads e acumular writes antes de qualquer operação física.",
      "Drivers programam dispositivos e tratam completion/interrupts. DMA move buffers entre dispositivo e memória sob coordenação do kernel e da IOMMU."
    ],
    flow: ["API", "kernel I/O object", "VFS / I/O manager", "filesystem", "block layer", "driver", "DMA device"],
    topicNotes: {
      "I/O": "I/O pode ser síncrono do ponto de vista da thread e ainda assíncrono no dispositivo. Completion indica a garantia definida pela API, não necessariamente persistência física.",
      filesystem: "Filesystem mantém namespace, metadata e alocação de blocos. Journaling protege consistência estrutural, não substitui backup nem torna toda write atômica.",
      drivers: "Driver traduz operações genéricas em comandos do hardware, administra queues e devolve completions. Bugs operam com privilégio alto e exigem forte validação.",
      DMA: "DMA permite ao dispositivo acessar buffers preparados sem loops de cópia da CPU. Pinning, cache coherence e IOMMU fazem parte do contrato."
    },
    code: { language: "text", filename: "io-path.txt", source: `read(fd, user_buffer, 4096)
  → validate descriptor + user range
  → page cache lookup
  → cache miss: filesystem maps file offset to blocks
  → driver queues DMA into kernel pages
  → completion wakes thread
  → bytes copied/mapped to user buffer`, explanation: "O caminho real depende de cache hit, direct I/O, dispositivo e API. A observação deve indicar quais etapas ocorreram naquele trace." },
    mechanics: [{ title: "Resolver nome/handle", detail: "Kernel encontra objeto aberto e verifica modo, offset e credenciais." }, { title: "Consultar cache", detail: "Dados presentes podem evitar dispositivo; readahead pode antecipar blocos futuros." }, { title: "Submeter", detail: "Block layer e driver formam comandos, mapeiam buffers e acionam a queue do dispositivo." }, { title: "Completar", detail: "Interrupção ou polling registra status, atualiza cache e acorda waiters." }],
    invariants: ["Buffers permanecem válidos pelo lifetime exigido pela operação.", "Erros e transferências parciais são propagados.", "Durabilidade só é afirmada após a primitiva apropriada e suporte do dispositivo."],
    pitfalls: [{ title: "Medir cache como disco", detail: "Repita com metodologia que separe page cache, device cache e mídia." }, { title: "Bloquear event loop", detail: "I/O síncrono longo paralisa a thread que também deveria processar eventos." }],
    practice: { prompt: "Instrumente a leitura sequencial de um arquivo grande.", tasks: ["Compare primeira e segunda leitura.", "Registre syscalls, faults e throughput.", "Explique a diferença por cache e readahead."], evidence: "Medições reproduzíveis com tamanho, flags, estado de cache e interpretação." }
  }),

  "linux-syscalls": guide({
    thesis: "Em Linux, libc oferece wrappers estáveis sobre a ABI de syscall; a transição entrega argumentos ao kernel, que valida user memory e devolve resultado ou errno.",
    context: [
      "Nem toda função libc executa uma syscall, e uma função pode realizar várias. Buffering de stdio, vDSO e caching alteram o caminho sem mudar o contrato C.",
      "Números de syscall pertencem à arquitetura e versão da ABI. Código de aplicação usa nomes e wrappers, enquanto análise usa strace para observar a fronteira real."
    ],
    flow: ["application", "libc wrapper", "register ABI", "syscall instruction", "kernel", "return value", "errno"],
    topicNotes: {
      syscall: "syscall transfere controle por uma entrada configurada; registers carregam número e argumentos segundo a ABI. O kernel retorna valor negativo codificado para o wrapper.",
      libc: "libc traduz contratos C/POSIX em chamadas, buffering e compatibilidade. fopen/fprintf adicionam FILE e buffer sobre open/write.",
      strace: "strace observa entradas e saídas da fronteira, inclusive argumentos, sinais e tempo. Ele mostra syscalls, não todas as funções do processo.",
      errno: "errno é thread-local e só deve ser lido após uma função indicar falha. Preserve-o antes de outra chamada que possa alterá-lo.",
      "arguments and return ABI": "Em Linux x86-64, a syscall ABI usa registers diferentes da function-call ABI e retorna status em RAX. Números e ordens variam por arquitetura; aplicações usam wrappers e análises registram a ABI.",
      "user kernel transition": "A instrução entra em target configurado, o kernel captura e valida argumentos/user memory e retorna ao contexto permitido. Uma transição não implica automaticamente context switch."
    },
    code: { language: "c", filename: "write-all.c", source: `int write_all(int fd, const void *data, size_t size) {
    const unsigned char *p = data;
    while (size) {
        ssize_t n = write(fd, p, size);
        if (n > 0) { p += n; size -= (size_t)n; }
        else if (n < 0 && errno == EINTR) continue;
        else return -1;
    }
    return 0;
}`, explanation: "O wrapper da aplicação mantém o contrato 'todos os bytes' sobre a primitiva write, que permite resultados parciais e interrupção." },
    mechanics: [{ title: "Preparar ABI", detail: "Wrapper coloca identificador e argumentos nos registers esperados pela arquitetura." }, { title: "Transicionar", detail: "CPU muda para entry point do kernel e troca stacks/contexto conforme configuração." }, { title: "Validar", detail: "Kernel verifica descriptor, limites, permissões e copia dados com helpers seguros para user space." }, { title: "Traduzir erro", detail: "libc converte retorno de erro em -1 e grava errno da thread." }],
    invariants: ["Use wrappers salvo quando a aula estuda deliberadamente a ABI.", "Cheque retorno antes de errno.", "Buffers e tamanhos representam memória acessível pelo processo."],
    pitfalls: [{ title: "Fixar syscall number", detail: "Isso quebra portabilidade entre arquiteturas e pode ignorar compatibilidade da libc." }, { title: "Um printf, uma write", detail: "stdio pode acumular, dividir ou evitar writes conforme buffering." }],
    practice: { prompt: "Trace um programa que usa fopen, fprintf e fclose.", tasks: ["Prediga open/write/close.", "Execute strace filtrado.", "Explique buffering e chamadas adicionais do loader."], evidence: "Tabela função de alto nível → syscalls observadas → motivo das diferenças." }
  }),

  "linux-process": guide({
    thesis: "fork duplica logicamente o processo usando copy-on-write; execve substitui a imagem no mesmo processo, preservando apenas recursos definidos pelo contrato.",
    context: [
      "Após fork há dois fluxos retornando de uma mesma chamada, com PIDs diferentes e páginas inicialmente compartilhadas. Modificação provoca cópia privada quando necessário.",
      "execve não cria processo novo. O loader descarta mappings da imagem anterior, carrega o ELF e inicia o runtime com argv, envp e descriptors não marcados close-on-exec."
    ],
    flow: ["parent", "fork", "parent + child", "copy-on-write", "execve", "ELF loader", "new program"],
    topicNotes: {
      fork: "fork cria child com contexto quase idêntico e retorno 0 no child. Em programa multithread, só a thread chamadora sobrevive até exec e poucas funções são seguras nesse intervalo.",
      execve: "execve substitui address space e inicia novo entry point. PID permanece; código após sucesso nunca executa.",
      signals: "Signals são notificações assíncronas com disposition e máscara. Handlers têm conjunto restrito de operações async-signal-safe.",
      pipes: "Pipe é stream unidirecional no kernel. EOF aparece apenas quando todos os file descriptors de escrita foram fechados.",
      "parent and child": "fork estabelece parent/child e duplica logicamente resources; wait/reaping coleta status. Parentage ajuda a timeline, mas não prova causalidade nem estado após exec.",
      "file descriptors across exec": "Descriptors sem FD_CLOEXEC sobrevivem a execve e podem vazar autoridade ao novo programa. Defina close-on-exec na criação e preserve apenas canais deliberadamente passados."
    },
    code: { language: "c", filename: "spawn.c", source: `int pipefd[2];
pipe2(pipefd, O_CLOEXEC);
pid_t pid = fork();
if (pid == 0) {
    dup2(pipefd[1], STDOUT_FILENO);
    close(pipefd[0]); close(pipefd[1]);
    execlp("printf", "printf", "child\\n", NULL);
    _exit(127);
}
close(pipefd[1]);
waitpid(pid, NULL, 0);`, explanation: "O child prepara descriptors e executa novo programa. _exit evita flushing duplicado quando exec falha." },
    mechanics: [{ title: "Clonar metadata", detail: "Kernel cria task, descriptor table e page tables com mappings copy-on-write." }, { title: "Separar fluxos", detail: "Retornos diferentes permitem branch de parent e child; ambos precisam fechar ends de pipe não usados." }, { title: "Substituir imagem", detail: "exec valida ELF, reconstrói stack inicial e mappings e aplica regras de credenciais." }, { title: "Recolher", detail: "Parent usa wait para obter status e liberar o zombie bookkeeping." }],
    invariants: ["Child termina com exec ou _exit no caminho de falha.", "Descriptors não necessários são fechados em ambos os processos.", "Parent sempre possui estratégia de wait/reaping."],
    pitfalls: [{ title: "Buffer duplicado", detail: "stdio buffered antes de fork pode ser flushed duas vezes; flush antes ou use _exit no child." }, { title: "Pipe que nunca fecha", detail: "Um descriptor de escrita esquecido impede o reader de observar EOF." }],
    practice: { prompt: "Implemente uma pipeline produtor | consumidor.", tasks: ["Crie pipe com CLOEXEC.", "Configure stdin/stdout com dup2.", "Feche todos os descriptors e colete ambos os status."], evidence: "Trace de processos e descriptors provando por que EOF e shutdown acontecem." }
  }),

  "linux-network": guide({
    thesis: "Sockets conectam descriptors à network stack; epoll observa transições de readiness, mas o programa ainda precisa drenar buffers e manter estado parcial por conexão.",
    context: [
      "TCP oferece stream ordenado, não mensagens. accept, recv e send retornam conforme filas do kernel e podem bloquear ou produzir progresso parcial.",
      "epoll reduz varredura de descriptors ao registrar interesse no kernel. Edge-triggered exige operações nonblocking até EAGAIN para não perder progresso."
    ],
    flow: ["socket", "bind / listen", "accept queue", "epoll readiness", "recv / parse", "send queue", "TCP/IP"],
    topicNotes: {
      socket: "socket cria endpoint e retorna descriptor. Domain, type e protocol escolhem address family e semântica de transporte.",
      epoll: "epoll mantém interest list e ready list. Readiness significa que uma operação pode progredir agora, não que uma mensagem inteira chegou.",
      TCP: "TCP controla sequência, retransmissão, janela e congestionamento. A aplicação define framing e limites sobre o byte stream.",
      UDP: "UDP preserva datagramas, mas não garante entrega, ordem ou unicidade. Tamanho e endereço do peer acompanham cada operação."
    },
    code: { language: "c", filename: "drain.c", source: `for (;;) {
    ssize_t n = recv(fd, buffer, sizeof buffer, 0);
    if (n > 0) parser_push(&client, buffer, (size_t)n);
    else if (n == 0) { close_client(fd); break; }
    else if (errno == EAGAIN || errno == EWOULDBLOCK) break;
    else if (errno != EINTR) { close_client(fd); break; }
}`, explanation: "No modo edge-triggered, o handler drena o socket até EAGAIN. O parser conserva bytes incompletos entre eventos." },
    mechanics: [{ title: "Ingressar pacote", detail: "NIC/driver entrega frames; kernel processa IP/TCP e coloca payload na receive queue do socket." }, { title: "Marcar readiness", detail: "Mudança relevante adiciona o fd à ready list e acorda a thread que espera em epoll_wait." }, { title: "Drenar", detail: "Aplicação lê até EAGAIN, atualiza parser e aplica limites por conexão." }, { title: "Enviar", detail: "send copia/agenda bytes; kernel segmenta, controla janela e retransmite quando necessário." }],
    invariants: ["Todo fd monitorado está nonblocking quando usado em edge-triggered.", "Parser aceita fragmentação e coalescência arbitrárias.", "Buffers e queues possuem limites contra peers lentos."],
    pitfalls: [{ title: "Uma recv = uma mensagem", detail: "TCP pode dividir ou juntar mensagens; framing é responsabilidade da aplicação." }, { title: "EPOLLOUT permanente", detail: "Monitorar escrita sem dados pendentes causa wakeups constantes." }],
    practice: { prompt: "Construa um echo server epoll com framing por tamanho.", tasks: ["Mantenha estado por conexão.", "Trate partial read/write.", "Aplique limite de frame e backpressure."], evidence: "Teste com frames fragmentados, múltiplos no mesmo recv e cliente lento." }
  }),

  "linux-elf": guide({
    thesis: "ELF organiza código, dados e metadados para linker e loader; symbols e relocations conectam referências que ainda não tinham endereço definitivo.",
    context: [
      "Section headers descrevem a visão de linkedição e podem até ser removidos de um executável. Program headers dizem ao kernel/loader o que mapear e com quais permissões.",
      "O dynamic linker carrega dependências, resolve symbols e aplica relocations. Lazy binding pode adiar parte da resolução até a primeira chamada."
    ],
    flow: ["ELF header", "program headers", "PT_LOAD mappings", "interpreter ld.so", "dependencies", "relocations", "entry point"],
    topicNotes: {
      ELF: "O header identifica classe, endian, machine e offsets das tabelas. Validação precisa checar magic, tamanhos, contagens e limites antes de seguir offsets.",
      "ld.so": "O interpreter mapeado pelo kernel carrega shared objects, aplica regras de search e transfere controle após relocation e inicializadores.",
      symbols: "Symbol table associa nome, binding, visibility, section e valor. Dynamic symbols são o subconjunto relevante ao runtime linking.",
      relocations: "Relocation descreve onde e como ajustar bytes com valor de símbolo, addend e endereço do local. Tipos variam por arquitetura.",
      "ELF header": "e_ident e campos de class/data/machine validam a representação; e_entry e offsets/counts apontam tabelas. Um parser checa cada produto e soma antes de ler.",
      "program headers and segments": "Program headers descrevem PT_LOAD, PT_DYNAMIC, interpreter, TLS e ranges usados no runtime. p_filesz menor que p_memsz produz zero-fill na memória.",
      "sections and symbols": "Sections organizam code, data, relocations e symbols para linker/ferramentas; builds stripped removem nomes não necessários. Não use a section table como único mapa runtime.",
      "PLT and GOT": "GOT armazena addresses e PLT fornece thunks para chamadas dinâmicas conforme o binding. RELRO e resolução eager/lazy mudam quando slots podem ser gravados."
    },
    code: { language: "shell", filename: "inspect-elf.sh", source: `readelf -h app
readelf -l app
readelf -S app
readelf -Ws app
readelf -r app
LD_DEBUG=libs,reloc ./app`, explanation: "Compare program headers com /proc/<pid>/maps e use sections apenas para responder perguntas de linkedição." },
    mechanics: [{ title: "Validar", detail: "Loader confere formato, arquitetura, offsets e política antes de mapear." }, { title: "Mapear", detail: "Cada PT_LOAD cria região alinhada com permissões e zero-fill para a diferença de memsz." }, { title: "Carregar dependências", detail: "ld.so resolve DT_NEEDED segundo path seguro e constrói o namespace de symbols." }, { title: "Relocar/iniciar", detail: "Relocations ajustam referências; constructors executam antes de main e destructors no shutdown normal." }],
    invariants: ["Todos os offsets e tamanhos permanecem dentro do arquivo.", "Permissões finais evitam W+X sempre que possível.", "Resolver symbol respeita binding, visibility e ordem do namespace."],
    pitfalls: [{ title: "Confiar em section names", detail: "Nomes são convenções e input não confiável; parsing usa offsets/tipos validados." }, { title: "Confundir VA e file offset", detail: "Traduza pelo segmento que contém o endereço, considerando p_vaddr e p_offset." }],
    practice: { prompt: "Escreva um ELF inspector read-only.", tasks: ["Valide header e program headers.", "Liste mappings e permissões.", "Resolva uma relocation simples sem executar o arquivo."], evidence: "Saída comparada com readelf e casos truncados rejeitados com erro claro." }
  })
};
