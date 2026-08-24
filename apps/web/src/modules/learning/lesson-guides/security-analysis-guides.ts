import { guide, snippet, type GuideMap, type ModuleGuide } from "./types";

function sevenPart(
  mechanism: string,
  operation: string,
  abuse: string,
  artifacts: string,
  tools: string,
  model: string,
  exercise: string
): string {
  return `1. Mecanismo legítimo: ${mechanism} 2. Funcionamento: ${operation} 3. Abuso observado: ${abuse} 4. Artefatos: ${artifacts} 5. Ferramentas: ${tools} 6. Modelo educacional seguro: ${model} 7. Exercício de detecção/análise: ${exercise}`;
}

interface DefensiveGuideInput {
  readonly thesis: string;
  readonly context: readonly [string, string];
  readonly flow: readonly string[];
  readonly topicNotes: Readonly<Record<string, string>>;
  readonly codeSource: string;
  readonly prompt: string;
}

function defensiveGuide(input: DefensiveGuideInput): ModuleGuide {
  return guide({
    thesis: input.thesis,
    context: input.context,
    flow: input.flow,
    topicNotes: input.topicNotes,
    code: snippet("text", "artifact-model.txt", input.codeSource, "O modelo contém somente estados, artefatos e perguntas de investigação; não executa nem implementa a técnica descrita."),
    mechanics: [
      { title: "Partir do mecanismo", detail: "Recupere o contrato legítimo de processo, thread, loader, import, syscall ou persistence antes de discutir abuso." },
      { title: "Modelar a mudança", detail: "Represente somente a transição de estado relevante em objetos e snapshots sintéticos do 0xLAB." },
      { title: "Coletar artefatos", detail: "Cruze process, thread, image, memory, file, registry e network telemetry conforme o caso." },
      { title: "Investigar", detail: "Teste explicações legítimas e suspeitas, produza finding limitado e proponha detecção com contexto." }
    ],
    invariants: [
      "Nenhum exercício abre, altera, suspende ou injeta conteúdo em processo arbitrário ou externo ao laboratório.",
      "Direct syscalls, loaders, hooks e persistence aparecem apenas como conceito, artefato e detecção.",
      "Todo sinal termina em investigação defensiva e inclui pelo menos uma explicação legítima alternativa."
    ],
    pitfalls: [
      { title: "Memorizar nome da técnica", detail: "O nome não explica qual primitive foi usada nem quais evidências seriam produzidas; reconstrua a sequência do sistema." },
      { title: "Assinar um único indicador", detail: "Ferramentas legítimas compartilham primitives; correlacione proveniência, sequência, permissions e comportamento." }
    ],
    practice: {
      prompt: input.prompt,
      tasks: ["Identifique o mecanismo legítimo e seus invariants.", "Marque artefatos em duas visões independentes.", "Escreva hipótese, alternativa e consulta defensiva conceitual."],
      evidence: "Diagrama antes/depois, timeline sintética, finding com confiança e proposta de detecção sem código ofensivo."
    }
  });
}

export const securityAnalysisGuides: GuideMap = {
  "sres-malware-mechanisms": defensiveGuide({
    thesis: "Técnicas associadas a malware tornam-se compreensíveis quando cada uma é decomposta na primitive legítima de processos, threads e memória, nos estados alterados e nos artefatos que permitem investigação defensiva.",
    context: [
      "As aulas usam diagramas, snapshots e timelines sintéticas. Não há VirtualAllocEx/WriteProcessMemory, hijacking, APC injection, hollowing ou parentage spoofing operacional contra processos reais.",
      "Um artefato incomum pode surgir de debugger, profiler, runtime, updater ou software de acessibilidade. A conclusão depende da correlação entre provenance, protection, thread state, process relation e tempo."
    ],
    flow: ["legitimate primitive", "state transition", "possible abuse", "observable artifacts", "analysis tool view", "safe model", "detection exercise"],
    topicNotes: {
      "process injection artifacts": sevenPart("alocação, proteção e threads dentro de address spaces isolados.", "uma região pertence a um processo e possui backing, permissions e provenance.", "software pode combinar primitives cross-process para introduzir execução não pertencente à imagem esperada, sem que o curso reproduza a operação.", "região privada executável, protection transition e thread relacionada.", "Process Explorer/System Informer conceitual, timeline e memory map do lab.", "dois address spaces sintéticos com uma região nova apenas como dado.", "correlacionar region type, creator, start address e módulos conhecidos."),
      "DLL injection artifacts": sevenPart("o loader mapeia DLLs controladas para oferecer módulos e plugins.", "LoadLibrary resolve path, mapeia PE, dependências e executa inicialização conforme contrato.", "um actor pode provocar carregamento inesperado em outro contexto; nenhuma chamada remota é implementada.", "module load, path/signer incomum, loader timeline e thread provenance.", "module view, image-load telemetry e PE Explorer interno.", "lista de módulos antes/depois de um plugin benigno simulado.", "separar plugin esperado de módulo sem provenance confiável."),
      "remote-thread indicators": sevenPart("processos criam threads próprias com start routine e stack.", "o scheduler torna a nova thread elegível usando seu contexto inicial.", "criação cross-process pode apontar execução a região inesperada; a aula só observa snapshots.", "creator/target relation, start address, stack e região de código.", "thread list, event timeline e memory map sintético.", "evento fictício de thread com start dentro ou fora de módulo.", "classificar o endereço por backing e buscar corroboração temporal."),
      "thread hijacking indicators": sevenPart("debuggers autorizados suspendem threads e leem/escrevem contexto para diagnóstico.", "RIP, RSP e registers representam o ponto de retomada enquanto o scheduler conserva o estado.", "contexto pode ser redirecionado de modo abusivo; não há suspensão ou alteração real no lab.", "suspend/resume incomum, RIP fora de módulos, stack incoerente e protection history.", "context viewer e scheduler model internos, debugger real apenas em binário próprio.", "máquina de estados artificial Running→Suspended→Context inspected→Unexpected→Resume.", "explicar por que RIP/RSP e mapping sustentam ou enfraquecem a hipótese."),
      "APC-related execution": sevenPart("APCs e callbacks entregam trabalho assíncrono a threads sob condições definidas.", "itens ficam enfileirados e são despachados quando a thread entra no estado apropriado.", "um callback inesperado pode desviar execução, discutido apenas por telemetria e filas sintéticas.", "queue event, target thread, alertable wait, callback address e backing.", "thread timeline, call stack e module/memory views.", "fila de callbacks benigna com uma entrada de provenance desconhecida.", "distinguir callback do runtime de endereço fora de image mappings."),
      "process hollowing artifacts": sevenPart("criação suspensa e image mapping suportam inicialização, debugging e gerenciamento legítimos.", "o loader associa a imagem e o contexto inicial ao address space antes do entry point.", "mismatch entre identidade declarada e conteúdo mapeado pode indicar substituição abusiva; não é reproduzida.", "image/path mismatch, unmap/remap sequence, entry context e private executable ranges.", "process tree, image-load events, memory map e PE identity.", "snapshots sintéticos de imagem esperada versus mapping divergente.", "reconciliar path, mapped image, hash, RIP inicial e timeline."),
      "parent process relationships": sevenPart("um processo cria outro e o sistema registra parentage no evento de criação.", "token, handles, environment e atributos podem influenciar a criação sem implicar causalidade posterior.", "actors podem tentar produzir uma árvore plausível ou explorar inferências frágeis.", "parent/child IDs, creator telemetry, command line, token, time e lifetime.", "System Informer/Process Explorer conceitual e árvore do lab.", "explorer→cmd→sample comparado com cenário sintético divergente.", "avaliar árvore junto de creator, session, token e atividade, não isoladamente."),
      "PPID spoofing indicators": sevenPart("atributos de criação podem selecionar relações e herança para cenários controlados documentados.", "parentage observado e processo que iniciou a operação podem vir de fontes de telemetria diferentes.", "software pode declarar parent diferente para confundir investigação; o curso não fornece código ou passos operacionais.", "inconsistência entre reported parent, creator event, handles, session, token e timeline.", "árvore comparativa, event correlation e analyst ledger.", "duas árvores totalmente sintéticas com metadados adicionais.", "mostrar por que parentage sozinho não prova causalidade e escolher a próxima coleta." )
    },
    codeSource: `PROCESS A                         PROCESS B
Address Space A                  Address Space B
[known image + modules]          [known image + private RX region]
                                      ↑ thread start (synthetic)

Question: which legitimate mechanism changed state, and which independent artifact corroborates it?`,
    prompt: "Investigue uma sequência sintética de processos, regiões e threads sem executar a técnica."
  }),

  "sres-loader-artifacts": defensiveGuide({
    thesis: "Redirecionamentos de imports, prologues, loaders e syscall paths podem ser investigados comparando o contrato legítimo do loader e da ABI com bytes, mappings, provenance e fluxo observados, sem construir mecanismos de evasão.",
    context: [
      "IAT hook e trampoline educacionais permanecem no próprio binário controlado do 0xLAB, com restore e telemetria. Reflective loading, manual mapping e syscall manipulation existem somente como modelos de artefato.",
      "Hotpatching, profilers, compatibility layers, EDR e instrumentation legítima também redirecionam fluxo. A análise deve atribuir módulo, signer, owner e finalidade em vez de condenar qualquer jump."
    ],
    flow: ["loader / ABI contract", "expected bytes or slot", "observed redirect", "target provenance", "cross-view evidence", "safe simulation", "detection finding"],
    topicNotes: {
      "IAT hooking indicators": sevenPart("o loader resolve imports e preenche slots IAT.", "uma call indireta lê o endereço do slot e transfere controle à função resolvida.", "alterar o slot pode interceptar calls; o único redirect interativo ocorre no próprio binário do lab.", "slot fora do export esperado, page protection change e target module.", "PE Explorer, IAT diff e call-flow visual internos.", "CALL→IAT SLOT→Educational Hook→Original Function com restore.", "comparar descriptor, address, export owner e fluxo antes/depois."),
      "inline hooks and trampolines": sevenPart("debuggers, hotpatches e instrumentation podem alterar entradas de função autorizadamente.", "instruções inteiras são preservadas e um desvio transfere fluxo antes de uma continuação válida.", "patch inesperado pode interceptar execução; não se oferece patcher genérico.", "bytes divergentes, jump target, section provenance e protection change.", "disassembly diff e memory map do binário controlado.", "cartões de bytes, relative displacement e trampoline conceitual sem emissão executável.", "validar instruction boundaries e atribuir destino do desvio."),
      "API hooking": sevenPart("instrumentation envolve wrappers, callbacks, proxies e hooks autorizados.", "uma camada observa argumentos/retorno e encaminha para a implementação original segundo a ABI.", "um redirect sem provenance pode esconder ou alterar comportamento.", "call stack, import/export mismatch, modified bytes e module signer.", "API Monitor como referência e visualizador de fluxo do 0xLAB.", "function pointer local que registra e chama o original.", "diferenciar instrumentation aprovada de destino desconhecido usando ownership."),
      "reflective loading indicators": sevenPart("o loader normal mapeia headers/sections, resolve imports, aplica relocations e registra módulos.", "mappings de imagem carregam backing e metadata coerentes antes do entry point.", "um loader alternativo pode reconstruir etapas em memória; nenhuma implementação é fornecida.", "PE-like bytes em private memory, imports resolvidos sem module record e execution provenance.", "memory strings/headers, region view e image-load telemetry.", "snapshot estático com campos PE fictícios numa região privada.", "comparar etapas ausentes do loader normal e considerar JIT/embedded resources."),
      "manual mapping indicators": sevenPart("section objects e loaders projetam imagens em pages com permissions e lifecycle.", "headers determinam layout, relocations, imports, TLS e exception metadata.", "mapping manual pode omitir registro e backing usuais; o curso não cria mapper.", "private RX sections, header remnants, protection sequence e missing loader entry.", "PE layout overlay, process memory map e timeline.", "imagem desenhada em memória sem bytes operacionais.", "reconciliar ranges com Section Table e module inventory."),
      "direct syscall indicators": sevenPart("ntdll oferece stubs versionados para a system-call boundary.", "a ABI prepara argumentos e a CPU transita ao kernel, que valida e despacha.", "código pode evitar wrappers observados; não há IDs, assembly ou receita de evasão.", "call stack sem wrapper esperado, RIP provenance e stub bytes divergentes.", "stack trace, module map e integrity comparison conceituais.", "diagramas Application→boundary→Kernel com origens alternativas.", "correlacionar origem do caller com comportamento, reconhecendo compiler/runtime legítimo."),
      "indirect syscall indicators": sevenPart("calls podem atravessar thunks e stubs compartilhados por razões legítimas.", "controle chega a uma instrução de transição dentro de código mapeado segundo a ABI.", "actors podem tentar disfarçar a origem usando um stub existente; não se ensina seleção ou invocation.", "caller chain incomum, branch provenance, return address e sequence telemetry.", "control-flow graph e stack model sintéticos.", "grafo com edge indireto marcado como hipótese, sem opcodes reutilizáveis.", "verificar edge, stack continuity e operações correlacionadas."),
      "syscall stub manipulation": sevenPart("instrumentation e updates podem modificar ou substituir código user-mode de bibliotecas.", "stubs são bytes versionados que adaptam ABI e executam uma boundary controlada.", "alteração pode esconder observação ou redirecionar fluxo; nenhuma modificação real é demonstrada.", "hash/byte diff, page write event, jump target e signer/build mismatch.", "integrity diff e module metadata em snapshot.", "duas sequências abstratas EXPECTED/OBSERVED sem bytes executáveis.", "distinguir versão legítima, security product e modificação não atribuída." )
    },
    codeSource: `EXPECTED CALL FLOW
CALL → IAT slot → signed module export → system boundary

OBSERVED MODEL
CALL → changed slot/bytes → target of unknown provenance

Collect: slot/bytes, mapping, signer, protection history, call stack, timeline.`,
    prompt: "Explique um redirecionamento sintético e escreva uma regra de investigação com baixa ambiguidade."
  }),

  "sres-evasion-analysis": defensiveGuide({
    thesis: "Persistence, packing, obfuscation e anti-analysis são estudados como limitações de observação e conjuntos de artefatos correlacionáveis, preservando sempre explicações alternativas e evitando qualquer receita de implantação ou evasão.",
    context: [
      "Installers, protectors, licensing, compression e software corporativo podem compartilhar indicadores. A aula enfatiza baseline, provenance, signer, sequência e comportamento, não listas de strings ou ferramentas condenatórias.",
      "Os exercícios apresentam evidence cards estáticos e timelines artificiais. Não escrevem autorun entries, detectores de VM/debugger, delays evasivos, packers, obfuscators ou persistence em um sistema real."
    ],
    flow: ["legitimate use", "observable anomaly", "possible abuse", "alternative explanation", "correlated evidence", "safe analyst model", "defensive conclusion"],
    topicNotes: {
      "persistence evidence correlation": sevenPart("serviços, scheduled tasks e autorun locations iniciam software legítimo em momentos definidos.", "configuração liga trigger, principal, executable e argumentos; esta aula aprofunda o tópico anterior correlacionando fontes.", "abuso pode buscar execução recorrente; não se cria ou modifica qualquer entrada real.", "configuration diff, creator, signer, path, trigger e first-seen.", "Autoruns/Procmon como referências e cards sintéticos internos.", "snapshots before/after somente em JSON de treinamento.", "separar updater aprovado de entrada sem provenance e propor remoção segura."),
      packing: sevenPart("compressão e proteção reduzem tamanho ou protegem propriedade intelectual.", "um stub restaura conteúdo necessário antes da execução.", "packing pode ocultar estrutura estática e atrasar inspeção, sem que o curso ensine a construir packers.", "entropy, sparse imports, entry stub, memory image divergence e protection changes.", "PE-bear/Debugger como referências e entropy/mapping panels internos.", "sections sintéticas com distribuições predefinidas.", "correlacionar static indicators com unpack-like behavior controlado."),
      obfuscation: sevenPart("minificação, generated code e transformations de build podem reduzir legibilidade.", "nomes, control flow ou dados são representados de modo indireto mantendo comportamento.", "abuso aumenta custo de análise; não se produz transformador evasivo.", "opaque-looking CFG, encoded strings, indirect calls e repeated decoder patterns.", "IDA/Ghidra graph e xrefs sobre crackme próprio.", "CFG de cartões com source revelado após a hipótese.", "reconstruir uma invariance sem exigir recuperar o source original."),
      "anti-debugging indicators": sevenPart("programas podem detectar instrumentation para licenciamento, suporte ou integridade.", "checks observam estado, exceções ou diferenças de ambiente.", "abuso tenta reduzir visibilidade do analista; não se implementam checks.", "branch conditions, unusual exception handling, early exit e environment queries.", "debug timeline e xrefs em artefato estático.", "trace previamente gravado com duas rotas benignas.", "identificar o efeito do check e planejar observação alternativa sem bypass operacional."),
      "anti-VM indicators": sevenPart("software pode adaptar recursos a ambientes virtuais por compatibilidade e performance.", "hardware, devices e platform metadata influenciam um branch.", "abuso pode evitar sandboxes; não se fornece fingerprinting ou evasão.", "environment queries, configuration branches e behavior divergence.", "strings/xrefs e comparação de traces controlados.", "dois perfis de ambiente artificiais fornecidos pelo lab.", "distinguir adaptação legítima de supressão suspeita com outros sinais."),
      "timing anomalies": sevenPart("timeouts, retries e backoff coordenam I/O e responsiveness legítimos.", "o programa mede ou aguarda intervalos antes de uma transição.", "delays podem esconder comportamento de janelas curtas de análise; nenhuma técnica evasiva é codificada.", "long sleeps, clock queries, delayed child/network events e sandbox cutoff.", "timeline normalizada e duration histogram internos.", "eventos fictícios com relógio acelerável apenas na UI.", "comparar baseline, tempo lógico e sequência sem alterar software externo."),
      "behavioral correlation": sevenPart("observabilidade reúne eventos de subsistemas para operação e resposta.", "IDs, timestamps e provenance conectam process, image, file, memory e network.", "malware pode distribuir ações para reduzir sinais isolados.", "sequência multi-fonte, shared identifiers e causal edges sustentados.", "Mini EDR simulator, Procmon/Wireshark como referências.", "grafo de eventos sintéticos determinístico.", "escrever detecção que exige duas fontes e documentar falsos positivos." )
    },
    codeSource: `OBSERVED (synthetic)
• unusual executable section
• child process created
• private executable region appeared
• thread start address is outside known modules

Question: which hypothesis deserves investigation, which benign alternative remains,
and which independent event would distinguish them?`,
    prompt: "Resolva uma missão de Analyst Mode com evidências, alternativas e detecção."
  })
};
