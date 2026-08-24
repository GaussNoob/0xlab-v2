import { cyberStudios } from "./cyber-studios";
import { reverseCoreStudios } from "./reverse-studios-core";
import { reverseHookStudios } from "./reverse-studios-hooks";
import { cSnippet, guide, studio, type GuideMap, type ModuleGuide, type TopicStudio } from "./types";

const reverseSecurityStudios = { ...reverseCoreStudios, ...reverseHookStudios, ...cyberStudios };

function safeObservationStudio(topic: string): TopicStudio {
  const minimal = cSnippet("observe.c", `#include <stdio.h>
int main(void) {
    const char *observation = "controlled artifact";
    printf("${topic}: %s\\n", observation);
    return 0;
}`, "Registra uma observação sintética sem abrir, executar ou modificar um processo externo.");
  const applied = cSnippet("correlate.c", `#include <stdio.h>
typedef struct { int unusual; int corroborated; } Evidence;
int main(void) {
    Evidence sample = {1, 1};
    puts(sample.unusual && sample.corroborated
        ? "investigate: correlated evidence"
        : "insufficient evidence");
    return 0;
}`, "O exercício transforma sinais controlados em hipótese somente quando existe corroboração.");
  return studio(minimal, applied, {
    title: "Concluir por um único indicador",
    cause: "Um artefato incomum também pode ter explicação legítima; investigação precisa preservar contexto e alternativas.",
    wrong: cSnippet("single-signal.c", `#include <stdio.h>
int main(void) {
    int unusual = 1;
    if (unusual) puts("verdict: malicious");
    return 0;
}`, "Classifica de forma indevida usando apenas um sinal."),
    corrected: cSnippet("evidence-led.c", `#include <stdio.h>
int main(void) {
    int unusual = 1, provenance_mismatch = 0, behavior_match = 0;
    if (unusual && (provenance_mismatch || behavior_match)) puts("investigate");
    else puts("record and collect more evidence");
    return 0;
}`, "Separa observação, correlação e conclusão para reduzir falsos positivos.")
  });
}

function g(id: keyof typeof reverseSecurityStudios, value: Omit<ModuleGuide, "examplesByTopic">): ModuleGuide {
  const curated = reverseSecurityStudios[id] as Readonly<Record<string, TopicStudio>>;
  const examplesByTopic = Object.fromEntries(
    Object.keys(value.topicNotes).map((topic) => [topic, curated[topic] ?? safeObservationStudio(topic)])
  );
  return guide({ ...value, examplesByTopic });
}

export const reverseSecurityGuides: GuideMap = {
  "re-binary": g("re-binary", {
    thesis: "Engenharia reversa começa com evidência: bytes são decodificados em instruções, instruções formam blocos e referências de dados ajudam a reconstruir comportamento sem inventar intenção.",
    context: [
      "Disassembly é uma interpretação dependente da arquitetura, modo e endereço inicial. Código, dados embutidos e padding podem compartilhar uma section; seguir control flow é mais confiável que decodificar tudo linearmente.",
      "Símbolos e strings são pistas, não provas. O método seguro combina formato do arquivo, cross-references, chamadas, efeitos observados e versões próprias ou explicitamente autorizadas do programa."
    ],
    flow: ["file bytes", "decoder", "instructions", "basic blocks", "CFG", "behavior hypothesis"],
    topicNotes: {
      disassembly: "O decoder consome prefixos, opcode, ModR/M, SIB, displacement e immediate. Uma fronteira errada pode transformar os bytes seguintes em instruções plausíveis, porém falsas.",
      CFG: "Um control-flow graph liga basic blocks por branches, fallthroughs, calls e returns. Indirect branches exigem análise de dados ou observação dinâmica.",
      symbols: "Symbols relacionam nomes, endereços e binding. Builds stripped removem muito contexto, mas imports, exports, unwind info e debug data separado ainda ajudam.",
      strings: "Strings sugerem caminhos de erro, formatos e recursos. Confirme cada uso por xref; bytes imprimíveis podem ser dados sem significado textual.",
      "basic blocks": "Um basic block é uma sequência de instruções com uma entrada e uma saída: sem branch no meio. O CFG liga esses nós; indentação C e a ordem no arquivo não definem o grafo."
    },
    code: { language: "asm", filename: "sum.disasm", source: `0000000000000000 <sum>:
  0: 89 f8          mov eax, edi
  2: 01 f0          add eax, esi
  4: c3             ret

; x86-64 System V: edi=a, esi=b, eax=return`, explanation: "Leia bytes, instrução e ABI juntos. A hipótese 'soma dois inteiros' vem dos efeitos observáveis, não apenas do nome do símbolo." },
    mechanics: [{ title: "Identificar", detail: "Valide formato, arquitetura, entry point, mappings e permissões." }, { title: "Decodificar", detail: "Comece em alvos conhecidos e siga edges válidos para formar blocos." }, { title: "Relacionar", detail: "Use xrefs de código e dados, imports e constantes para dar contexto." }, { title: "Verificar", detail: "Teste hipóteses com debugger, inputs controlados e source próprio quando disponível." }],
    invariants: ["Cada instrução pertence a um mapping executável conhecido.", "Edges do CFG registram origem e evidência.", "Toda afirmação separa observação, inferência e incerteza."],
    pitfalls: [{ title: "Disassembly linear", detail: "Pode entrar em jump tables, dados ou padding; sem seeds e fluxo, a cobertura engana." }, { title: "Dar semântica por nome", detail: "Um símbolo pode ser antigo, enganoso ou uma thunk; valide os efeitos." }],
    practice: { prompt: "Reconstrua o CFG de uma função compilada por você.", tasks: ["Compile com e sem otimização.", "Marque basic blocks e edges.", "Associe cada branch a uma condição no source."], evidence: "CFG anotado, bytes das instruções e uma tabela observação → hipótese → teste." }
  }),

  "re-debug": g("re-debug", {
    thesis: "Debugger é um instrumento para congelar uma transição e inspecionar estado; um breakpoint útil responde a uma hipótese sobre código, registradores, memória e tempo.",
    context: [
      "Breakpoints de software normalmente substituem um byte por uma trap e depois restauram/reexecutam a instrução. Hardware breakpoints usam registradores de debug e podem observar acesso a endereços sem modificar código.",
      "O estado visível inclui registers, flags, stack, mappings e threads. Debug info relaciona endereços otimizados ao source, mas variáveis podem estar movidas, combinadas ou eliminadas."
    ],
    flow: ["event", "trap", "debugger", "thread context", "memory/register evidence", "next hypothesis"],
    topicNotes: {
      debugger: "O debugger coordena eventos do processo e controla threads. Step into/over são políticas construídas sobre traps, breakpoints temporários e informação de símbolos.",
      breakpoints: "Um breakpoint deve ter condição e objetivo. Muitos stops perturbam timing e podem ocultar race conditions; tracepoints ou logging podem ser melhores.",
      registers: "Interprete registers pela ABI e instrução atual. O mesmo RAX pode ser retorno, temporário, parte de uma multiplicação ou simplesmente valor morto.",
      memory: "Examine mapping, tamanho, permissão e ownership antes de interpretar bytes. Watchpoints ajudam a encontrar a primeira escrita, não só o crash posterior.",
      watchpoints: "Hardware watch observa um endereço sem patchar código. Coloque-o no objeto vivo (global/heap do lab ou local antes do ret). Watch em stack morta observa outra função e mente."
    },
    code: { language: "text", filename: "debug-plan.txt", source: `Hypothesis: count becomes negative after parse_record
Breakpoint: parse_record return
Capture: RIP, RSP, RFLAGS, count, input_length
Watchpoint: first write to &count
Expected invariant: 0 <= count && count <= capacity
Stop condition: first violating instruction`, explanation: "Planejar a coleta reduz inspeção aleatória e preserva uma cadeia clara entre hipótese e evidência." },
    mechanics: [{ title: "Parar", detail: "Trap transfere controle e preserva o contexto do thread que gerou o evento." }, { title: "Ler", detail: "Debugger obtém registers, stack e bytes via interfaces do sistema." }, { title: "Interpretar", detail: "Símbolos, unwind e ABI transformam endereços em frames e variáveis aproximadas." }, { title: "Continuar", detail: "Breakpoints são restaurados, sinais/exceções são tratados conforme política e threads retomam." }],
    invariants: ["O endereço do breakpoint corresponde ao build carregado.", "A inspeção preserva largura e endianness dos dados.", "A hipótese define o que faria o experimento terminar."],
    pitfalls: [{ title: "Confiar cegamente no source view", detail: "Otimização reordena e elimina operações; confira o disassembly e os ranges de debug." }, { title: "Alterar estado sem registrar", detail: "Editar RIP ou memória muda o experimento; documente para não tratar resultado artificial como execução natural." }],
    practice: { prompt: "Encontre a primeira violação em um programa próprio com bug.", tasks: ["Formule um invariant.", "Use breakpoint e watchpoint.", "Explique a instrução culpada pela ABI e pelos operandos."], evidence: "Log reproduzível do stop, snapshot mínimo e correção validada por teste." }
  }),

  "re-formats": g("re-formats", {
    thesis: "PE e ELF são contratos entre linker e loader: headers descrevem como bytes do arquivo viram regiões virtuais, símbolos resolvidos e um ponto inicial executável.",
    context: [
      "File layout e memory image não são idênticos. Sections ajudam linking e inspeção; segments/directories orientam mapping e serviços do loader. RVA, VA e file offset precisam ser convertidos pelo intervalo correto.",
      "Imports e relocations permitem compor módulos sem endereços finais fixos. Toda ferramenta de análise deve validar overflow, sobreposição e bounds antes de seguir offsets controlados pelo arquivo."
    ],
    flow: ["headers", "sections/segments", "virtual mappings", "imports", "relocations", "entry point"],
    topicNotes: {
      PE: "PE combina DOS header/stub, assinatura PE, COFF header, optional header, section table e data directories. Optional não significa dispensável para imagens executáveis.",
      ELF: "ELF header aponta program e section headers. O loader usa principalmente program headers PT_LOAD; sections atendem linker e ferramentas.",
      imports: "Import tables/DT_NEEDED declaram dependências e symbols. O loader localiza módulos, resolve endereços e preenche IAT/GOT/PLT conforme plataforma.",
      relocations: "Relocations descrevem onde e como ajustar referências quando base ou symbol muda. Tipo de relocation determina cálculo, largura e overflow permitido.",
      "IAT / GOT": "IAT no PE e GOT/PLT no ELF são tabelas de ponteiros que o loader preenche. No laboratório, um slot estático neste binário é o stand-in honesto: redirecione, chame o original, restaure. Não edite a IAT de outro processo.",
      "PE vs ELF": "PE e ELF resolvem problemas semelhantes com contratos diferentes: PE organiza data directories, imports/exports e RVAs; ELF distingue program headers, dynamic tags e symbol tables. Compare responsabilidades, não nomes como se fossem equivalentes exatos.",
      "loader mappings": "O loader projeta ranges do arquivo em páginas virtuais, completa zero-fill, aplica relocations e resolve dependências antes do entry point. Permissions finais, backing e alignment explicam por que file layout e memory layout divergem."
    },
    code: { language: "text", filename: "address-translation.txt", source: `PE:
VA  = ImageBase + RVA
FOA = PointerToRawData + (RVA - Section.VirtualAddress)

ELF PT_LOAD:
VA  = load_bias + p_vaddr
FOA = p_offset + (VA - load_bias - p_vaddr)`, explanation: "A conversão só é válida se o endereço estiver dentro do intervalo do section/segment escolhido e se todos os cálculos forem bounds-checked." },
    mechanics: [{ title: "Validar header", detail: "Magic, arquitetura, contagens, offsets e tamanhos são checados antes de indexar." }, { title: "Mapear", detail: "Faixas de arquivo são projetadas em VAs alinhados com zero-fill e permissões." }, { title: "Resolver", detail: "Dependências e símbolos alimentam slots de chamada/endereço." }, { title: "Relocar", detail: "O loader aplica deltas/tipos e então endurece permissões finais." }],
    invariants: ["Cada intervalo está contido no arquivo ou no image size declarado.", "Traduções usam a section/segment que realmente contém o endereço.", "Parsing nunca executa constructors ou código do arquivo analisado."],
    pitfalls: [{ title: "Somar offsets sem overflow check", detail: "Arquivos malformados exploram wraparound; use aritmética verificada." }, { title: "Executar para inspecionar", detail: "Um parser read-only é suficiente e reduz risco; use sandbox apenas quando observação dinâmica for necessária e autorizada." }],
    practice: { prompt: "Implemente um inspetor unificado PE/ELF read-only.", tasks: ["Valide headers e ranges.", "Liste mappings e permissões.", "Traduza três RVA/VA para offsets e explique falhas."], evidence: "Corpus válido/truncado, comparação com ferramentas oficiais e zero acesso fora dos bounds." }
  }),

  "re-c-recovery": g("re-c-recovery", {
    thesis: "Reconstruir C a partir do assembly é um exercício de ABI e efeitos, não de pretty-print: argumentos, locals, structs e retornos são hipóteses que o listing e o debugger do próprio binário confirmam ou refutam.",
    context: [
      "A calling convention decide onde estão os primeiros inteiros e floats. Locals em -O0 ocupam slots; em -O2 somem. Structs viram offsets e padding. O optimizer apaga nomes, não as obrigações da ABI nas call sites.",
      "O gabarito é o source que a plataforma compilou. Decompiler e 'C recuperado' são modelos para confrontar com esse gabarito — nunca um substituto para source de terceiros."
    ],
    flow: ["ABI registers", "stack slots", "field offsets", "return width", "optimizer leftovers", "source gabarito"],
    topicNotes: {
      "calling convention": "System V usa RDI, RSI, RDX, RCX, R8, R9; Windows x64 usa RCX, RDX, R8, R9 mais shadow space. Floats viajam em XMM. Trocar a ABI na reconstrução troca os parâmetros silenciosamente.",
      "stack locals": "Em -O0, temporários aparecem relativos a RBP/RSP. Canary, alinhamento e FPO mudam offsets. Copiar [rbp-0x20] de outro tutorial é o erro clássico; meça este listing.",
      "reconstructing structs": "Loads [reg+disp] sugerem campos. offsetof e sizeof no lab fecham a hipótese. Padding entre float e int é tão real quanto o nome do campo no source.",
      "return ABI": "Inteiro/pointer em RAX; structs podem usar hidden pointer. Se o decompiler marca void mas o caller lê EAX, a assinatura reconstruída está errada.",
      "compiler leftovers": "Inlining, DCE e CSE apagam variáveis de debug. O C recuperado em -O2 descreve efeitos observáveis, não o arquivo original linha a linha."
    },
    code: { language: "c", filename: "recover-abi.c", source: `int add3(int a, int b, int c) {
    int t = a + b;
    return t + c;
}

/* -O0: t no stack; -O2: talvez só lea/add em EAX.
 * System V: EDI,ESI,EDX → EAX. Confira no Compiler Explorer do lab. */`, explanation: "Anote a ABI, o -O e o efeito. A local t é hipótese de debug, não um fato do binário de release." },
    mechanics: [{ title: "Fixar a ABI", detail: "Windows x64 ou System V, largura e float vs int, antes de nomear parâmetros." }, { title: "Seguir a call site", detail: "Quem coloca os args e quem lê o retorno define a assinatura mais do que o prólogo sozinho." }, { title: "Medir offsets", detail: "Disp na memória vira campo só depois de fechar sizeof/padding neste compilador." }, { title: "Confrontar o gabarito", detail: "Abra o source da plataforma depois da hipótese; anote o que o optimizer apagou." }],
    invariants: ["Toda reconstrução declara ABI, -O e hash do binário.", "Nomes de locais são hipóteses até existir debug info deste build.", "O exercício usa somente artefatos compilados pelo laboratório."],
    pitfalls: [{ title: "Acreditar no decompiler como source", detail: "O pretty-print inventa tipos e void. Bytes, flags e o caller mandam mais." }, { title: "Misturar frames de -O0 e -O2", detail: "São programas diferentes. Compare sempre o mesmo artefato." }],
    practice: { prompt: "Recupere add3 compilado por você em -O0 e -O2.", tasks: ["Anote registradores de entrada e EAX de saída.", "Marque o slot de t em -O0 e o que resta em -O2.", "Escreva um C mínimo que reproduz o efeito e compare com o gabarito."], evidence: "Dois listings, tabela arg→register e o diff do que o optimizer removeu." }
  }),

  "re-hooks": g("re-hooks", {
    thesis: "Hook educacional é redirecionar uma função deste processo, registrar argumentos e devolver o controle ao original. Function pointer, IAT, trampoline e detour são o mesmo fluxo com superfícies diferentes — nunca um injector para PID arbitrário.",
    context: [
      "O stand-in honesto da IAT é um slot estático neste binário. Trampoline de verdade guarda bytes do prólogo; no laboratório o equivalente seguro é salvar o ponteiro original e restaurá-lo. JMP rel32 aparece como diagrama de encoding, não como patch em .text alheio.",
      "Telemetria prova o A/B: baseline, hook, restore. Mini Anti-Cheat e Mini EDR do lab podem marcar slot ≠ expected. BattlEye, EAC e Vanguard não são alvos."
    ],
    flow: ["original fn", "install hook", "logger", "call original", "restore", "telemetry"],
    topicNotes: {
      "function pointer hook": "Um typedef e um ponteiro global. install troca o slot para o wrapper; o wrapper loga e chama o original. É o mesmo padrão de lab_hook.cpp no Hook Lab, visível em C puro.",
      "IAT hook": "IAT/GOT são tabelas de ponteiros preenchidas pelo loader. Aqui a tabela tem um slot. Escrever a IAT de outro processo com WriteProcessMemory está fora do contrato da aula.",
      trampoline: "Guardar o original para conseguir chamá-lo depois do redirecionamento. Sem backup do prólogo (ou do ponteiro), restore vira chute e o lab game quebra.",
      "prologue detour": "Detour exige instruções inteiras no prólogo. Cortar no meio do ModR/M explode o decoder. O laboratório prefere o wrapper por ponteiro a memcpy em .text.",
      "restore and telemetry": "Desinstalar o hook e repetir a chamada prova causalidade. Eventos hook_installed/hook_restored alimentam o detector fictício da plataforma."
    },
    code: { language: "c", filename: "lab_hook.c", source: `#include <stdio.h>

typedef int (*DamageFn)(int health, int amount);

int original_damage(int health, int amount) {
    return health - amount;
}

int hooked_damage(int health, int amount) {
    printf("ApplyDamage %d %d\\n", health, amount);
    return original_damage(health, amount);
}

static DamageFn apply_damage = original_damage;

void install_lab_hook(void) { apply_damage = hooked_damage; }
void restore_lab_hook(void) { apply_damage = original_damage; }

int main(void) {
    install_lab_hook();
    printf("%d\\n", apply_damage(10, 3));
    restore_lab_hook();
    printf("%d\\n", apply_damage(10, 3));
    return 0;
}`, explanation: "Original → hook → logger → original, depois restore. O slot vive neste executável; abra o Hook Lab para o mesmo fluxo no Arena." },
    mechanics: [{ title: "Nomear o alvo", detail: "Só funções deste binário ou do Arena Lab. Sem símbolo/RVA próprios não há experimento." }, { title: "Preservar o original", detail: "Ponteiro salvo ou trampoline. Wrapper que engole a função quebra o estado." }, { title: "Registrar", detail: "Log de argumentos e retorno no próprio processo, sem exfiltração." }, { title: "Restaurar", detail: "Volte o slot e compare com o baseline. Telemetria fecha o ciclo." }],
    invariants: ["O hook não aceita PID arbitrário.", "O original permanece chamável.", "Restore e log fazem parte da evidência, não são opcionais."],
    pitfalls: [{ title: "Injector genérico", detail: "Loader que recebe PID e path de DLL sai do laboratório e da autorização da plataforma." }, { title: "Patch permanente", detail: "Sem restore você não sabe se o comportamento veio do hook." }],
    practice: { prompt: "Instale, registre e restaure o hook de ApplyDamage no laboratório.", tasks: ["Capture o log de uma chamada.", "Chame o original através do wrapper e anote health.", "Restaure e mostre que o logger silencia."], evidence: "Diagrama Original→Hook→Logger→Original, dois prints (hooked/restored) e a nota de que o processo é o da plataforma." }
  }),

  "re-graphics": g("re-graphics", {
    thesis: "Uma aplicação gráfica própria pode ser compreendida como uma sequência observável: atualizar estado, registrar comandos, submeter trabalho, apresentar uma imagem e sincronizar recursos.",
    context: [
      "Render loops não são todos iguais: jogos, editores e UIs desacoplam simulação e apresentação de modos diferentes. Frame capture organiza API calls em draws e relaciona cada draw a pipeline e resources.",
      "A análise permanece educacional e autorizada. O objetivo é explicar arquitetura e diagnosticar programas próprios, não interferir em software de terceiros ou contornar proteções."
    ],
    flow: ["input/update", "camera/transforms", "record commands", "draw calls", "present", "frame capture"],
    topicNotes: {
      "render loop": "O loop coleta eventos, avança simulação, prepara estado visível, grava/submete comandos e apresenta. Fixed timestep evita vincular física ao FPS.",
      swapchain: "A swapchain possui imagens apresentáveis negociadas com a janela/compositor. Acquire, render e present precisam respeitar ownership e sincronização.",
      shaders: "Shaders compilados e seus bindings revelam como vertices, uniforms, textures e targets produzem pixels. Reflection ajuda a mapear slots sem inferir por tentativa.",
      camera: "A câmera normalmente é view matrix, projeção e parâmetros. Em memória pode aparecer transposta ou combinada; confirme pela convenção matemática do renderer."
    },
    code: { language: "cpp", filename: "render-loop.cpp", source: `while (running) {
    poll_events();
    accumulator += clock.tick();
    while (accumulator >= fixed_dt) {
        simulate(fixed_dt);
        accumulator -= fixed_dt;
    }
    Frame frame = renderer.begin_frame();
    renderer.draw_scene(frame, camera);
    renderer.draw_ui(frame);
    renderer.present(frame);
}`, explanation: "Instrumente cada fase e dê nomes aos passes/draws. Um capture então mostra intenção ao lado das chamadas de API." },
    mechanics: [{ title: "Capturar", detail: "Ferramenta intercepta ou recebe eventos da API no próprio programa e serializa comandos/resources." }, { title: "Agrupar", detail: "Markers e passes organizam clears, bindings, draws, dispatches e present." }, { title: "Inspecionar", detail: "Selecione draw para ver buffers, pipeline, shaders, textures e attachments." }, { title: "Reproduzir", detail: "A ferramenta reconstitui o estado necessário para observar estágios e outputs intermediários." }],
    invariants: ["Captura pertence a um programa e workload autorizados.", "Resources são interpretados pelo formato/stride declarado.", "Matrizes registram ordem, handedness e layout row/column-major."],
    pitfalls: [{ title: "Tratar API calls como intenção", detail: "Uma chamada pode ser redundante ou indireta; markers, dados e output completam a história." }, { title: "Ignorar frames in flight", detail: "O recurso observado pode pertencer a outro frame se sincronização e índices não forem seguidos." }],
    practice: { prompt: "Anote um frame do renderer educacional.", tasks: ["Nomeie os passes.", "Escolha um draw e decodifique vertex/index buffers.", "Siga MVP e shader até o pixel final."], evidence: "Linha do tempo com estado do draw, screenshots por estágio e hipótese de custo medida." }
  }),

  "sec-model": g("sec-model", {
    thesis: "Threat modeling conecta arquitetura a decisões: identifique assets, trust boundaries, capacidades do adversário e controles verificáveis antes de escolher ferramentas.",
    context: [
      "Attack surface inclui toda entrada, parser, dependência, credencial e canal administrativo. Um diagrama de fluxo de dados mostra onde confiança muda e onde validação ou autorização é obrigatória.",
      "Risco combina plausibilidade e impacto dentro de um contexto. O modelo deve produzir casos testáveis e prioridades, não uma lista abstrata de ameaças sem owners."
    ],
    flow: ["assets", "data flows", "trust boundaries", "abuse cases", "controls", "verification"],
    topicNotes: {
      "threat model": "Defina escopo, assets, atores, entradas e suposições. Revise quando arquitetura ou dependências mudarem.",
      "attack surface": "Enumere endpoints, parsers, formatos, plugins, arquivos e operações privilegiadas; remova caminhos desnecessários antes de protegê-los.",
      trust: "Trust é uma decisão contextual, não atributo permanente. Autenticação, origem ou processo local não substituem validação e least privilege.",
      risk: "Priorize pela combinação de impacto, exposição, explorabilidade e detectabilidade, registrando incerteza e critérios de aceite."
    },
    code: { language: "text", filename: "threat-model.md", source: `FLOW: client bytes -> protocol parser -> command dispatcher -> file service
ASSET: files inside workspace
BOUNDARY: network -> parser; user request -> filesystem
ABUSE: path escapes workspace through normalization mismatch
CONTROL: canonicalize once; verify descendant path; deny links/reparse points
EVIDENCE: property tests + audit event on rejection`, explanation: "Cada ameaça se liga a um fluxo concreto, um controle e uma forma de provar que o controle funciona." },
    mechanics: [{ title: "Decompor", detail: "Desenhe processos, stores, fluxos e boundaries no escopo." }, { title: "Enumerar", detail: "Para cada boundary, pergunte como dados, identidade e recursos podem ser abusados." }, { title: "Tratar", detail: "Evite, reduza, detecte ou aceite risco com owner e prazo explícitos." }, { title: "Verificar", detail: "Transforme controles em testes, configurações inspecionáveis e telemetria." }],
    invariants: ["Todo asset crítico possui owner e fluxo conhecido.", "Toda mudança de confiança possui validação e autorização explícitas.", "Risco aceito registra premissas e data de revisão."],
    pitfalls: [{ title: "Checklist sem arquitetura", detail: "Controles genéricos não mostram onde aplicar nem qual ameaça mitigam." }, { title: "Modelar só atacante externo", detail: "Dependências comprometidas, arquivos locais e erros operacionais também cruzam boundaries." }],
    practice: { prompt: "Modele a superfície do servidor de laboratório.", tasks: ["Desenhe fluxos e assets.", "Crie cinco abuse cases.", "Associe controle, teste e telemetria a cada um."], evidence: "Modelo versionado e duas descobertas reproduzidas em ambiente isolado." }
  }),

  "sec-memory": g("sec-memory", {
    thesis: "Falhas de memória quebram as propriedades espaciais ou temporais do programa; exploração não é necessária para aprender a diagnosticar causa e validar defesa em laboratório isolado.",
    context: [
      "Overflow, out-of-bounds e use-after-free mudam dados que não pertencem à operação. O efeito depende de layout e timing, por isso reproduções mínimas com sanitizers são mais úteis que sintomas distantes.",
      "ASLR, CFI, canaries e páginas NX elevam o custo de transformar corrupção em controle. Linguagens memory-safe, ownership e APIs bounded eliminam classes inteiras mais cedo."
    ],
    flow: ["unsafe primitive", "bounds/lifetime violation", "corrupted state", "detector", "root cause", "regression"],
    topicNotes: {
      "unsafe C APIs": "strcpy, gets, sprintf e scanf(\"%s\") transferem o bound para o caller. O perigo não é a libc existir — é o destino não declarar capacidade. O laboratório troca cada API unbounded pela irmã que recebe cap.",
      overflow: "Buffer overflow ocorre quando índice ou comprimento excede o objeto. Cheque também multiplicações e somas usadas para calcular a alocação.",
      UAF: "UAF separa desalocação do acesso posterior. Quarantine de sanitizer aumenta chance de detectar antes que o endereço seja reutilizado silenciosamente.",
      "integer bounds": "nmemb*size e offset+len wrapeiam. O predicado seguro compara contra cap com subtração, nunca com uma soma que já sofreu wrap. ASan encontra o overflow espacial que o wrap escondeu no malloc.",
      ASLR: "ASLR depende de entropia e relocabilidade e deve ser combinado a não-execução e integridade de control flow. Vazamentos de endereço reduzem seu valor.",
      CFI: "Control-Flow Integrity restringe destinos indiretos a conjuntos compatíveis derivados do programa. Não impede corrupção de dados nem todos os desvios válidos."
    },
    code: { language: "cpp", filename: "owned-buffer.cpp", source: `class Buffer {
public:
    explicit Buffer(std::size_t size) : bytes_(size) {}

    std::span<std::byte> slice(std::size_t offset, std::size_t count) {
        if (offset > bytes_.size() || count > bytes_.size() - offset)
            throw std::out_of_range("slice");
        return {bytes_.data() + offset, count};
    }
private:
    std::vector<std::byte> bytes_;
};`, explanation: "Ownership RAII e span mantêm lifetime e tamanho próximos da operação. A checagem subtrativa evita overflow aritmético." },
    mechanics: [{ title: "Reproduzir", detail: "Reduza input e execução até o sanitizer apontar a primeira operação inválida." }, { title: "Classificar", detail: "Separe spatial, temporal, uninitialized e integer-derived memory errors." }, { title: "Corrigir", detail: "Mude contrato, ownership ou representação, não apenas o layout que mascarou o bug." }, { title: "Endurecer", detail: "Ative mitigações e testes que comprovem propriedades do binário e runtime." }],
    invariants: ["Cada acesso cabe no objeto vivo.", "Comprimentos derivados de input passam por aritmética verificada.", "Build de produção mantém mitigações compatíveis com o threat model."],
    pitfalls: [{ title: "Corrigir adicionando margem", detail: "Um buffer maior só desloca o limite se o contrato continuar incorreto." }, { title: "Usar ASLR como correção", detail: "Randomização não restaura bounds ou lifetime; corrija a operação inválida." }],
    practice: { prompt: "Diagnostique duas falhas deliberadas no sandbox.", tasks: ["Capture ASan/UBSan ou PageHeap equivalente.", "Classifique root cause.", "Implemente correção estrutural e teste de regressão."], evidence: "Antes/depois com stack trace, invariant corrigido e propriedades de hardening do binário." }
  }),

  "sec-protocol": g("sec-protocol", {
    thesis: "Input de rede é um programa para o parser; segurança vem de gramática inequívoca, trabalho limitado, estado autenticado e testes gerados continuamente.",
    context: [
      "Fuzzing encontra crashes, hangs e invariantes quebrados ao explorar o espaço de inputs. Um harness bom isola a unidade, reinicializa estado e não depende de rede ou relógio quando isso não é o alvo.",
      "DoS pode explorar tamanho, compressão, recursão, regex, filas ou estados lentos. Autenticação prova uma identidade segundo um método; autorização decide a operação permitida naquele recurso."
    ],
    flow: ["bytes", "bounded grammar", "authenticated principal", "authorization", "resource budget", "result"],
    topicNotes: {
      fuzzing: "Combine coverage-guided fuzzing, dictionaries e corpus de formatos reais. Minimize crashes e preserve cada caso como regressão.",
      parsing: "Parse uma vez para uma representação canônica. Valide encoding, duplicatas, ranges, nesting e trailing bytes conforme o contrato.",
      DoS: "Defina budgets de bytes, objetos, profundidade, CPU, concorrência e tempo. Backpressure impede que fila interna apenas mova o gargalo.",
      auth: "Evite confundir autenticação, sessão e autorização. Toda ação sensível vincula principal, recurso, operação e contexto anti-replay."
    },
    code: { language: "cpp", filename: "fuzz-parser.cpp", source: `extern "C" int LLVMFuzzerTestOneInput(const uint8_t *data, size_t size) {
    Parser parser{Limits{
        .max_frame = 64 * 1024,
        .max_depth = 16,
        .max_fields = 256
    }};
    auto result = parser.parse({data, size});
    if (result.ok()) assert(result.consumed <= size);
    return 0;
}`, explanation: "O harness é determinístico, limitado e contém um oráculo. Execute com sanitizers para transformar UB e corrupções em achados precisos." },
    mechanics: [{ title: "Gerar", detail: "Mutador combina corpus e feedback de cobertura para alcançar novos edges." }, { title: "Executar", detail: "Harness reinicia estado e aplica limites de tempo/memória." }, { title: "Detectar", detail: "Sanitizers, asserts e timeouts funcionam como oráculos." }, { title: "Minimizar", detail: "O input é reduzido preservando a falha e entra na suíte de regressão." }],
    invariants: ["Parser termina dentro do budget para qualquer input.", "Mensagem aceita possui representação canônica única.", "Autorização é verificada no servidor para cada ação sensível."],
    pitfalls: [{ title: "Fuzz endpoint inteiro primeiro", detail: "Muito ruído e baixa velocidade; comece na função pura de parsing e depois suba as camadas." }, { title: "Rate limit sem limite interno", detail: "Poucas requisições ainda podem ser gigantes ou algorítmicas; limite trabalho por operação." }],
    practice: { prompt: "Crie um fuzz target para o protocolo educacional.", tasks: ["Declare propriedades e budgets.", "Rode com sanitizer e minimize um achado.", "Adicione autenticação e teste replay/authorization."], evidence: "Corpus, crash minimizado ou cobertura alcançada, regressão e métricas de budget." }
  }),

  "sec-hardening": g("sec-hardening", {
    thesis: "Hardening é defesa em profundidade mensurável: propriedades no source e no binário, privilégio mínimo no runtime e telemetria capaz de confirmar ou contestar o modelo de ameaça.",
    context: [
      "Flags de compiler/linker habilitam canaries, CFI, PIE, RELRO, CFG e outras proteções conforme plataforma. Verifique o artefato final, pois uma dependência ou opção de link pode reduzir a cobertura.",
      "Sandbox limita syscalls, filesystem, registry, network e objetos acessíveis. Observabilidade deve registrar decisões relevantes com integridade, retenção e privacidade adequadas."
    ],
    flow: ["secure source", "hardened build", "signed artifact", "least-privilege sandbox", "telemetry", "response"],
    topicNotes: {
      hardening: "Use warnings, sanitizers em testes, stack protection, PIE/ASLR, NX, RELRO/CFG/CFI e dependências atualizadas de acordo com toolchain e threat model.",
      sandbox: "Comece pelo conjunto mínimo de recursos. Separe parsing arriscado em processo menos privilegiado e use canais estreitos com mensagens validadas.",
      telemetry: "Eventos úteis registram quem, o quê, resultado e correlação sem secrets. Métricas detectam desvio; traces explicam caminho; logs preservam decisão.",
      response: "Resposta contém, coleta evidência, remove causa, restaura serviço e aprende. Playbooks definem autoridade, comunicação e critérios antes do incidente."
    },
    code: { language: "text", filename: "release-gates.yml", source: `build:
  warnings_as_errors: true
  sanitizer_tests: [address, undefined]
  binary_checks: [pie, nx, stack_protector, control_flow]
runtime:
  identity: dedicated-unprivileged
  filesystem: workspace-only
  network: deny-by-default
evidence:
  audit_rejections: true
  redact_secrets: true`, explanation: "Transforme a política em gates automatizados e inspeção do artefato, não apenas documentação." },
    mechanics: [{ title: "Prevenir", detail: "Remova superfície, aplique linguagem/API segura e configure build defensivo." }, { title: "Conter", detail: "Isolamento e least privilege limitam alcance de uma falha." }, { title: "Detectar", detail: "Eventos e alertas observam violações de invariant com baixo ruído." }, { title: "Responder", detail: "Playbook preserva evidência, recupera com segurança e alimenta correções permanentes." }],
    invariants: ["O artefato implantado é o mesmo que passou pelos gates.", "A identidade do processo não possui capacidade desnecessária.", "Telemetria sensível tem controle de acesso, retenção e redação."],
    pitfalls: [{ title: "Hardening por checkbox", detail: "Uma flag pode não se aplicar ao binário; verifique headers, mappings e runtime." }, { title: "Sandbox depois do deploy", detail: "Aplicação que pressupõe acesso amplo torna redução dolorosa; projete capabilities desde o início." }],
    practice: { prompt: "Produza um perfil de hardening para um serviço do laboratório.", tasks: ["Inspecione source, binary e runtime.", "Negue um recurso e registre a falha esperada.", "Simule um evento e execute o playbook."], evidence: "Relatório automatizado, perfil mínimo e timeline do exercício com melhoria registrada." }
  })
};
