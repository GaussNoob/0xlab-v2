import { cSnippet as C, studio, type TopicStudio } from "./types";

function miss(title: string, cause: string, wrong: string, right: string) {
  return {
    title,
    cause,
    wrong: C("wrong.c", wrong, "Este recorte deixa o bound, a confiança ou o budget implícitos — o invariante de segurança some."),
    corrected: C("ok.c", right, "A correção torna capacidade, validação ou telemetria visíveis no mesmo experimento.")
  };
}

export const cyberStudios: Readonly<Record<string, Readonly<Record<string, TopicStudio>>>> = {
  "sec-model": {
    "threat model": studio(
      C("01_flow.c", `#include <stdio.h>\n\nint main(void) {\n    puts("client bytes -> parser -> dispatcher -> files");\n    return 0;\n}`, "O modelo nomeia fluxo, asset e boundary. Sem diagrama, 'ameaça' é slogan."),
      C("02_abuse.c", `#include <stdio.h>\n#include <string.h>\n\nint in_workspace(const char *path) {\n    return path[0] != '.' && strstr(path, "..") == NULL;\n}\n\nint main(void) {\n    printf("%d %d\\n", in_workspace("a.txt"), in_workspace("../x"));\n    return 0;\n}`, "Abuse case: path escape. Controle: rejeitar .. . Evidência: teste que o hostil falha."),
      miss(
        "Checklist de ameaças sem arquitetura",
        "STRIDE genérico não diz onde validar. Cada ameaça precisa de um fluxo, um owner e um teste no laboratório.",
        `/* 'temos XSS, SQLi, overflow' numa lista sem sistema */\n`,
        `#include <stdio.h>\nint main(void) {\n    puts("asset=workspace files boundary=parser");\n    return 0;\n}`
      )
    ),
    "attack surface": studio(
      C("01_ports.c", `#include <stdio.h>\n\nint main(void) {\n    puts("surface: argv, file, socket, plugin");\n    return 0;\n}`, "Superfície é toda entrada. Remova o caminho antes de 'protegê-lo' com um parser extra."),
      C("02_parse.c", `#include <stdio.h>\n\nint accept_len(unsigned n) { return n > 0 && n <= 64; }\n\nint main(void) {\n    printf("%d %d\\n", accept_len(8), accept_len(9999));\n    return 0;\n}`, "Cada parser é superfície. Limite max_frame no contrato, não no comentário."),
      miss(
        "Contar só a API HTTP e ignorar arquivos locais",
        "Config, plugins e sockets de debug também cruzam confiança. O modelo inclui operadores e dependências.",
        `/* superfície = porta 443 */\n`,
        `#include <stdio.h>\nint main(void) {\n    puts("enumerate files, env, ipc, admin sockets");\n    return 0;\n}`
      )
    ),
    trust: studio(
      C("01_bound.c", `#include <stdio.h>\n\nint trusted_uid = 0;\nint peer_uid = 1000;\n\nint main(void) {\n    printf("trust changes at uid %d -> %d\\n", trusted_uid, peer_uid);\n    return 0;\n}`, "Trust é contextual. Processo local não valida bytes de um socket."),
      C("02_authz.c", `#include <stdio.h>\n\nint allow(int auth, int op) { return auth && op == 1; }\n\nint main(void) {\n    printf("%d\\n", allow(1, 1));\n    return 0;\n}`, "Autenticar ≠ autorizar. A ação sensível checa principal, recurso e operação."),
      miss(
        "Tratar TLS como validação do payload",
        "Criptografia do transporte não torna o JSON um comando honesto. O parser ainda precisa de gramática e limites.",
        `/* 'veio no HTTPS, então o path é seguro' */\n`,
        `#include <stdio.h>\nint main(void) {\n    puts("TLS then parse then authorize");\n    return 0;\n}`
      )
    ),
    risk: studio(
      C("01_score.c", `#include <stdio.h>\n\nint main(void) {\n    int impact = 3, exposure = 2;\n    printf("priority=%d\\n", impact * exposure);\n    return 0;\n}`, "Risco combina impacto e exposição com incerteza escrita. Número sem critério de aceite não prioriza."),
      C("02_accept.c", `#include <stdio.h>\n\nint main(void) {\n    puts("accepted risk: review date + owner + assumption");\n    return 0;\n}`, "Risco aceito tem data de revisão. Senão vira dívida invisível."),
      miss(
        "Priorizar só pela gravidade CVSS sem contexto",
        "Um crash local em CLI de laboratório não empata com RCE na fronteira de rede. O modelo da plataforma pesa reachability.",
        `/* todo CVE 9.8 vira p0 mesmo sem listener */\n`,
        `#include <stdio.h>\nint main(void) {\n    puts("severity x reachability x detectability");\n    return 0;\n}`
      )
    )
  },

  "sec-memory": {
    "unsafe C APIs": studio(
      C("01_strcpy.c", `#include <stdio.h>\n#include <string.h>\n\nvoid bounded(char *dst, unsigned cap, const char *src) {\n    if (cap == 0) return;\n    size_t n = strnlen(src, cap);\n    if (n == cap) n = cap - 1;\n    memcpy(dst, src, n);\n    dst[n] = 0;\n}\n\nint main(void) {\n    char b[8];\n    bounded(b, sizeof b, "hello");\n    puts(b);\n    return 0;\n}`, "Destino declara capacidade. strcpy esconde o comprimento na origem — o contrato some."),
      C("02_gets.c", `#include <stdio.h>\n\nint main(void) {\n    char b[8];\n    if (fgets(b, sizeof b, stdin) == NULL) return 1;\n    fputs(b, stdout);\n    return 0;\n}`, "gets não existe no contrato seguro. fgets recebe sizeof dest. O laboratório reproduz o unbounded só com sanitizer."),
      miss(
        "Trocar strcpy por sprintf sem tamanho",
        "sprintf(dst, \"%s\", src) continua unbounded. snprintf precisa do cap do destino e do retorno checado.",
        `char b[8]; sprintf(b, \"%s\", src);\n`,
        `#include <stdio.h>\nint main(void) {\n    char b[8];\n    snprintf(b, sizeof b, \"%s\", \"ok\");\n    puts(b);\n    return 0;\n}`
      )
    ),
    overflow: studio(
      C("01_idx.c", `#include <stdio.h>\n\nint at(const int *a, int n, int i) {\n    if (i < 0 || i >= n) return -1;\n    return a[i];\n}\n\nint main(void) {\n    int xs[2] = { 1, 2 };\n    printf("%d\\n", at(xs, 2, 1));\n    return 0;\n}`, "Overflow espacial: índice fora do objeto. A correção é o predicado i < n, não um buffer maior."),
      C("02_copy.c", `#include <stdio.h>\n#include <string.h>\n\nint main(void) {\n    char d[4] = {0};\n    memcpy(d, "ab", 2);\n    puts(d);\n    return 0;\n}`, "memcpy com n derivado do destino. n da origem hostil é o bug clássico do parser."),
      miss(
        "Corrigir aumentando o array",
        "Margem só desloca o limite. O invariante é: toda escrita cabe no objeto vivo com comprimento verificado.",
        `char b[8]; strcpy(b, input); /* vira char b[64] e segue strcpy */\n`,
        `#include <stdio.h>\n#include <string.h>\nint main(void) {\n    char b[8];\n    snprintf(b, sizeof b, \"%s\", \"ab\");\n    puts(b);\n    return 0;\n}`
      )
    ),
    UAF: studio(
      C("01_life.c", `#include <stdio.h>\n#include <stdlib.h>\n\nint main(void) {\n    int *p = malloc(sizeof *p);\n    if (!p) return 1;\n    *p = 7;\n    printf("%d\\n", *p);\n    free(p);\n    p = NULL;\n    return 0;\n}`, "Free encerra o direito de uso. NULL depois impede o dangling óbvio; ASan pega o que o NULL não cobre."),
      C("02_owner.c", `#include <stdio.h>\n#include <stdlib.h>\n\nstruct Buf { char *p; };\nvoid drop(struct Buf *b) { free(b->p); b->p = NULL; }\n\nint main(void) {\n    struct Buf b = { malloc(4) };\n    drop(&b);\n    printf("%d\\n", b.p == NULL);\n    return 0;\n}`, "Ownership explícito: um drop. UAF nasce quando outro alias continua o acesso."),
      miss(
        "Usar o ponteiro 'só para logar' depois do free",
        "O endereço numérico pode já ser outro objeto. Sanitizer quarantine aumenta a chance de detectar; a correção é não usar.",
        `free(p); printf(\"%p\\n\", (void *)p); *p = 1;\n`,
        `#include <stdio.h>\n#include <stdlib.h>\nint main(void) {\n    int *p = malloc(sizeof *p);\n    if (!p) return 1;\n    *p = 1;\n    free(p);\n    p = NULL;\n    printf("dropped\\n");\n    return 0;\n}`
      )
    ),
    "integer bounds": studio(
      C("01_mul.c", `#include <stdio.h>\n#include <stdint.h>\n\nint mul_ok(uint32_t n, uint32_t sz, uint32_t *out) {\n    if (sz != 0 && n > UINT32_MAX / sz) return 0;\n    *out = n * sz;\n    return 1;\n}\n\nint main(void) {\n    uint32_t x;\n    printf("%d\\n", mul_ok(4, 8, &x));\n    return 0;\n}`, "nmemb*size wrapeia. Cheque antes de malloc. O bound não é o valor depois do wrap."),
      C("02_add.c", `#include <stdio.h>\n#include <stddef.h>\n\nint add_ok(size_t a, size_t b, size_t cap) {\n    return a <= cap && b <= cap - a;\n}\n\nint main(void) {\n    printf("%d\\n", add_ok(3, 4, 8));\n    return 0;\n}`, "offset+len usa subtração contra cap. Somar primeiro e comparar com cap falha no wrap."),
      miss(
        "Confiar no malloc(n*size) sem saturating check",
        "Se n*size wrapeia para um valor pequeno, o heap cabe e o loop escreve além. ASan ajuda; aritmética verificada evita a classe.",
        `p = malloc(n * size); /* n hostil */\n`,
        `#include <stdio.h>\n#include <stdint.h>\nint main(void) {\n    uint32_t n = 4, sz = 8, bytes;\n    int ok = !(sz && n > UINT32_MAX / sz);\n    bytes = ok ? n * sz : 0;\n    printf("%u\\n", bytes);\n    return ok ? 0 : 1;\n}`
      )
    ),
    ASLR: studio(
      C("01_ptr.c", `#include <stdio.h>\n\nint main(void) {\n    int x = 0;\n    printf("%p\\n", (void *)&x);\n    return 0;\n}`, "O endereço muda entre execuções se o ASLR estiver ativo. Não é correção de overflow: é custo para o atacante."),
      C("02_pie.c", `#include <stdio.h>\n\nstatic int g;\n\nint main(void) {\n    printf("g=%p main=%p\\n", (void *)&g, (void *)(void (*)(void))main);\n    return 0;\n}`, "PIE torna o executável relocável. Leak de endereço reduz o ASLR. Combine com NX e correção do bug."),
      miss(
        "Usar ASLR como se fosse o patch",
        "Randomização não restaura bounds. O laboratório corrige a escrita inválida e depois verifica PIE/NX no artefato.",
        `/* 'tem ASLR, overflow ok' */\n`,
        `#include <stdio.h>\nint main(void) {\n    puts("fix the bug, then verify PIE/NX");\n    return 0;\n}`
      )
    )
  },

  "sec-protocol": {
    fuzzing: studio(
      C("01_harness.c", `#include <stddef.h>\n#include <stdint.h>\n\nint parse(const uint8_t *d, size_t n);\n\nint LLVMFuzzerTestOneInput(const uint8_t *d, size_t n) {\n    (void)parse(d, n);\n    return 0;\n}\n\nint parse(const uint8_t *d, size_t n) {\n    return n > 0 && d[0] != 0xFF;\n}\n\nint main(void) {\n    unsigned char s[] = { 1, 2 };\n    return parse(s, sizeof s) ? 0 : 1;\n}`, "Harness determinístico, sem rede. Oráculo = sanitizer + assert. Comece na função pura."),
      C("02_budget.c", `#include <stdio.h>\n\nint too_big(unsigned n) { return n > 64u * 1024u; }\n\nint main(void) {\n    printf("%d\\n", too_big(8));\n    return 0;\n}`, "Budget de bytes no parser. Fuzz sem limite só encontra OOM do próprio harness."),
      miss(
        "Fuzzar o processo inteiro na primeira semana",
        "Ruído e lentidão. Isole o parse, reinicie estado, depois suba sockets do lab.",
        `/* fuzz bind+accept+filesystem juntos */\n`,
        `#include <stdio.h>\nint main(void) {\n    puts("fuzz parse() then the server");\n    return 0;\n}`
      )
    ),
    parsing: studio(
      C("01_once.c", `#include <stdio.h>\n#include <string.h>\n\nint parse_u8(const char *s, unsigned *out) {\n    if (!s || s[0] < '0' || s[0] > '9' || s[1] != 0) return 0;\n    *out = (unsigned)(s[0] - '0');\n    return 1;\n}\n\nint main(void) {\n    unsigned v;\n    printf("%d\\n", parse_u8("7", &v) && v == 7);\n    return 0;\n}`, "Parse uma vez para valor canônico. Não misture scanner e executor no mesmo loop hostil."),
      C("02_trail.c", `#include <stdio.h>\n\nint exact(const char *s, int n, int used) { return used == n; }\n\nint main(void) {\n    printf("%d\\n", exact("ab", 2, 2));\n    return 0;\n}`, "Trailing bytes rejeitados. Parser que ignora o resto aceita smuggling."),
      miss(
        "Validar com regex depois de já ter executado o comando",
        "Autorização e gramática vêm antes do efeito. Checar 'depois' deixa a janela de bug.",
        `system(cmd); if (!looks_safe(cmd)) return;\n`,
        `#include <stdio.h>\nint looks_safe(const char *s) { return s && s[0] != ';'; }\nint main(void) {\n    const char *cmd = "x";\n    if (!looks_safe(cmd)) return 1;\n    puts(cmd);\n    return 0;\n}`
      )
    ),
    DoS: studio(
      C("01_depth.c", `#include <stdio.h>\n\nint nest_ok(int depth) { return depth >= 0 && depth <= 16; }\n\nint main(void) {\n    printf("%d\\n", nest_ok(3));\n    return 0;\n}`, "Recursão e JSON profundos. Budget de profundidade é controle, não micro-otimização."),
      C("02_time.c", `#include <stdio.h>\n\nint main(void) {\n    puts("timeout per request + max bytes");\n    return 0;\n}`, "DoS algorítmico: poucas requests, muito CPU. Rate limit sem limite interno não basta."),
      miss(
        "Só limitar requisições por segundo",
        "Uma mensagem gigante ou um zip bomb passa no rate limit. Limite trabalho por operação (bytes, objetos, tempo).",
        `/* 10 req/s, body ilimitado */\n`,
        `#include <stdio.h>\nint main(void) {\n    unsigned max_frame = 65536;\n    printf("max_frame=%u\\n", max_frame);\n    return 0;\n}`
      )
    ),
    auth: studio(
      C("01_id.c", `#include <stdio.h>\n#include <string.h>\n\nint token_ok(const char *t) { return t && strcmp(t, "lab") == 0; }\n\nint main(void) {\n    printf("%d\\n", token_ok("lab"));\n    return 0;\n}`, "Auth prova identidade neste lab. Token estático é pedagógico; produção usa segredo e expiração."),
      C("02_replay.c", `#include <stdio.h>\n\nint nonce_seen;\nint accept_nonce(int n) {\n    if (nonce_seen == n) return 0;\n    nonce_seen = n;\n    return 1;\n}\n\nint main(void) {\n    printf("%d %d\\n", accept_nonce(1), accept_nonce(1));\n    return 0;\n}`, "Anti-replay: nonce/seq. Autorização no servidor para cada ação sensível."),
      miss(
        "Confundir sessão autenticada com autorização no recurso",
        "Login não permite apagar qualquer arquivo. Cheque principal + recurso + operação no lado que não confia no cliente.",
        `if (logged_in) delete(path_from_user);\n`,
        `#include <stdio.h>\nint can_delete(int uid, int owner) { return uid == owner; }\nint main(void) {\n    printf("%d\\n", can_delete(1, 1));\n    return 0;\n}`
      )
    )
  },

  "sec-hardening": {
    hardening: studio(
      C("01_flags.c", `#include <stdio.h>\n\nint main(void) {\n    puts("gates: pie nx canary sanitizer tests");\n    return 0;\n}`, "Flags no source não bastam. Inspecione o artefato: PIE, NX, canary, CFG/CFI se a toolchain cobrir."),
      C("02_werror.c", `#include <stdio.h>\n\nint main(void) {\n    int x = 1;\n    printf("%d\\n", x);\n    return 0;\n}`, "Warnings as errors no CI. Sanitizers nos testes. Produção mantém mitigações compatíveis com o threat model."),
      miss(
        "Marcar hardening por checkbox sem ler o binário",
        "Uma lib ligada sem PIE reduz a cobertura. Verifique headers e mappings do executável implantado.",
        `/* 'compilamos com -fstack-protector no README' */\n`,
        `#include <stdio.h>\nint main(void) {\n    puts("inspect the shipped binary");\n    return 0;\n}`
      )
    ),
    sandbox: studio(
      C("01_min.c", `#include <stdio.h>\n\nint main(void) {\n    puts("workspace-only fs, deny net, drop caps");\n    return 0;\n}`, "Least privilege desde o parser arriscado. Canal estreito para o processo pai."),
      C("02_fail.c", `#include <stdio.h>\n\nint open_outside(void) { return -1; }\n\nint main(void) {\n    printf("denied=%d\\n", open_outside());\n    return 0;\n}`, "Sandbox que não falha visível não está testada. Negue um path e registre o erro esperado."),
      miss(
        "Aplicar sandbox só no deploy",
        "App que assume filesystem amplo torna a redução um rewrite. Projete capabilities no laboratório.",
        `/* funciona no laptop root, 'depois a gente restringe' */\n`,
        `#include <stdio.h>\nint main(void) {\n    puts("design the deny-by-default profile first");\n    return 0;\n}`
      )
    ),
    telemetry: studio(
      C("01_event.c", `#include <stdio.h>\n\nint main(void) {\n    puts("event=reject path=.. result=deny corr=lab-1");\n    return 0;\n}`, "Quem, o quê, resultado, correlação. Sem secrets. Telemetria prova o controle."),
      C("02_redact.c", `#include <stdio.h>\n\nint main(void) {\n    puts("token=REDACTED");\n    return 0;\n}`, "Redação é parte do contrato. Log com senha vira incidente."),
      miss(
        "Logar o payload hostil completo em produção",
        "PII e secrets vazam. No lab, payloads sintéticos; em produção, hash/tamanho/motivo.",
        `printf("body=%s\\n", user_body);\n`,
        `#include <stdio.h>\nint main(void) {\n    printf("body_len=%d reason=overflow\\n", 12);\n    return 0;\n}`
      )
    ),
    response: studio(
      C("01_play.c", `#include <stdio.h>\n\nint main(void) {\n    puts("contain collect eradicate recover learn");\n    return 0;\n}`, "Playbook antes do incidente: autoridade, evidência, rollback. Exercício no lab com evento sintético."),
      C("02_gate.c", `#include <stdio.h>\n\nint main(void) {\n    puts("shipped artifact hash matches CI");\n    return 0;\n}`, "Resposta confirma que o binário é o que passou nos gates. Senão você mitiga o fantasma."),
      miss(
        "Apagar logs para 'limpar' o exercício",
        "Preservar evidência é o trabalho. Sandbox descartável ≠ destruir a timeline do achado.",
        `/* rm -rf logs depois do crash */\n`,
        `#include <stdio.h>\nint main(void) {\n    puts("archive timeline then reset sandbox");\n    return 0;\n}`
      )
    )
  }
};
