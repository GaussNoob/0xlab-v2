import { cSnippet as C, studio } from "./types";

function miss(title: string, cause: string, wrong: string, right: string) {
  return {
    title,
    cause,
    wrong: C("wrong.c", wrong, "Este recorte esconde o bound, o original ou o alvo autorizado — o laboratório deixa de ser reproduzível."),
    corrected: C("ok.c", right, "A correção deixa capacidade, restore e sandbox visíveis no mesmo binário da plataforma.")
  };
}

export const sresStudios = {
  "sres-fundamentals": {
    "C memory model": studio(
      C("01_obj.c", `#include <stdio.h>\n\nint main(void) {\n    int x = 5;\n    int *p = &x;\n    printf("%d %p\\n", *p, (void *)p);\n    return 0;\n}`, "Objeto, endereço e lifetime coincidem. A CPU não conhece o tipo C; o programa preserva o intervalo vivo."),
      C("02_size.c", `#include <stdio.h>\n\nint main(void) {\n    char buf[8];\n    printf("cap=%zu\\n", sizeof buf);\n    buf[0] = 'A';\n    buf[1] = 0;\n    puts(buf);\n    return 0;\n}`, "Tamanho mora no destino. Ponteiro sozinho não carrega capacidade — a superfície de ataque começa aí."),
      miss(
        "Tratar qualquer inteiro como ponteiro válido",
        "Um número que 'parece endereço' não tem objeto, permissão nem lifetime. O laboratório só dereference ponteiros derivados de objetos vivos.",
        `int *p = (int *)0x1; *p = 1;\n`,
        `#include <stdio.h>\nint main(void) {\n    int x = 0;\n    int *p = &x;\n    *p = 1;\n    printf("%d\\n", x);\n    return 0;\n}`
      )
    ),
    "unsafe APIs": studio(
      C("01_bound.c", `#include <stdio.h>\n#include <string.h>\n\nvoid copy_cap(char *d, unsigned cap, const char *s) {\n    if (!cap) return;\n    size_t n = strnlen(s, cap);\n    if (n == cap) n = cap - 1;\n    memcpy(d, s, n);\n    d[n] = 0;\n}\n\nint main(void) {\n    char b[8];\n    copy_cap(b, sizeof b, "ok");\n    puts(b);\n    return 0;\n}`, "strcpy não é 'malicioso': o caller omitiu o cap. A aula mostra o par inseguro/seguro no mesmo arquivo."),
      C("02_scanf.c", `#include <stdio.h>\n\nint main(void) {\n    char b[8] = {0};\n    snprintf(b, sizeof b, \"%s\", "lab");\n    puts(b);\n    return 0;\n}`, "%s sem largura em scanf é a mesma classe. Preferir largura ou fgets."),
      miss(
        "Culpar a libc em vez do contrato",
        "recv, memcpy e malloc são primitivas honestas. O bug é comprimento implícito ou confiança na origem.",
        `strcpy(dst, src); /* 'banir string.h' */\n`,
        `#include <stdio.h>\n#include <string.h>\nint main(void) {\n    char d[8];\n    memcpy(d, "ab", 3);\n    puts(d);\n    return 0;\n}`
      )
    ),
    "processes and privileges": studio(
      C("01_uid.c", `#include <stdio.h>\n\nint main(void) {\n    puts("lab process: unprivileged, sandbox uid");\n    return 0;\n}`, "Least privilege reduz o impacto de um overflow. Superuser no lab transformaria um bug local em incidente de host — por isso a sandbox."),
      C("02_child.c", `#include <stdio.h>\n\nint main(void) {\n    puts("child of the platform, not an arbitrary PID");\n    return 0;\n}`, "Processos do exercício nascem da plataforma. OpenProcess em PID alheio está fora do contrato."),
      miss(
        "Pedir SeDebugPrivilege como exercício padrão",
        "Debug de processo próprio não exige token de admin no desenho do lab. Privilege é sinal para o defensor, não kit de aula.",
        `/* Enable SeDebugPrivilege then OpenProcess any pid */\n`,
        `#include <stdio.h>\nint main(void) {\n    puts("debug the child we spawned");\n    return 0;\n}`
      )
    ),
    "sockets and files": studio(
      C("01_read.c", `#include <stdio.h>\n\nint main(void) {\n    char b[8];\n    if (!fgets(b, sizeof b, stdin)) return 1;\n    fputs(b, stdout);\n    return 0;\n}`, "read/fgets entregam bytes sem autenticar intenção. Framing e cap pertencem ao parser."),
      C("02_partial.c", `#include <stdio.h>\n\nint need_more(int got, int want) { return got < want; }\n\nint main(void) {\n    printf("%d\\n", need_more(3, 8));\n    return 0;\n}`, "I/O parcial é o caso normal. Estado do parser sobrevive a short reads."),
      miss(
        "Tratar recv() como mensagem completa",
        "TCP é stream. Sem length prefix ou delimitador com limite, o parser inventa frames e abre DoS/desync.",
        `recv(fd, buf, 4096, 0); handle_message(buf);\n`,
        `#include <stdio.h>\nint main(void) {\n    unsigned need = 4, got = 2;\n    printf("need_more=%d\\n", got < need);\n    return 0;\n}`
      )
    ),
    "trust boundaries": studio(
      C("01_edge.c", `#include <stdio.h>\n\nint main(void) {\n    puts("argv/file/socket = untrusted until parsed");\n    return 0;\n}`, "A fronteira muda quando o dado cruza o processo. Validação vive no lado que não confia."),
      C("02_canon.c", `#include <stdio.h>\n#include <string.h>\n\nint ok_path(const char *p) { return p && !strstr(p, ".."); }\n\nint main(void) {\n    printf("%d\\n", ok_path("a.txt"));\n    return 0;\n}`, "Canonicalize uma vez. Dupla decodificação é classic bypass de path."),
      miss(
        "Validar no cliente e confiar no servidor do lab",
        "O exercício de protocolo hostil assume que o peer mente. Autorização e bounds no receptor.",
        `/* client checked length, server memcpy unchecked */\n`,
        `#include <stdio.h>\nint main(void) {\n    unsigned n = 8, cap = 8;\n    printf("%d\\n", n <= cap);\n    return 0;\n}`
      )
    )
  },

  "sres-corruption": {
    "stack overflow": studio(
      C("01_cap.c", `#include <stdio.h>\n#include <string.h>\n\nvoid fill(char *d, unsigned cap, const char *s) {\n    size_t n = strnlen(s, cap);\n    if (n == cap && cap) n = cap - 1;\n    memcpy(d, s, n);\n    if (cap) d[n] = 0;\n}\n\nint main(void) {\n    char b[8];\n    fill(b, sizeof b, "hi");\n    puts(b);\n    return 0;\n}`, "O modelo educacional mostra o buffer e o slot de retorno. A correção é o cap, não um payload."),
      C("02_asan.c", `#include <stdio.h>\n\nint main(void) {\n    int xs[2] = { 1, 2 };\n    printf("%d\\n", xs[1]);\n    return 0;\n}`, "ASan aponta a primeira escrita inválida. Estude o relatório, não um exploit."),
      miss(
        "Aumentar o buffer e manter strcpy",
        "O frame só ficou maior. O invariante espacial continua quebrado quando a origem é maior que o destino.",
        `char b[8]; strcpy(b, input);\n`,
        `#include <stdio.h>\n#include <string.h>\nint main(void) {\n    char b[8];\n    snprintf(b, sizeof b, \"%s\", "ok");\n    puts(b);\n    return 0;\n}`
      )
    ),
    "heap overflow": studio(
      C("01_chunk.c", `#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n\nint main(void) {\n    char *p = malloc(8);\n    if (!p) return 1;\n    memcpy(p, "lab", 4);\n    puts(p);\n    free(p);\n    return 0;\n}`, "O chunk vizinho é a vítima clássica. ASan redzones tornam a primeira escrita visível."),
      C("02_n.c", `#include <stdio.h>\n#include <stdlib.h>\n\nint main(void) {\n    size_t cap = 8;\n    char *p = malloc(cap);\n    if (!p) return 1;\n    p[0] = 'x';\n    p[1] = 0;\n    puts(p);\n    free(p);\n    return 0;\n}`, "n da cópia deriva de cap, não de um length hostil no header do protocolo."),
      miss(
        "Corrigir só a metadata do allocator",
        "Heap overflow é contrato de objeto. Mexer no allocator esconde o sintoma; o loop ainda escreve além.",
        `malloc(n); memcpy(p, src, host_len);\n`,
        `#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\nint main(void) {\n    size_t cap = 8, n = 3;\n    char *p = malloc(cap);\n    if (!p) return 1;\n    if (n < cap) memcpy(p, "abc", n + 1);\n    puts(p);\n    free(p);\n    return 0;\n}`
      )
    ),
    "use-after-free": studio(
      C("01_null.c", `#include <stdio.h>\n#include <stdlib.h>\n\nint main(void) {\n    int *p = malloc(sizeof *p);\n    if (!p) return 1;\n    *p = 3;\n    free(p);\n    p = NULL;\n    printf("%d\\n", p == NULL);\n    return 0;\n}`, "UAF: o direito morreu. NULL local não salva outros aliases; ownership único resolve."),
      C("02_alias.c", `#include <stdio.h>\n#include <stdlib.h>\n\nint main(void) {\n    int *a = malloc(sizeof *a);\n    int *b = a;\n    if (!a) return 1;\n    *a = 1;\n    free(a);\n    a = NULL;\n    b = NULL;\n    puts("both dropped");\n    return 0;\n}`, "Dois ponteiros, um free: os dois precisam perder o direito. O lab mostra o alias no visualizer."),
      miss(
        "Read-after-free 'só para debug'",
        "O valor pode parecer estável e já ser outro chunk. ASan/quarantine existem para transformar silêncio em relatório.",
        `free(p); return *p;\n`,
        `#include <stdio.h>\n#include <stdlib.h>\nint main(void) {\n    int *p = malloc(sizeof *p);\n    if (!p) return 1;\n    *p = 9;\n    int v = *p;\n    free(p);\n    printf("%d\\n", v);\n    return 0;\n}`
      )
    ),
    "integer overflow": studio(
      C("01_check.c", `#include <stdio.h>\n#include <stdint.h>\n\nint fit(uint32_t n, uint32_t sz) {\n    return !(sz && n > UINT32_MAX / sz);\n}\n\nint main(void) {\n    printf("%d\\n", fit(4, 16));\n    return 0;\n}`, "Aritmética antes do alloc. Wrap vira malloc pequeno e overflow espacial depois."),
      C("02_len.c", `#include <stdio.h>\n#include <stddef.h>\n\nint slice_ok(size_t off, size_t n, size_t cap) {\n    return off <= cap && n <= cap - off;\n}\n\nint main(void) {\n    printf("%d\\n", slice_ok(2, 3, 8));\n    return 0;\n}`, "Subtração contra cap evita wrap na soma off+n."),
      miss(
        "Cast para size_t depois da multiplicação signed",
        "O wrap já aconteceu no tipo estreito. Cheque no tipo em que a conta é feita, com limites explícitos.",
        `p = malloc((size_t)(n * sz)); /* n,sz int hostis */\n`,
        `#include <stdio.h>\n#include <stdint.h>\nint main(void) {\n    uint32_t n = 2, sz = 4;\n    int ok = !(sz && n > UINT32_MAX / sz);\n    printf("%d\\n", ok);\n    return 0;\n}`
      )
    ),
    "format string": studio(
      C("01_const.c", `#include <stdio.h>\n\nint main(void) {\n    const char *user = "lab";\n    printf("%s\\n", user);\n    return 0;\n}`, "Formato constante, dado como argumento. printf(user) interpreta o input como formato."),
      C("02_log.c", `#include <stdio.h>\n\nvoid log_s(const char *s) { fprintf(stderr, "%s\\n", s); }\n\nint main(void) {\n    log_s("ok");\n    return 0;\n}`, "Logger que passa user ao formato reabre %n/%x históricos. No lab, só mostre a classe e a correção."),
      miss(
        "printf(user) para 'imprimir qualquer coisa'",
        "O primeiro argumento é o programa do printf. Origem não confiável nunca entra no formato.",
        `printf(user);\n`,
        `#include <stdio.h>\nint main(void) {\n    const char *user = "%x";\n    printf("%s\\n", user);\n    return 0;\n}`
      )
    )
  },

  "sres-hooks": {
    "function pointer hook": studio(
      C("01_fp.c", `#include <stdio.h>\n\ntypedef int (*Fn)(int, int);\nint orig(int h, int a) { return h - a; }\nint hook(int h, int a) {\n    printf("ApplyDamage %d %d\\n", h, a);\n    return orig(h, a);\n}\nstatic Fn slot = orig;\n\nint main(void) {\n    slot = hook;\n    printf("%d\\n", slot(10, 2));\n    slot = orig;\n    return 0;\n}`, "Mesmo fluxo da trilha RE: original → logger → original, só neste binário."),
      C("02_lab.c", `#include <stdio.h>\n\nint main(void) {\n    puts("open Hook Lab: same pointer slot, live log");\n    return 0;\n}`, "O Hook Lab visualiza o slot. Não há injector; o alvo é o Arena/processo da plataforma."),
      miss(
        "Não chamar o original depois do log",
        "Health e tick precisam continuar corretos. Hook de pesquisa observa; não substitui a regra do jogo por um stub.",
        `int hook(int h, int a) { (void)a; return h; }\n`,
        `#include <stdio.h>\nint orig(int h, int a) { return h - a; }\nint hook(int h, int a) { printf("log\\n"); return orig(h, a); }\nint main(void) { printf("%d\\n", hook(5, 1)); return 0; }\n`
      )
    ),
    "IAT redirection": studio(
      C("01_table.c", `#include <stdio.h>\n\ntypedef int (*Puts)(const char *);\nstatic Puts orig;\nstatic Puts slot;\nstatic int spy(const char *s) {\n    fputs("IAT:", stdout);\n    return orig(s);\n}\n\nint main(void) {\n    orig = puts;\n    slot = spy;\n    slot("lab\\n");\n    slot = orig;\n    slot("restored\\n");\n    return 0;\n}`, "Tabela de um slot: modelo de IAT. Redireção só nesta tabela, neste processo."),
      C("02_import.c", `#include <stdio.h>\n\nint main(void) {\n    puts("import name is a capability, not a detour target on someone else");\n    return 0;\n}`, "Lista de imports do PE próprio. Não edite IAT de software alheio."),
      miss(
        "IAT hook via WriteProcessMemory em PID genérico",
        "O módulo sres-hooks amarra o alvo ao executável do laboratório. Loader genérico está fora da aula.",
        `/* parse IAT of arbitrary module */\n`,
        `#include <stdio.h>\nint main(void) {\n    puts("slot lives in this .data");\n    return 0;\n}`
      )
    ),
    trampoline: studio(
      C("01_save.c", `#include <stdio.h>\n\ntypedef int (*Fn)(int);\nint target(int x) { return x + 1; }\nstatic Fn orig = target;\nint bounce(int x) { return orig(x); }\nstatic Fn slot = target;\n\nint main(void) {\n    slot = bounce;\n    printf("%d\\n", slot(4));\n    slot = orig;\n    printf("%d\\n", slot(4));\n    return 0;\n}`, "Guardar o original é o trampoline pedagógico. JMP rel32 fica no diagrama, não no patcher."),
      C("02_e9.c", `#include <stdio.h>\n\nint main(void) {\n    printf("model JMP rel32 opcode E9, 5 bytes — do not patch foreign .text\\n");\n    return 0;\n}`, "Encoding da ISA para o aluno reconhecer prólogo no disassembly próprio."),
      miss(
        "Copiar 5 bytes sem garantir instruções inteiras",
        "Prólogo partido quebra o decoder. No lab não memcpy .text: redirecione o ponteiro e restaure.",
        `memcpy(fn, jmp, 5);\n`,
        `#include <stdio.h>\ntypedef int (*Fn)(int);\nint t(int x) { return x; }\nint main(void) {\n    Fn s = t, saved = s;\n    printf("%d\\n", s(1));\n    s = saved;\n    return 0;\n}`
      )
    ),
    "detour prologue": studio(
      C("01_wrap.c", `#include <stdio.h>\n\nint add(int a, int b) { return a + b; }\nint wrap(int a, int b) {\n    printf("detour\\n");\n    return add(a, b);\n}\n\nint main(void) {\n    printf("%d\\n", wrap(2, 3));\n    return 0;\n}`, "Wrapper com a mesma ABI. Detour real exige disasm do prólogo; aqui o wrapper é o contrato visível."),
      C("02_align.c", `#include <stdio.h>\n\nint main(void) {\n    puts("do not split an instruction; use the function-pointer stand-in");\n    return 0;\n}`, "Alinhamento e hotpatch são detalhes de toolchain. A evidência no lab é o listing de add(), não um injector."),
      miss(
        "Detour em função da libc do host",
        "Interceptar puts global do sistema não é o exercício. O alvo é add/ApplyDamage compilados pela plataforma.",
        `/* patch libc puts */\n`,
        `#include <stdio.h>\nint lab_puts(const char *s) { return puts(s); }\nint main(void) { lab_puts("own symbol\\n"); return 0; }\n`
      )
    ),
    "restore original": studio(
      C("01_base.c", `#include <stdio.h>\n\ntypedef int (*Fn)(int);\nint orig(int x) { return x; }\nint hook(int x) { printf("h\\n"); return orig(x); }\n\nint main(void) {\n    Fn slot = orig;\n    Fn saved = slot;\n    slot = hook;\n    printf("%d\\n", slot(1));\n    slot = saved;\n    printf("%d\\n", slot(1));\n    return 0;\n}`, "Baseline → hook → baseline. Telemetria no meio. Mini EDR/AC do lab pode alertar slot != expected."),
      C("02_cmp.c", `#include <stdio.h>\n\nint main(void) {\n    puts("compare logs: hooked vs restored");\n    return 0;\n}`, "Sem o segundo run restaurado, você não sabe se o log veio do hook."),
      miss(
        "Leave the hook on as the new normal",
        "Patch permanente impede A/B e esconde regressão. Restore é parte do método científico do laboratório.",
        `slot = hook; /* forever */\n`,
        `#include <stdio.h>\nint orig(int x) { return x; }\nint main(void) {\n    int (*slot)(int) = orig;\n    printf("%d\\n", slot(2));\n    return 0;\n}`
      )
    )
  },

  "sres-reverse": {
    "source to binary": studio(
      C("01_sum.c", `#include <stdio.h>\n\nint lab_sum(int a, int b) { return a + b; }\n\nint main(void) {\n    printf("%d\\n", lab_sum(2, 2));\n    return 0;\n}`, "Compile -O0 e -O2. O source não é o listing. Compare bytes, ABI e o branch."),
      C("02_strip.c", `#include <stdio.h>\n\nstatic int hidden(int x) { return x ^ 3; }\n\nint main(void) {\n    printf("%d\\n", hidden(1));\n    return 0;\n}`, "static some da tabela de exports. Xrefs e constantes restam. Strip ≠ segurança."),
      miss(
        "Achar que o decompiler devolve o .c original",
        "Inlining e DCE apagam nomes. O C recuperado é um modelo de efeitos para confrontar com o gabarito da plataforma.",
        `/* IDA = source */\n`,
        `#include <stdio.h>\nint main(void) {\n    puts("effects + ABI, then open the lab source");\n    return 0;\n}`
      )
    ),
    "crackme method": studio(
      C("01_cmp.c", `#include <stdio.h>\n#include <string.h>\n\nstatic int lab_check(const char *g) {\n    return strcmp(g, "LAB-OK") == 0;\n}\n\nint main(void) {\n    printf("%d\\n", lab_check("LAB-OK"));\n    return 0;\n}`, "Ache a comparação no disassembly, depois o gabarito. Não é CTF de terceiros."),
      C("02_branch.c", `#include <stdio.h>\n\nint main(void) {\n    int ok = 1;\n    puts(ok ? "SUCCESS" : "INCORRECT");\n    return 0;\n}`, "O branch SUCCESS/INCORRECT é o artefato. Endereço relativo no binário próprio."),
      miss(
        "Patchar o jcc de um executável alheio",
        "O crackme é da plataforma e o source existe como gabarito. Patcher de software de terceiros está fora.",
        `/* nop the jne in someone else's binary */\n`,
        `#include <stdio.h>\nint main(void) {\n    puts("document the branch, then reveal source");\n    return 0;\n}`
      )
    ),
    "strings and imports": studio(
      C("01_str.c", `#include <stdio.h>\n\nint main(void) {\n    puts("LAB-OK");\n    puts("demo@example.local");\n    return 0;\n}`, "Strings são pistas. Confirme o load. FAKE_* marca amostra sintética."),
      C("02_imp.c", `#include <stdio.h>\n\nint main(void) {\n    printf("puts import or libc — capability list\\n");\n    return 0;\n}`, "Imports descrevem API surface. Mini EDR correlaciona sequência, não o nome sozinho."),
      miss(
        "IOC só por uma string ASCII",
        "LAB-OK aparece em docs. Combine string + xref + comportamento no sandbox.",
        `/* grepar LAB-OK e declarar malware */\n`,
        `#include <stdio.h>\nint main(void) {\n    puts("string + xref + sandbox event");\n    return 0;\n}`
      )
    ),
    "obfuscation analysis": studio(
      C("01_xor.c", `#include <stdio.h>\n\nint main(void) {\n    char s[] = { 'L'^1, 'A'^1, 0 };\n    s[0] ^= 1; s[1] ^= 1;\n    puts(s);\n    return 0;\n}`, "Encoding trivial no lab para reconhecer transformação. Recupere o fluxo, não publique packer."),
      C("02_dead.c", `#include <stdio.h>\n\nint main(void) {\n    if (0) puts("dead");\n    puts("live");\n    return 0;\n}`, "Dead code e strip atrasam leitura. Não confundir com mitigação de overflow."),
      miss(
        "Ensinar packer stealth contra AV real",
        "A aula reconhece indicadores (entropy, seção extra). Evasão operacional de produtos reais está fora do contrato.",
        `/* crypter tutorial for third-party AV */\n`,
        `#include <stdio.h>\nint main(void) {\n    puts("recognize entropy, then unpack the lab sample");\n    return 0;\n}`
      )
    ),
    "anti-analysis indicators": studio(
      C("01_flag.c", `#include <stdio.h>\n\nstatic int lab_debug;\nint main(void) {\n    printf("indicator debug=%d — document, do not evade\\n", lab_debug);\n    return 0;\n}`, "IsDebuggerPresent educacional é um bit. O aluno documenta o artefato; não escreve anti-debug para produção."),
      C("02_time.c", `#include <stdio.h>\n\nint main(void) {\n    puts("timing checks are indicators in the timeline");\n    return 0;\n}`, "Sandbox registra timing. Derrotar o detector da plataforma não é o objetivo."),
      miss(
        "Escrever anti-VM para sumir do Mini EDR",
        "Indicadores existem para o analista. Bypass de telemetria do lab quebra o método e o contrato ético.",
        `/* sleep loops to dodge the sandbox */\n`,
        `#include <stdio.h>\nint main(void) {\n    puts("log the check, then continue the analysis");\n    return 0;\n}`
      )
    )
  }
};
