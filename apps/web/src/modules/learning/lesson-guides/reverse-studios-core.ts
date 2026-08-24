import { cSnippet as C, studio, type TopicStudio } from "./types";

function miss(title: string, cause: string, wrong: string, right: string) {
  return {
    title,
    cause,
    wrong: C("wrong.c", wrong, "Este recorte trata um nome, um dump ou um endereço como prova. Sem decoder, bound ou restore, a hipótese não é evidência."),
    corrected: C("ok.c", right, "A correção deixa o contrato observável: bytes, bloco, slot ou bound com um teste que falha se a precondição quebrar.")
  };
}

export const reverseCoreStudios: Readonly<Record<string, Readonly<Record<string, TopicStudio>>>> = {
  "re-binary": {
    disassembly: studio(
      C("01_bytes.c", `#include <stdio.h>\n#include <stdint.h>\n\nstatic const uint8_t sum_sysv[] = { 0x89, 0xF8, 0x01, 0xF0, 0xC3 };\n\nint main(void) {\n    printf("len=%zu first=%02X\\n", sizeof sum_sysv, sum_sysv[0]);\n    return 0;\n}`, "Bytes vêm antes das mnemônicas. 89 F8 01 F0 C3 é uma hipótese de MOV/ADD/RET só depois do decoder x86-64."),
      C("02_width.c", `#include <stdio.h>\n#include <stdint.h>\n\nint main(void) {\n    uint32_t v = 0x01F089C3u;\n    unsigned char *p = (unsigned char *)&v;\n    printf("%02X %02X %02X %02X\\n", p[0], p[1], p[2], p[3]);\n    return 0;\n}`, "O mesmo inteiro vira bytes little-endian. Disassembly linear que ignora endianness inventa opcodes."),
      miss(
        "Decodificar a section inteira como código",
        "Padding, jump tables e dados embutidos convivem com instruções. Sem um endereço semente (entry, símbolo, xref), o decoder produz instruções plausíveis e falsas.",
        `/* errado: tratar todo .text como stream linear sem seeds */\nstatic const char *as_code = ".text inteiro = programa";\n`,
        `#include <stdio.h>\nint main(void) {\n    puts("decode from known RIP: entry, call target, or symbol");\n    return 0;\n}`
      )
    ),
    CFG: studio(
      C("01_blocks.c", `#include <stdio.h>\n\nint abs_lab(int x) {\n    if (x < 0) return -x;\n    return x;\n}\n\nint main(void) {\n    printf("%d %d\\n", abs_lab(-3), abs_lab(4));\n    return 0;\n}`, "Dois basic blocks depois do teste: then e fallthrough. O CFG é o grafo desses blocos, não a ordem no source."),
      C("02_indirect.c", `#include <stdio.h>\n\ntypedef int (*Op)(int);\nint inc(int x) { return x + 1; }\nint dec(int x) { return x - 1; }\n\nint main(void) {\n    Op ops[2] = { inc, dec };\n    int k = 1;\n    printf("%d\\n", ops[k](10));\n    return 0;\n}`, "Call indireto não desenha a aresta sozinho. Você precisa da tabela ou do debugger para saber o destino."),
      miss(
        "Ligar blocos só pela ordem no listing",
        "Fallthrough, jmp e call criam arestas diferentes. Um bloco seguinte no arquivo pode não ser sucessor no CFG se o anterior termina em ret ou jmp incondicional.",
        `int f(int x) { if (x) return 1; return 0; } /* achar que existe um único bloco */\n`,
        `#include <stdio.h>\nint f(int x) { if (x) return 1; return 0; }\nint main(void) { printf("%d\\n", f(1) + f(0)); return 0; }\n`
      )
    ),
    symbols: studio(
      C("01_name.c", `#include <stdio.h>\n\nint lab_sum(int a, int b) { return a + b; }\n\nint main(void) {\n    printf("%d\\n", lab_sum(2, 3));\n    return 0;\n}`, "O símbolo lab_sum ajuda o mapa. Stripped, sobram bytes e a ABI; o nome não é a prova do efeito."),
      C("02_static.c", `#include <stdio.h>\n\nstatic int hidden(int x) { return x * 2; }\n\nint main(void) {\n    printf("%d\\n", hidden(7));\n    return 0;\n}`, "static não exporta. Em RE, funções internas aparecem só por xrefs e padrões de call, não pela tabela de exports."),
      miss(
        "Aceitar o nome do símbolo como semântica",
        "Thunks, wrappers e símbolos antigos mentem. A evidência é o efeito nos registradores e na memória, confirmado no debugger do próprio binário.",
        `int encrypt(int x) { return x + 1; } /* o nome não cifra nada */\n`,
        `#include <stdio.h>\nint add_one(int x) { return x + 1; }\nint main(void) { printf("%d\\n", add_one(8)); return 0; }\n`
      )
    ),
    strings: studio(
      C("01_lit.c", `#include <stdio.h>\n\nint main(void) {\n    puts("LAB-OK");\n    return 0;\n}`, "A string é uma pista de caminho de sucesso. Sem xref para o cmp/call, ela pode ser dead data."),
      C("02_xref.c", `#include <stdio.h>\n#include <string.h>\n\nstatic int check(const char *g) {\n    return strcmp(g, "LAB-OK") == 0;\n}\n\nint main(void) {\n    printf("%d\\n", check("LAB-OK"));\n    return 0;\n}`, "O uso em strcmp ancora a string ao branch. Em RE, procure o endereço da literal e as instruções que a carregam."),
      miss(
        "Tratar todo ASCII como mensagem de UI",
        "Bytes imprimíveis podem ser chaves, padding ou coincidência. Confirme o load/lea e o consumidor (printf, cmp, hash) antes de narrar a feature.",
        `static const char noise[] = "MZ"; /* não é um PE só por parecer DOS stub */\n`,
        `#include <stdio.h>\nint main(void) {\n    const char *s = "MZ";\n    printf("len=%d first=%c — still just bytes until a parser consumes them\\n", (int)sizeof "MZ" - 1, s[0]);\n    return 0;\n}`
      )
    ),
    "basic blocks": studio(
      C("01_bb.c", `#include <stdio.h>\n\nint clamp(int x) {\n    if (x < 0) return 0;\n    if (x > 10) return 10;\n    return x;\n}\n\nint main(void) {\n    printf("%d %d %d\\n", clamp(-1), clamp(3), clamp(99));\n    return 0;\n}`, "Um basic block é uma sequência sem branch no meio. Aqui há três blocos de retorno e testes que os separam."),
      C("02_fallthrough.c", `#include <stdio.h>\n\nvoid log_pair(int a, int b) {\n    printf("%d\\n", a);\n    printf("%d\\n", b);\n}\n\nint main(void) {\n    log_pair(1, 2);\n    return 0;\n}`, "Dois prints no mesmo bloco se não houver jump entre eles. Otimização pode fundir ou fatiar; anote o listing, não o source."),
      miss(
        "Chamar de bloco qualquer trecho indentado",
        "Indentação C não é CFG. Um if com então e else são blocos distintos; o join depois do if é outro nó, com duas arestas de entrada.",
        `int f(int x) { if (x) x++; return x; } /* um único 'bloco' mental */\n`,
        `#include <stdio.h>\nint f(int x) { if (x) x++; return x; }\nint main(void) { printf("%d\\n", f(1)); return 0; }\n`
      )
    )
  },

  "re-debug": {
    debugger: studio(
      C("01_stop.c", `#include <stdio.h>\n\nint parse_count(int n) {\n    if (n < 0) return -1;\n    return n;\n}\n\nint main(void) {\n    printf("%d\\n", parse_count(4));\n    return 0;\n}`, "Um breakpoint em parse_count responde a uma hipótese: o retorno fica negativo? Sem pergunta, o stop é turismo."),
      C("02_plan.c", `#include <stdio.h>\n\nint main(void) {\n    int count = 3;\n    printf("count=%d\\n", count);\n    return 0;\n}`, "Capture RIP, RSP e a variável no mesmo stop. Debugger sem plano mistura frames de threads e builds diferentes."),
      miss(
        "Confiar só na view de source otimizado",
        "Com -O2 a linha C pode não existir. O estado verdadeiro está nos registradores e no disassembly do build que você carregou.",
        `/* 'a variável x vale 3 nesta linha' sem conferir o listing */\nint x = 3;\n`,
        `#include <stdio.h>\nint main(void) {\n    volatile int x = 3;\n    printf("%d\\n", x);\n    return 0;\n}`
      )
    ),
    breakpoints: studio(
      C("01_bp.c", `#include <stdio.h>\n\nint step(int s) { return s + 1; }\n\nint main(void) {\n    int s = 0;\n    s = step(s);\n    s = step(s);\n    printf("%d\\n", s);\n    return 0;\n}`, "Breakpoint na entrada de step observa cada chamada. Hardware vs software muda se o código é escrito (int3) ou não."),
      C("02_cond.c", `#include <stdio.h>\n\nint main(void) {\n    for (int i = 0; i < 5; i++) {\n        if (i == 3) printf("hit\\n");\n    }\n    return 0;\n}`, "Condição i==3 reduz ruído. Muitos stops alteram timing; para races, logging no próprio processo costuma ser melhor."),
      miss(
        "Encher a função de breakpoints sem invariante",
        "Cada stop perturba o relógio e esconde o bug. Defina o que provaria a hipótese e um critério de término antes de armar a trap.",
        `int f(int x) { return x; } /* break em cada linha 'para ver' */\n`,
        `#include <stdio.h>\nint f(int x) { return x; }\nint main(void) { printf("%d\\n", f(9)); return 0; }\n`
      )
    ),
    registers: studio(
      C("01_ret.c", `#include <stdio.h>\n\nint add2(int a, int b) { return a + b; }\n\nint main(void) {\n    printf("%d\\n", add2(10, 20));\n    return 0;\n}`, "No System V, EDI/ESI entram e EAX sai. Windows x64 usa ECX/EDX. O mesmo RAX depois da função pode já ser lixo."),
      C("02_width.c", `#include <stdio.h>\n#include <stdint.h>\n\nint main(void) {\n    uint64_t x = 0xFFFF000012345678ull;\n    uint32_t y = 7u;\n    x = y;\n    printf("%llx\\n", (unsigned long long)x);\n    return 0;\n}`, "Escrever 32 bits em x86-64 zera a metade alta. O debugger que mostra só EAX mente sobre RAX."),
      miss(
        "Dar papel eterno ao registrador",
        "RCX é 1º argumento no Windows x64 só na entrada. Depois o compiler reusa. Leia a instrução atual, não o poster da ABI.",
        `/* 'RAX sempre é o retorno' no meio de um loop */\nint acc = 0;\n`,
        `#include <stdio.h>\nint main(void) {\n    int acc = 0;\n    for (int i = 0; i < 3; i++) acc += i;\n    printf("%d\\n", acc);\n    return 0;\n}`
      )
    ),
    memory: studio(
      C("01_obj.c", `#include <stdio.h>\n\nstruct Rec { int id; int n; };\n\nint main(void) {\n    struct Rec r = { 1, 4 };\n    printf("id=%d n=%d\\n", r.id, r.n);\n    return 0;\n}`, "Antes de interpretar bytes, nomeie objeto, tamanho e permissão da página. Dump sem mapping é numerologia."),
      C("02_oob.c", `#include <stdio.h>\n\nint main(void) {\n    int xs[2] = { 7, 8 };\n    printf("%d %d\\n", xs[0], xs[1]);\n    return 0;\n}`, "O laboratório mostra o array vivo. Ler xs[2] no debugger é tão inválido quanto no source — ASan aponta a primeira violação."),
      miss(
        "Editar memória no debugger sem registrar",
        "Patch de bytes no processo muda o experimento. Documente o poke ou você trata um estado artificial como execução natural.",
        `int n = 1; /* poke n=999 no debugger e chamar de 'bug encontrado' */\n`,
        `#include <stdio.h>\nint main(void) {\n    int n = 1;\n    printf("%d\\n", n);\n    return 0;\n}`
      )
    ),
    watchpoints: studio(
      C("01_watch.c", `#include <stdio.h>\n\nint main(void) {\n    int count = 0;\n    count = 4;\n    printf("%d\\n", count);\n    return 0;\n}`, "Watchpoint em &count pega a primeira escrita, não o crash posterior. É o instrumento certo para 'quem corrompeu n'."),
      C("02_alias.c", `#include <stdio.h>\n\nvoid bump(int *p) { *p += 1; }\n\nint main(void) {\n    int n = 10;\n    bump(&n);\n    printf("%d\\n", n);\n    return 0;\n}`, "O alias via ponteiro ainda é a mesma célula. O watch dispara no store, qualquer que seja o nome C."),
      miss(
        "Watch no endereço depois que o frame morreu",
        "Local automática some no ret. Watch em stack slot reused observa outra função. Prefira heap/global do lab ou quebre antes do ret.",
        `void f(void) { int tmp = 1; (void)tmp; } /* watch &tmp após retornar */\n`,
        `#include <stdio.h>\nstatic int g_count;\nint main(void) {\n    g_count = 2;\n    printf("%d\\n", g_count);\n    return 0;\n}`
      )
    )
  },

  "re-formats": {
    PE: studio(
      C("01_mz.c", `#include <stdio.h>\n#include <stdint.h>\n\nint main(void) {\n    unsigned char hdr[2] = { 'M', 'Z' };\n    printf("%c%c\\n", hdr[0], hdr[1]);\n    return 0;\n}`, "MZ abre o DOS stub. PE real exige assinatura em e_lfanew. Magic sozinho não mapeia sections."),
      C("02_rva.c", `#include <stdio.h>\n#include <stdint.h>\n\nstruct FakeSec { uint32_t va, raw, size; };\n\nint main(void) {\n    struct FakeSec s = { 0x1000, 0x200, 0x200 };\n    uint32_t rva = 0x1010;\n    uint32_t foa = s.raw + (rva - s.va);\n    printf("foa=0x%X\\n", foa);\n    return rva >= s.va && rva - s.va < s.size ? 0 : 1;\n}`, "VA = ImageBase + RVA; FOA usa a section que contém o RVA. Sem range check o parser lê fora do arquivo."),
      miss(
        "Somar offsets sem checar overflow",
        "Arquivos malformados exploram wrap de 32 bits. Toda tradução RVA→file offset precisa caber no tamanho declarado da section e do arquivo.",
        `uint32_t foa = raw + rva; /* sem testar se rva está na section */\n`,
        `#include <stdio.h>\n#include <stdint.h>\nint in_range(uint32_t rva, uint32_t va, uint32_t sz) {\n    return rva >= va && rva - va < sz;\n}\nint main(void) {\n    printf("%d\\n", in_range(0x1010, 0x1000, 0x200));\n    return 0;\n}`
      )
    ),
    ELF: studio(
      C("01_magic.c", `#include <stdio.h>\n\nint main(void) {\n    unsigned char e[4] = { 0x7F, 'E', 'L', 'F' };\n    printf("%02X %c%c%c\\n", e[0], e[1], e[2], e[3]);\n    return 0;\n}`, "ELF header aponta program headers. O loader usa PT_LOAD; sections servem linker e readelf."),
      C("02_phdr.c", `#include <stdio.h>\n#include <stdint.h>\n\nstruct Phdr { uint64_t vaddr, offset, filesz, memsz; };\n\nint main(void) {\n    struct Phdr p = { 0x401000, 0x1000, 0x80, 0x100 };\n    printf("file=%llu mem=%llu\\n", (unsigned long long)p.filesz, (unsigned long long)p.memsz);\n    return p.memsz >= p.filesz ? 0 : 1;\n}`, "memsz >= filesz: o resto é zerado no mapping. Confundir section e segment quebra a imagem em memória."),
      miss(
        "Analisar só section headers para explicar o loader",
        "Execução usa program headers. Um ELF pode ter sections enganosas; PT_LOAD define o que ganha VA e permissão.",
        `/* 'o .text é o que o kernel mapeia' — às vezes a section mente */\n`,
        `#include <stdio.h>\nint main(void) {\n    puts("inspect PT_LOAD first, then sections for symbols");\n    return 0;\n}`
      )
    ),
    imports: studio(
      C("01_decl.c", `#include <stdio.h>\n\nint main(void) {\n    printf("puts is an import or libc symbol\\n");\n    return 0;\n}`, "Imports declaram dependências. O loader preenche o slot; o binário no disco ainda tem um thunk ou RVA."),
      C("02_slot.c", `#include <stdio.h>\n\ntypedef int (*Puts)(const char *);\nstatic Puts slot;\n\nint main(void) {\n    slot = puts;\n    slot("resolved\\n");\n    return 0;\n}`, "Este ponteiro é o modelo da IAT: um slot gravável que o loader (ou o lab) aponta para a função real."),
      miss(
        "Julgar o programa só pela lista de imports",
        "CreateFile e VirtualAlloc são o sistema operacional. Sem sequência, path e objeto, import não é veredito de malware.",
        `/* 'tem LoadLibrary, logo é malicioso' */\n`,
        `#include <stdio.h>\nint main(void) {\n    puts("imports = capabilities, not guilt");\n    return 0;\n}`
      )
    ),
    relocations: studio(
      C("01_bias.c", `#include <stdio.h>\n#include <stdint.h>\n\nint main(void) {\n    uint64_t preferred = 0x140000000ull;\n    uint64_t actual = 0x7FF600000000ull;\n    printf("delta=0x%llx\\n", (unsigned long long)(actual - preferred));\n    return 0;\n}`, "ASLR escolhe outra base. Relocations dizem onde somar o delta. Sem elas, ponteiros absolutos quebram."),
      C("02_pic.c", `#include <stdio.h>\n\nstatic int g = 42;\n\nint main(void) {\n    printf("%d %p\\n", g, (void *)&g);\n    return 0;\n}`, "PIC usa RIP-relative. O listing mostra lea [rip+disp], não um imediato absoluto — evidência de relocabilidade."),
      miss(
        "Assumir ImageBase do header como endereço runtime",
        "O header mente depois do ASLR. Use o módulo carregado no processo do lab, não o Preferred ImageBase do disco.",
        `/* breakpoint em 0x140001000 copiado do PE sem rebase */\n`,
        `#include <stdio.h>\nint main(void) {\n    puts("use runtime module base + RVA");\n    return 0;\n}`
      )
    ),
    "IAT / GOT": studio(
      C("01_iat.c", `#include <stdio.h>\n\ntypedef void (*LogFn)(const char *);\nstatic LogFn iat_puts;\n\nint main(void) {\n    iat_puts = puts; /* loader fill */\n    iat_puts("via IAT slot\\n");\n    return 0;\n}`, "IAT (PE) e GOT (ELF) são tabelas de ponteiros. Hook educacional troca o slot deste binário, não a IAT de outro processo."),
      C("02_plt.c", `#include <stdio.h>\n\nstatic void thunk(const char *s) { puts(s); }\n\nint main(void) {\n    thunk("plt-like wrapper\\n");\n    return 0;\n}`, "PLT/thunk chama através da tabela. Em RE, uma call para .plt não é ainda o endereço final da libc."),
      miss(
        "Patchar IAT de processo alheio",
        "O laboratório só redireciona slots que ele mesmo declara. Um editor de IAT contra PID arbitrário sai do contrato educacional.",
        `/* WriteProcessMemory em IAT de PID qualquer — fora do lab */\n`,
        `#include <stdio.h>\ntypedef int (*Fn)(const char *);\nstatic Fn slot;\nint main(void) {\n    slot = puts;\n    slot("own process slot only\\n");\n    return 0;\n}`
      )
    )
  }
};
