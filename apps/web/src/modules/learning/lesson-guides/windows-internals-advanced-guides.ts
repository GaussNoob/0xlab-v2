import { guide, type GuideMap } from "./types";

export const windowsInternalsAdvancedGuides: GuideMap = {
  "win-architecture": guide({
    thesis: "Windows separa contratos documentados de user mode de serviços privilegiados organizados pelo Executive, Kernel e HAL; managers cooperam sobre objetos, memória, processos, I/O e segurança sem formar uma pilha simples de chamadas 1:1.",
    context: [
      "Executive reúne componentes como Object, Memory, Process/Thread e I/O Managers e Security Reference Monitor. Kernel cuida de scheduling, traps, synchronization e baixo nível; HAL abstrai diferenças de hardware onde aplicável.",
      "Nomes e relações conceituais são estáveis o bastante para estudo, mas estruturas internas, campos e caminhos mudam por build. O curso nunca apresenta offsets ou layouts internos como ABI pública."
    ],
    flow: ["user application", "Win32 / subsystem", "NT boundary", "Executive managers", "Kernel", "HAL / drivers", "hardware"],
    topicNotes: {
      "user mode vs kernel mode": "Aplicações, serviços e subsystems executam grande parte em user mode; entradas controladas pedem trabalho privilegiado. O modo define autoridade da CPU/page tables, não se o código tem nome Microsoft ou terceiro.",
      "Windows Executive": "Executive é o conjunto de serviços de alto nível do kernel que gerencia objects, processes, memory, I/O, cache, configuration e security. Não é um único módulo nem uma API direta de aplicação.",
      "Kernel and HAL": "Kernel fornece dispatcher, scheduling, traps, interrupts e synchronization de baixo nível; HAL encapsula aspectos dependentes da plataforma. Drivers continuam responsáveis por devices e políticas específicas.",
      "system processes": "System, Session Manager, service hosts e outros processos cumprem papéis diferentes durante boot e sessão. Nome/PID isolado não prova legitimidade; análise usa image, signer, parentage, token e comportamento.",
      "Object Manager": "Object Manager fornece namespace, types, reference counting, handles e access checks para muitos objetos kernel. HANDLE é entrada por processo com rights, não endereço do objeto interno.",
      "Memory Manager": "Memory Manager administra address spaces, VAD-like metadata, page tables, sections, working sets e faults. VirtualAlloc declara regiões; frames e residency continuam decisões internas.",
      "Process Manager": "Process/thread management coordena criação, término, IDs, jobs, contexts e integração com scheduler/security. Um process object contém recursos; threads são as entidades executáveis.",
      "I/O Manager": "I/O Manager transforma file/device handles em requests, stacks de drivers e completions. Cache Manager e filesystem participam; uma ReadFile não equivale necessariamente a uma operação física.",
      "Security Reference Monitor": "SRM aplica access checks a tokens, security descriptors, privileges e auditing no nível conceitual. Autenticação, autorização e integrity levels são mecanismos distintos que precisam ser correlacionados.",
      "versioned internals": "EPROCESS, KPROCESS, ETHREAD e outras estruturas são internas e variam entre builds. Símbolos e debugger da versão ajudam observação; aplicações devem usar APIs documentadas, nunca offsets fixos."
    },
    code: { language: "text", filename: "windows-architecture.txt", source: `USER MODE
Application → Win32 / subsystem → ntdll boundary
                              ↓
KERNEL MODE
Executive: Object · Memory · Process/Thread · I/O · Security
                              ↓
Kernel dispatcher / traps → HAL + drivers → hardware`, explanation: "O desenho mostra responsabilidades, não uma cadeia 1:1 para toda API. Algumas operações terminam em user mode; outras atravessam vários managers." },
    mechanics: [{ title: "Adaptar contrato", detail: "Win32/subsystem converte tipos e status antes de uma possível Native API boundary." }, { title: "Capturar e autorizar", detail: "Kernel valida user input, handle rights, token e objeto alvo." }, { title: "Coordenar managers", detail: "Object, memory, process ou I/O services atualizam estado relacionado." }, { title: "Completar", detail: "Scheduler/driver/cache finalizam ou bloqueiam a thread; status retorna e pode ser traduzido." }],
    invariants: ["User pointers e handles são validados antes do uso privilegiado.", "Estruturas internas são sempre rotuladas por build e não são ABI.", "Uma API é atribuída aos managers apenas quando documentação/trace sustenta o caminho."],
    pitfalls: [{ title: "Executive igual kernel inteiro", detail: "Executive é uma camada/conjunto de componentes dentro do kernel-mode Windows, não sinônimo de todo código privilegiado." }, { title: "Diagrama como implementação exata", detail: "Fast paths, caching e mudanças de versão alteram o caminho; o modelo ensina responsabilidades." }],
    practice: { prompt: "Siga criação de processo, page fault e file read por managers.", tasks: ["Marque o contrato de user mode.", "Identifique objetos/rights e manager dominante.", "Liste onde a versão pode mudar detalhes."], evidence: "Três diagramas com observação, fonte, inferência e limite explicitamente separados." }
  }),

  "win-process-anatomy": guide({
    thesis: "A anatomia de um processo Windows conecta o conceito acadêmico de PCB a vários objetos e estruturas: PEB/TEB expõem estado de user mode, enquanto EPROCESS/KPROCESS/ETHREAD/KTHREAD são internals versionados, não uma estrutura pública única chamada PCB.",
    context: [
      "PEB contém process parameters, loader-related state e runtime information usada pelo ambiente do processo; cada thread possui TEB com thread-local information e referência ao PEB. Esses layouts também variam e só campos documentados devem orientar aplicações.",
      "No kernel, processo e thread são representados por estruturas cooperantes que mudam por build. Debuggers com symbols podem inspecioná-las; código de aplicação usa HANDLEs e APIs documentadas."
    ],
    flow: ["process concept", "address space/resources", "PEB + loader/process parameters", "TEB per thread", "versioned kernel objects", "documented observations"],
    topicNotes: {
      "academic PCB vs Windows structures": "PCB é abstração acadêmica para contexto, scheduling, memory e resources de um processo. Windows distribui esses papéis entre process/thread objects e managers; não expõe uma única ABI pública 'PCB'.",
      "PEB and process parameters": "PEB vive no user address space e referencia process parameters, loader state e runtime flags. É útil para entender organização; aplicações preferem GetCommandLine, environment e loader APIs documentadas.",
      "TEB and thread-local state": "Cada thread tem TEB com thread-local storage, exception/runtime information e ligação ao PEB no nível conceitual. TEB não substitui o register context nem a stack; integra essas visões.",
      "loader data and modules": "Loader-related lists/state conectam mapped modules, bases e initialization. Module enumeration é snapshot e loader lock/lifecycle importam; não percorra internals frágeis quando APIs documentadas bastam.",
      "EPROCESS and KPROCESS concept": "EPROCESS agrega a visão executive do processo e contém/relaciona KPROCESS para dispatcher. Campos e offsets variam; somente symbols do build sustentam uma sessão de WinDbg.",
      "ETHREAD and KTHREAD concept": "ETHREAD agrega informações executive da thread e KTHREAD representa estado do dispatcher/scheduler. São estruturas internas versionadas, não layouts para serialization, drivers genéricos ou aplicações."
    },
    code: { language: "text", filename: "windows-process-anatomy.txt", source: `Process
├─ virtual address space + handles + token
├─ PEB
│  ├─ process parameters
│  ├─ loader-related state
│  └─ runtime information
├─ Thread A → TEB → TLS / user runtime state
└─ Thread B → TEB → TLS / user runtime state

Kernel view: EPROCESS/KPROCESS + ETHREAD/KTHREAD (version-specific internals)`, explanation: "O modelo separa estado documentável em user mode de estruturas do kernel que só fazem sentido com versão e symbols correspondentes." },
    mechanics: [{ title: "Criar contêiner", detail: "Process object, address space, handle table e token association formam a base." }, { title: "Preparar ambiente", detail: "Loader/runtime estabelecem PEB, process parameters, modules e initial thread TEB." }, { title: "Executar threads", detail: "Cada thread usa register context, stack e TEB próprios sobre recursos compartilhados." }, { title: "Inspecionar com provenance", detail: "Process Explorer model mostra conceitos; tools reais usam APIs/symbols e registram build." }],
    invariants: ["PEB/TEB não são confundidos com kernel process/thread objects.", "Toda estrutura interna é tratada como versionada.", "Aplicações usam documented API sempre que existe contrato suficiente."],
    pitfalls: [{ title: "Chamar EPROCESS de PCB público", detail: "PCB é conceito; EPROCESS é implementação interna e não concentra sozinho todo o estado relevante." }, { title: "Fixar offsets de tutorial", detail: "Build, architecture e symbols mudam layouts. Um offset antigo pode apontar para campo diferente ou memória inválida." }],
    practice: { prompt: "Anote um processo sintético no Process Explorer do 0xLAB.", tasks: ["Separe process resources de thread contexts.", "Localize PEB/TEB conceituais.", "Classifique cada estrutura como API, user runtime ou internal versioned."], evidence: "Árvore anotada com owner, lifetime, mode, estabilidade do contrato e ferramenta de observação." }
  }),

  "win-loader": guide({
    thesis: "O Windows loader transforma um PE validado em uma imagem executável: mapeia EXE e DLLs, resolve imports, aplica relocations, prepara TLS/runtime e só então transfere a thread ao entry point apropriado.",
    context: [
      "CreateProcess inicia uma cadeia entre kernel/process creation e user-mode loader; o desenho do curso simplifica detalhes versionados. Section characteristics e headers determinam mappings, enquanto ASLR escolhe bases quando a imagem suporta relocation.",
      "Imports apontam DLL/name/ordinal e alimentam IAT; exports publicam endereços/forwarders. TLS callbacks e runtime initialization acontecem antes de main/WinMain, sob regras que tornam loader lock relevante."
    ],
    flow: ["create process", "map executable", "map dependencies", "resolve imports", "apply relocations", "TLS/runtime initialization", "entry point"],
    topicNotes: {
      "process creation handoff": "O sistema cria process/address space e thread inicial em estado de setup, mapeia componentes necessários e entrega controle ao loader/runtime. O caminho exato varia e não é reproduzido como syscall-by-syscall.",
      "map executable image": "Headers e section table orientam o image mapping com SizeOfImage, alignment, zero-fill e protections. File layout não é copiado literalmente para endereços contíguos.",
      "map dependencies": "Import descriptors nomeiam DLLs; search policy e activation/contextual rules encontram modules. Dependency loading é recursivo e reference-counted, com failure paths explícitos.",
      "resolve imports and IAT": "Loader encontra each imported name/ordinal ou forwarder e grava o address no thunk/IAT correspondente. O slot depois participa da chamada indireta e oferece evidência ao analista.",
      "apply relocations": "Quando loaded base difere do preferred ImageBase, base relocation blocks descrevem campos que recebem delta. Imagem sem relocations pode falhar se a base necessária estiver indisponível.",
      "TLS initialization": "PE TLS directory descreve template, index e callbacks. Cada thread recebe TLS conforme runtime; callbacks rodam em lifecycle específico e não equivalem a C++ thread_local em todos os detalhes.",
      "runtime initialization": "CRT prepara globals, security cookie, constructors e argumentos antes de chamar main/WinMain. Entry point do PE geralmente pertence ao runtime, não diretamente à função escrita pelo aluno.",
      "entry point": "AddressOfEntryPoint é RVA para a primeira rotina da image após loader setup. DLL e EXE possuem contratos diferentes; debugger confirma o caminho até main sem assumir equivalência.",
      ASLR: "ASLR escolhe bases variáveis quando DYNAMIC_BASE/relocations e política permitem. Randomização muda endereços, não symbols/RVAs relativos, e não corrige bugs de memory safety."
    },
    code: { language: "text", filename: "windows-loader.txt", source: `CreateProcess
   ↓ create address space / initial thread
map executable image (.text/.rdata/.data/.pdata/.rsrc/.reloc)
   ↓ map dependency DLLs
resolve imports → fill IAT
   ↓ apply base relocations for ASLR
initialize TLS + runtime
   ↓ PE entry point → CRT → main / WinMain`, explanation: "O fluxo é educacional e deixa de fora detalhes específicos de build. Cada etapa pode ser inspecionada no PE próprio e no Process Explorer sintético." },
    mechanics: [{ title: "Validar/mapear", detail: "Headers e ranges são checados, sections recebem backing, zero-fill e protections." }, { title: "Descobrir/resolver", detail: "Dependencies e exports fornecem addresses para import thunks/IAT." }, { title: "Relocar/endurecer", detail: "Delta é aplicado e permissions finais reduzem writable+executable overlap." }, { title: "Inicializar/entrar", detail: "TLS/runtime/constructors preparam o programa antes de seu entry de linguagem." }],
    invariants: ["Cada RVA/directory permanece dentro da image validada.", "Dependency search usa política controlada.", "IAT, TLS e runtime estão prontos antes do código que depende deles."],
    pitfalls: [{ title: "Entry point igual main", detail: "Normalmente CRT entry executa antes e chama main/WinMain depois de inicialização." }, { title: "Loader copia arquivo inteiro", detail: "Image mapping respeita VirtualSize, raw data, alignment e protection; gaps/zero-fill fazem layouts divergir." }],
    practice: { prompt: "Siga o 0xlab-demo.exe do disco ao main.", tasks: ["Mapeie sections e dependencies.", "Escolha uma import e siga até a IAT.", "Registre relocation/TLS/CRT antes do source entry."], evidence: "Timeline com file offset, RVA, loaded VA, module, IAT slot e breakpoint documentado." }
  }),

  "win-investigation": guide({
    thesis: "Investigação Windows combina várias vistas — árvore, threads, modules, handles, memory, token e eventos — porque nenhum nome, import ou região isolada prova comportamento; ferramentas profissionais ampliam o mesmo modelo ensinado pelo 0xLAB.",
    context: [
      "System Informer e Process Explorer mostram snapshots ricos; Process Monitor captura atividade; WinDbg examina contexto e memória. Cada ferramenta possui alcance, privileges, sampling e versão que limitam o que pode concluir.",
      "O laboratório usa processos sintéticos/controlados e rotula seus dados. Em ferramentas reais, trabalhe apenas em sistemas autorizados e preserve timestamp, build, hash e filtros da coleta."
    ],
    flow: ["process tree", "threads + modules", "handles + memory", "token/security", "event timeline", "correlated finding"],
    topicNotes: {
      "System Informer workflow": "Comece pela árvore e metadata, depois threads, modules, handles, memory, token e network. Compare snapshots e valide signer/path/hash; a ferramenta mostra evidência, não atribui intenção automaticamente.",
      "process tree": "Parent/child e timestamps sugerem uma história de criação, mas reparenting, brokers e telemetry gaps limitam causalidade. Correlacione process creation events, command line, token e image provenance.",
      "threads and stacks": "TID, state, CPU, start address e stack ajudam localizar trabalho. Symbols incompletos e frames otimizados limitam nomes; um start address fora de image merece investigação, não verdict isolado.",
      "modules and handles": "Modules conectam mapped images a path/base/signer; handles conectam o processo a files, events, registry keys e outros objects com rights. Snapshot pode mudar enquanto é enumerado.",
      "memory regions": "Classifique image, mapped e private regions por base, size, state, protection e backing. Private executable ou RW→RX é sinal contextual que precisa de provenance, thread e timeline.",
      "tokens and security": "Token mostra user, groups, privileges, integrity e restrictions. Um privilege presente pode estar disabled; acesso efetivo depende de rights, DACL, integrity e contexto de impersonation.",
      "WinDbg user-mode workflow": "Abra o executable/controlado, configure symbols, liste modules, registers, stack, memory e disassembly, então use breakpoints para testar hipótese. Comandos reais são distinguidos das visualizações internas.",
      "Process Monitor and Process Explorer": "Process Monitor é event stream de file/registry/process/thread com filtros; Process Explorer é snapshot/lifecycle de processos. Juntos conectam estado atual a mudanças no tempo, com possíveis gaps."
    },
    code: { language: "text", filename: "investigation-checklist.txt", source: `1  Preserve sample hash, host/build and timestamp
2  Process tree + command line + token
3  Threads: state, start address, stack
4  Modules: path, base, signer, provenance
5  Handles and memory regions
6  File/registry/network event timeline
7  Observation → hypothesis → validation → finding`, explanation: "A ordem reduz conclusões por sinal isolado. O mesmo checklist alimenta o Analyst Mode com snapshots sintéticos." },
    mechanics: [{ title: "Preservar contexto", detail: "Registre build, hash, privileges, filters e instante antes de navegar." }, { title: "Pivotar por identidade", detail: "PID/TID, image, handle, address range e timestamp conectam views sem depender só do nome." }, { title: "Correlacionar", detail: "Árvore, module, region, thread e event precisam contar uma sequência compatível." }, { title: "Documentar limite", detail: "Finding declara evidência ausente, hipótese alternativa e próximo teste." }],
    invariants: ["Toda coleta é autorizada e escopo/processo está identificado.", "PID e addresses são associados ao instante/build correto.", "Nenhuma API, import ou region isolada recebe verdict automático."],
    pitfalls: [{ title: "Process tree como causalidade", detail: "Parentage é uma observação de criação com limitações; brokers e spoofed metadata exigem events adicionais." }, { title: "Stack sem symbols como verdade", detail: "Unwind e names podem ser incompletos; preserve raw addresses/modules e marque incerteza." }],
    practice: { prompt: "Investigue dois snapshots sintéticos, um esperado e um suspeito.", tasks: ["Compare tree/token/modules.", "Correlacione thread start e region provenance.", "Escreva finding com hipótese alternativa."], evidence: "Relatório curto com tabela observed/inferred/unknown e links para cada vista do laboratório." }
  })
};
