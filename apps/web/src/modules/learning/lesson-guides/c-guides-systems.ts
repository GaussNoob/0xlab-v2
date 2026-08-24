import { cSnippet as C, guide, studio, type GuideMap } from "./types";

function mistake(title: string, cause: string, wrong: ReturnType<typeof C>, corrected: ReturnType<typeof C>) {
  return { title, cause, wrong, corrected };
}

export const cSystemsGuides: GuideMap = {
  "c-structs": guide({
    thesis: "struct agrupa campos com offsets e padding definidos pela ABI. union sobrepõe storage. enum nomeia inteiros. typedef cria um sinônimo, não um tipo novo no sistema de tipos de C.",
    context: [
      "O layout não é 'a soma dos sizeof dos campos'. Alinhamento insere padding interno e final. offsetof e sizeof são as medições; memcpy da struct bruta não é um protocolo de rede.",
      "Ponteiro para struct usa ->. Copiar struct copia todos os bytes inclusive padding indeterminado — por isso memcmp em structs é frágil. unions exigem que você saiba qual membro está ativo; ler outro pode ser aliasing/UB dependendo do caso."
    ],
    flow: ["campos", "alinhamento", "padding", "objeto", "offset + load"],
    topicNotes: {
      struct: "Membros são alocados em ordem com padding para satisfazer o alinhamento de cada um e o da struct inteira. Inicialize com designators C99. Ponteiros para struct não prolongam o lifetime do objeto apontado.",
      union: "Todos os membros começam no mesmo endereço. O tamanho é o do maior, alinhado. Use union para reinterpretar bytes só com regras claras (unsigned char, memcpy) — não como cast mágico entre tipos incompatíveis.",
      enum: "enum nomeia constantes inteiras. O tipo da enumeração tem tamanho escolhido pela implementação. enum class não existe em C; valores vazam para o escopo. Um valor fora dos enumerators ainda pode caber no tipo subjacente.",
      typedef: "typedef int meters_t; não impede passar um int cru. É documentação e economia de sintaxe, especialmente para ponteiros de função e structs. O header deve typedef uma vez; o .c inclui o header."
    },
    code: {
      language: "c",
      filename: "point.c",
      source: `#include <stdio.h>
#include <stddef.h>

typedef struct {
    int x;
    int y;
} Point;

int main(void) {
    Point p = { .x = 2, .y = 5 };
    printf("x=%d sizeof=%zu\\n", p.x, sizeof p);
    return 0;
}`,
      explanation: "Point é um tipo via typedef de struct anônima. Designators deixam a inicialização explícita. Meça sizeof; não adivinhe."
    },
    mechanics: [
      { title: "Colocar campos", detail: "O compilador atribui offsets crescentes respeitando alignof de cada membro." },
      { title: "Preencher", detail: "Bytes de padding ficam indeterminados a menos que você zere o objeto." },
      { title: "Acessar", detail: "p.field ou ptr->field vira um load/store em base+offset com a largura do campo." },
      { title: "Passar", detail: "Structs pequenas podem ir em registradores; maiores na stack. A ABI decide, não o source." }
    ],
    invariants: [
      "offsetof + sizeof(campo) não atravessa o membro seguinte sem contar padding.",
      "Toda struct copiada ou persistida tem política para padding e endianness.",
      "union: um membro ativo por vez, salvo técnicas definidas (unsigned char)."
    ],
    pitfalls: [
      { title: "Serializar struct com fwrite da memória", detail: "Padding, endian e alinhamento mudam entre compiladores. Grave campos explicitamente." },
      { title: "Assumir sizeof(struct {char; int}) == 5", detail: "int exige alinhamento; o tamanho costuma ser 8 neste modelo comum." }
    ],
    practice: {
      prompt: "Modele um contato (nome, id, flags) e imprima layout.",
      tasks: ["Mostre sizeof, offsetof e um dump hex dos bytes.", "Reordene campos e compare padding.", "Grave e leia um formato binário explícito, não a struct crua."],
      evidence: "Tabela de offsets e um arquivo com magic/version/length."
    },
    examplesByTopic: {
      struct: studio(
        C("01_struct.c", `#include <stdio.h>\n\nstruct Point { int x; int y; };\n\nint main(void) {\n    struct Point p = { 1, 2 };\n    printf("%d %d\\n", p.x, p.y);\n    return 0;\n}`, "Dois ints. Acesso por ponto. Sem typedef o tipo se chama struct Point."),
        C("02_ptr.c", `struct Point { int x; int y; };\nvoid move(struct Point *p, int dx) {\n    if (!p) return;\n    p->x += dx;\n}\n`, "-> desreferencia e seleciona campo. Equivale a (*p).x."),
        mistake(
          "Retornar ponteiro para struct local",
          "O objeto automatico morre no return. O caller recebe dangling, idêntico ao caso do int local.",
          C("ret_local.c", `struct Point *make(void) {\n    struct Point p = { 1, 2 };\n    return &p;\n}\n`, "Endereço de frame que termina."),
          C("ret_value.c", `struct Point make(void) {\n    struct Point p = { 1, 2 };\n    return p;\n}\n`, "Retorne a struct por valor ou preencha um out-parameter do caller.")
        )
      ),
      union: studio(
        C("01_union.c", `#include <stdio.h>\n#include <stdint.h>\n\nunion Bits32 {\n    uint32_t u;\n    uint8_t b[4];\n};\n\nint main(void) {\n    union Bits32 x;\n    x.u = 0x01020304;\n    printf("%02x\\n", x.b[0]);\n    return 0;\n}`, "Em little endian b[0] tende a ser 04. Isso ilustra bytes; para código portátil, use shifts, não union como parser de protocolo."),
        C("02_tag.c", `struct Value {\n    enum { INT, FLOAT } tag;\n    union { int i; float f; } as;\n};\n`, "Tagged union: o enum diz qual membro ler. Sem a tag, o leitor não tem contrato."),
        mistake(
          "Escrever int e ler float 'para converter'",
          "Type punning via union tem regras estreitas e não substitui uma conversão. Bits de int não são o float com o mesmo valor matemático.",
          C("pun.c", `union U { int i; float f; } u;\nu.i = 1;\nprintf("%f\\n", u.f);\n`, "Imprime um float cujos bits são os de 1, não 1.0f."),
          C("convert.c", `float f = (float)1;\n`, "Conversão de valor, não reinterpretação de bits. Para bits, memcpy para uint32_t.")
        )
      ),
      enum: studio(
        C("01_enum.c", `#include <stdio.h>\n\nenum Color { RED, GREEN, BLUE };\n\nint main(void) {\n    enum Color c = GREEN;\n    printf("%d\\n", c);\n    return 0;\n}`, "RED=0, GREEN=1, BLUE=2 por omissão. O valor é um inteiro e pode ir a printf %d."),
        C("02_explicit.c", `enum Flag {\n    NONE = 0,\n    READ = 1 << 0,\n    WRITE = 1 << 1\n};\n`, "Enums como flags exigem disciplina: combinação READ|WRITE pode não ser um enumerator nomeado."),
        mistake(
          "Usar enum como se invalidasse outros ints",
          "c = 99 é permitido se 99 couber no tipo. Validação é sua: switch com default ou tabela.",
          C("trust.c", `enum Color { RED, GREEN };\nenum Color c = 99;\n`, "Compila; o valor não é um cor conhecida."),
          C("validate.c", `int parse_color(int v, enum Color *out) {\n    if (v != RED && v != GREEN) return 0;\n    *out = (enum Color)v;\n    return 1;\n}\n`, "Aceite só enumerators documentados.")
        )
      ),
      typedef: studio(
        C("01_typedef.c", `typedef unsigned char byte;\n\nbyte mask = 0xFF;\n`, "byte é sinônimo de unsigned char. Ajuda a ler buffers, mas ainda é unsigned char para o compilador."),
        C("02_fnptr.c", `typedef int (*binop)(int, int);\n\nint add(int a, int b) { return a + b; }\n\nint apply(binop f, int a, int b) {\n    return f(a, b);\n}\n`, "typedef em ponteiro de função evita a sintaxe hostil no meio dos parâmetros."),
        mistake(
          "typedef de ponteiro que esconde const e ownership",
          "typedef char *string; faz const string virar char * const, não const char *. O qualifier se aplica ao ponteiro, não ao char.",
          C("hidden.c", `typedef char *string;\nvoid f(const string s);\n`, "s é um ponteiro const para char mutável — o oposto do que o nome sugere."),
          C("explicit.c", `void f(const char *s);\n`, "Escreva const char * na API pública. typedef de ponteiro raramente vale o risco.")
        )
      )
    }
  }),

  "c-memory": guide({
    thesis: "Stack e heap são políticas de lifetime sobre o mesmo espaço virtual. malloc devolve bytes alinhados sem tipo; o programa instala o tipo, a inicialização e o free correspondente. Erros de memória são quase sempre lifetime, bounds ou double free.",
    context: [
      "Objetos automáticos nascem e morrem com o bloco. malloc pede ao allocator, que pede páginas ao SO. calloc zera; realloc pode mover. free não apaga o ponteiro da sua variável — você deve zerá-lo se o contrato for 'não usar depois'.",
      "Leak não é o único bug: use-after-free, double free, overflow de tamanho em nmemb * size e realloc que perde o bloco antigo no ponteiro original são a tríade clássica. ASan torna isso evidência."
    ],
    flow: ["pedido", "allocator", "bloco virtual", "objeto tipado", "uso", "free"],
    topicNotes: {
      "stack vs heap": "A stack guarda frames: retornos, locais, spills. É rápida e limitada. O heap serve tamanhos e lifetimes que não cabem no frame. Um ponteiro não 'é' stack ou heap: a região é do objeto apontado.",
      "malloc calloc realloc free": "malloc(size) pode devolver NULL. Nunca use o resultado sem teste. calloc(nmemb, size) zera e ajuda a evitar overflow se a libc validar o produto. realloc(NULL, n) equivale a malloc. Guarde o resultado em temporário.",
      "ownership em C": "Cada bloco tem um owner. Aliases observam. A função que recebe um ponteiro precisa do contrato: empresta, toma, ou devolve novo. Arena e pool concentram um free. Sem contrato, leak e UAF são questão de tempo.",
      "erros de memória": "Overflow escreve fora do objeto. UAF usa depois de free. Double free devolve o mesmo bloco duas vezes. Wild pointer nunca foi válido. Um sanitizer aponta a primeira violação; o crash final pode ser outro lugar."
    },
    code: {
      language: "c",
      filename: "dup.c",
      source: `#include <stdlib.h>
#include <string.h>

char *duplicate(const char *src) {
    if (!src) return NULL;
    size_t n = strlen(src) + 1;
    char *out = malloc(n);
    if (!out) return NULL;
    memcpy(out, src, n);
    return out;
}`,
      explanation: "O caller vira owner de out e deve free. n inclui o NUL. Falha de malloc não toca src."
    },
    mechanics: [
      { title: "Pedir bloco", detail: "O allocator encontra um intervalo livre ou pede mais memória virtual ao kernel." },
      { title: "Entregar ponteiro", detail: "O endereço é alinhado para qualquer tipo objeto padrão; metadados ficam fora da sua vista." },
      { title: "Usar como T", detail: "Você escreve objetos T no intervalo [p, p+count). A CPU não sabe o tipo C." },
      { title: "Devolver", detail: "free lê metadados, junta blocos e torna o endereço inválido para o programa." }
    ],
    invariants: [
      "Todo malloc bem-sucedido tem um free no caminho, inclusive nos erros.",
      "count * sizeof(T) é checado contra overflow antes de alocar.",
      "Ponteiro dangling não é dereferenceado nem passado a free de novo."
    ],
    pitfalls: [
      { title: "p = realloc(p, n) na falha", detail: "Se realloc falha, p original continua válido; sobrescrever p perde o bloco." },
      { title: "sizeof(ponteiro) no malloc", detail: "malloc(sizeof p) aloca 8 bytes, não o array. Use sizeof *p * count." }
    ],
    practice: {
      prompt: "Implemente um vetor de ints com reserve, push e destroy.",
      tasks: ["Cresça com temporário no realloc.", "Rejeite índice inválido.", "Rode sob ASan com push em loop e destroy duplo seguro."],
      evidence: "Testes de crescimento, falha injetada de realloc e destroy em lista vazia."
    },
    examplesByTopic: {
      "stack vs heap": studio(
        C("01_stack.c", `#include <stdio.h>\n\nint main(void) {\n    int local = 5;\n    printf("%p\\n", (void *)&local);\n    return 0;\n}`, "local vive no frame de main. O endereço muda com ASLR; o lifetime termina no return."),
        C("02_heap.c", `#include <stdio.h>\n#include <stdlib.h>\n\nint main(void) {\n    int *p = malloc(sizeof *p);\n    if (!p) return 1;\n    *p = 5;\n    printf("%d\\n", *p);\n    free(p);\n    return 0;\n}`, "O int vive até free. p na stack só guarda o endereço. Depois de free, não leia *p."),
        mistake(
          "Achar que o ponteiro 'está no heap'",
          "p é um objeto automático. O bloco apontado é que foi alocado. Confundir os dois leva a free(&local) ou a vazar o bloco.",
          C("free_stack.c", `int x = 1;\nfree(&x);\n`, "free de objeto que não veio de malloc é undefined behavior."),
          C("free_heap.c", `int *p = malloc(sizeof *p);\nif (p) { *p = 1; free(p); }\n`, "Só devolva ao allocator o que ele entregou.")
        )
      ),
      "malloc calloc realloc free": studio(
        C("01_malloc.c", `#include <stdlib.h>\n\nint *ints(size_t n) {\n    if (n > ((size_t)-1) / sizeof(int)) return NULL;\n    int *p = malloc(n * sizeof *p);\n    return p;\n}`, "Cheque o produto antes. malloc não zera. O caller inicializa ou usa calloc."),
        C("02_realloc.c", `#include <stdlib.h>\n\nint grow(int **p, size_t *cap, size_t need) {\n    if (need <= *cap) return 1;\n    int *nbuf = realloc(*p, need * sizeof *nbuf);\n    if (!nbuf) return 0;\n    *p = nbuf;\n    *cap = need;\n    return 1;\n}`, "realloc em temporário. Só então publica o novo ponteiro e a nova capacidade."),
        mistake(
          "Ignorar NULL de malloc",
          "Em sistemas com overcommit o NULL pode ser raro; ainda é o contrato. *NULL é UB e ASan pega o caso de teste.",
          C("no_check.c", `int *p = malloc(16);\n*p = 1;\n`, "Se malloc falha, o store explode."),
          C("check.c", `int *p = malloc(16);\nif (!p) return NULL;\n*p = 1;\n`, "Falha vira erro da API, não crash aleatório.")
        )
      ),
      "ownership em C": studio(
        C("01_owner.c", `#include <stdlib.h>\n\ntypedef struct {\n    int *data;\n    size_t size;\n} Ints;\n\nvoid ints_free(Ints *v) {\n    if (!v) return;\n    free(v->data);\n    v->data = NULL;\n    v->size = 0;\n}`, "Uma função de destruição deixa o objeto em estado seguro para destroy idempotente."),
        C("02_borrow.c", `int first(const Ints *v) {\n    if (!v || !v->data || v->size == 0) return 0;\n    return v->data[0];\n}`, "first empresta. Não dá free. const documenta ausência de mutação dos elementos via este ponteiro."),
        mistake(
          "Dois owners para o mesmo malloc",
          "Se A e B ambos chamam free no mesmo endereço, o segundo é double free. Ownership compartilhado em C exige um único destructor ou um refcount explícito.",
          C("alias_free.c", `int *p = malloc(4);\nint *q = p;\nfree(p);\nfree(q);\n`, "q era alias, não owner segundo."),
          C("one_owner.c", `int *p = malloc(4);\nfree(p);\np = NULL;\n`, "Um free. Aliases devem ser considerados inválidos após o owner liberar.")
        )
      ),
      "erros de memória": studio(
        C("01_uaf.c", `/* NÃO execute como 'certo' — é o anti-exemplo da aula */\nint *p = malloc(sizeof *p);\nfree(p);\n*p = 1; /* use-after-free */\n`, "Depois de free o objeto acabou. ASan relata stack de alloc/free/use."),
        C("02_safe.c", `#include <stdlib.h>\n\nvoid use(int *p) {\n    if (!p) return;\n    *p = 1;\n}\n\nint main(void) {\n    int *p = malloc(sizeof *p);\n    if (!p) return 1;\n    use(p);\n    free(p);\n    p = NULL;\n    use(p);\n    return 0;\n}`, "NULL depois de free transforma UAF em no-op se todas as funções checam. Não é mágico: aliases ainda dangling."),
        mistake(
          "Double free 'para garantir'",
          "free já devolveu o bloco. Chamar de novo corrompe o allocator. Idempotência vem de zerar o ponteiro e checar NULL — free(NULL) é definido e não faz nada.",
          C("double.c", `free(p);\nfree(p);\n`, "Segundo free é UB se p não era NULL."),
          C("once.c", `free(p);\np = NULL;\nfree(p);\n`, "O segundo free é livre porque p é NULL.")
        )
      )
    }
  }),

  "c-files": guide({
    thesis: "FILE* é um handle com buffer na libc sobre descritores do kernel. Texto e binário são políticas de interpretação dos mesmos bytes. Bitwise opera nos bits do objeto inteiro; const/static/extern/volatile qualificam acesso e linkage, não 'otimizações opcionais'.",
    context: [
      "fopen pode falhar. fread/fwrite devolvem itens transferidos, não uma promessa de completar o pedido. fclose também pode falhar em buffered writes. fflush não é fsync.",
      "Operadores & | ^ ~ << >> exigem unsigned para deslocamentos portáteis. volatile diz ao compilador que o objeto pode mudar fora do fluxo C visível — MMIO, signals, setjmp — e não substitui atomics em C11 para threads."
    ],
    flow: ["buffer do processo", "FILE*", "syscall", "página de cache", "dispositivo"],
    topicNotes: {
      "arquivos texto": "Modo texto pode traduzir newlines no Windows. Leia linhas com fgets e um buffer limitado. fscanf em arquivo hostil sofre os mesmos problemas de scanf. Trate EOF e erro com feof/ferror.",
      "arquivos binários": "Abra com \"rb\"/\"wb\". Grave um header (magic, versão, tamanho) e depois o payload. Inteiros em endian explícito. Nunca confie em sizeof(struct) no disco.",
      bitwise: "Máscaras extraem campos. Shifts de quantidade >= largura ou de signed negativo são armadilhas. Prefira unsigned e constantes uint32_t em protocolos e flags.",
      "const static volatile": "const: não escreva por aquele lvalue. static: linkage ou lifetime conforme o contexto. extern: declaração. volatile: cada acesso ao objeto é I/O observável para o compilador, não uma barreira de memória para outros cores."
    },
    code: {
      language: "c",
      filename: "copy_chunk.c",
      source: `#include <stdio.h>

int copy_file(const char *from, const char *to) {
    FILE *in = fopen(from, "rb");
    FILE *out = fopen(to, "wb");
    if (!in || !out) { if (in) fclose(in); if (out) fclose(out); return 0; }
    char buf[4096];
    size_t n;
    while ((n = fread(buf, 1, sizeof buf, in)) > 0) {
        if (fwrite(buf, 1, n, out) != n) { fclose(in); fclose(out); return 0; }
    }
    int ok = ferror(in) == 0;
    fclose(in);
    fclose(out);
    return ok;
}`,
      explanation: "Binário, loop de chunks, checagem de short write e ferror. Ainda falta tratar fclose de out em falha de flush — o próximo exercício."
    },
    mechanics: [
      { title: "Abrir", detail: "libc pede um descritor/handle ao kernel e associa um buffer." },
      { title: "Transferir", detail: "fread pode vir do buffer; misses viram read(). Contagem pode ser parcial." },
      { title: "Interpretar", detail: "Texto vs binário e seu parser decidem o significado dos bytes." },
      { title: "Fechar", detail: "flush, close do descritor, possível write final e errno." }
    ],
    invariants: [
      "Todo fopen bem-sucedido tem fclose, inclusive nos erros.",
      "Nenhum inteiro multibyte no disco usa o layout nativo sem especificar endian.",
      "volatile não torna acesso thread-safe."
    ],
    pitfalls: [
      { title: "Comparar fwrite com o tamanho pedido uma vez só em loop esquecido", detail: "Disco cheio devolve curto; ignore e o arquivo fica truncado sem erro visível se você não checar." },
      { title: "Shift em signed", detail: "Deslocar um int negativo ou além da largura é undefined ou implementation-defined. Use unsigned." }
    ],
    practice: {
      prompt: "Escreva um hex dump dos primeiros 256 bytes de um arquivo.",
      tasks: ["Abra em binário.", "Imprima offset, bytes e ASCII seguro.", "Trate arquivo menor que 256 e fopen falho."],
      evidence: "Saída comparável à de um hex viewer para um fixture conhecido."
    },
    examplesByTopic: {
      "arquivos texto": studio(
        C("01_write.c", `#include <stdio.h>\n\nint main(void) {\n    FILE *f = fopen("out.txt", "w");\n    if (!f) return 1;\n    if (fputs("hello\\n", f) == EOF) { fclose(f); return 2; }\n    return fclose(f) == 0 ? 0 : 3;\n}`, "Cheque fopen, a escrita e fclose. Um sucesso no meio não basta."),
        C("02_read_line.c", `#include <stdio.h>\n\nint main(void) {\n    char line[128];\n    if (!fgets(line, sizeof line, stdin)) return 1;\n    fputs(line, stdout);\n    return 0;\n}`, "fgets guarda o newline se couber e sempre tenta NUL. Linha maior que o buffer fica partida — documente isso."),
        mistake(
          "Usar feof como condição do loop antes da leitura",
          "feof só fica verdadeiro depois de uma leitura que falhou. while (!feof(f)) processa uma iteração extra com dados velhos ou parciais.",
          C("feof_loop.c", `while (!feof(f)) {\n    fgets(line, sizeof line, f);\n    puts(line);\n}\n`, "A última volta costuma repetir a linha anterior."),
          C("fgets_loop.c", `while (fgets(line, sizeof line, f)) {\n    fputs(line, stdout);\n}\n`, "A leitura bem-sucedida controla o loop. Depois, diferencie feof e ferror.")
        )
      ),
      "arquivos binários": studio(
        C("01_header.c", `#include <stdint.h>\n#include <stdio.h>\n\nstruct Header { char magic[4]; uint32_t n; };\n\nint write_u32le(FILE *f, uint32_t v) {\n    unsigned char b[4] = { v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >> 24) & 255 };\n    return fwrite(b, 1, 4, f) == 4;\n}`, "Endian little explícito. Nada de fwrite(&v, sizeof v, 1, f) como formato estável."),
        C("02_read.c", `uint32_t read_u32le(FILE *f, int *ok) {\n    unsigned char b[4];\n    if (fread(b, 1, 4, f) != 4) { *ok = 0; return 0; }\n    *ok = 1;\n    return (uint32_t)b[0] | ((uint32_t)b[1] << 8) | ((uint32_t)b[2] << 16) | ((uint32_t)b[3] << 24);\n}`, "Falha de fread vira *ok=0. Não interprete 0 como valor e erro ao mesmo tempo sem a flag."),
        mistake(
          "fwrite da struct inteira",
          "Padding entre magic e n, e a ordem dos bytes de n, tornam o arquivo dependente do compilador. Outro compilador lê lixo.",
          C("raw.c", `struct Header h = { .magic = {'A','B','C','D'}, .n = 1 };\nfwrite(&h, sizeof h, 1, f);\n`, "Layout ABI vazou para o disco."),
          C("fields.c", `fwrite("ABCD", 1, 4, f);\nwrite_u32le(f, 1);\n`, "Formato documentado campo a campo.")
        )
      ),
      bitwise: studio(
        C("01_mask.c", `#include <stdio.h>\n#include <stdint.h>\n\nint main(void) {\n    uint32_t flags = 0;\n    flags |= 1u << 3;\n    printf("%u\\n", (flags & (1u << 3)) != 0);\n    return 0;\n}`, "Liga o bit 3 e testa. Use 1u para o shift ser unsigned."),
        C("02_extract.c", `uint32_t bits(uint32_t v, unsigned start, unsigned width) {\n    return (v >> start) & ((1u << width) - 1u);\n}`, "Extrai um campo. width deve ser < 32 neste helper; 1u<<32 não é portátil em 32-bit unsigned."),
        mistake(
          "Testar flag com && em vez de &",
          "&& é lógico e first-class boolean. flags && MASK é 'flags diferente de zero', não 'o bit da máscara está ligado'.",
          C("and_logic.c", `if (flags && 0x4) puts("bit 2");\n`, "Verdadeiro para qualquer flags != 0."),
          C("and_bit.c", `if (flags & 0x4u) puts("bit 2");\n`, "Verdadeiro só se o bit 2 estiver ligado.")
        )
      ),
      "const static volatile": studio(
        C("01_const.c", `int len(const char *s) {\n    int n = 0;\n    if (!s) return 0;\n    while (s[n] != '\\0') ++n;\n    return n;\n}`, "const char * impede s[i] = x. O ponteiro local ainda pode ser incrementado se não for const."),
        C("02_volatile.c", `volatile int *reg;\n\nint wait_ready(void) {\n    while ((*reg & 1) == 0) { }\n    return 0;\n}`, "Sem volatile o compilador pode ler o registrador uma vez e loopar para sempre. Isso não sincroniza threads de C11: use atomics lá."),
        mistake(
          "static no .h em função não inline como se fosse compartilhamento",
          "static em cada unidade cria uma cópia. O 'global' do header vira N globais. Para um objeto único, declare extern no .h e defina em um .c.",
          C("header_static.h", `static int g_count;\n`, "Cada .c que inclui ganha seu g_count."),
          C("count.c", `int g_count;\n`, "Uma definição. headers: extern int g_count;")
        )
      )
    }
  }),

  "c-toolchain": guide({
    thesis: "Representação, compilação, linkedição e o sistema de build são quatro ofícios diferentes. O tipo dá significado aos bytes; o compilador emite instruções; o linker resolve símbolos; Makefile/CMake reproduzem essa receita.",
    context: [
      "sizeof, complemento de dois e endianness são fatos da ABI, não da matemática pura. signed overflow continua UB mesmo na máquina que wrapa.",
      "Uma unidade pode compilar e o programa falhar no link: símbolo ausente ou duplicado. Bibliotecas estáticas são arquivos de objetos; dinâmicas resolvem no load. O build deve listar warnings, padrão C e as libs na ordem correta."
    ],
    flow: ["source.c", "preprocessor", "compiler", "object.o", "linker", "executable", "loader", "CPU"],
    topicNotes: {
      representação: "Valores viram padrões de bits. Inteiros signed nas máquinas modernas usam complemento de dois; floating point costuma ser IEEE 754. Endian muda a ordem dos bytes multibyte na memória, não o valor lógico do objeto C.",
      compiler: "O compilador analisa tokens e tipos, constrói IR, otimiza sob as regras da linguagem e seleciona instruções. -O0 é legível no debugger; -O2 assume que UB não acontece e pode apagar checks ingênuos.",
      linker: "O linker combina objetos e bibliotecas, aplica relocations e produz o layout. undefined reference e multiple definition pertencem a esta etapa. Ordem de .a em Unix é clássica: o que precisa vem antes do que define, ou use --start-group.",
      "Makefile e CMake": "Make descreve grafo de arquivos e comandos. CMake gera esse grafo para Ninja/Make/MSVC. Um alvo deve ter dependências reais; caso contrário o incremental mente. Compile_commands.json alimenta o IDE e o clang-tidy."
    },
    code: {
      language: "shell",
      filename: "inspect-toolchain.sh",
      source: `gcc -std=c17 -Wall -Wextra -O2 -c soma.c -o soma.o
nm -C soma.o
objdump -dr -Mintel soma.o
gcc soma.o main.o -o app
readelf -h -S -l app`,
      explanation: "Compile sem ligar, observe símbolos e relocations, só então produza o executável. Cada comando congela uma fronteira."
    },
    mechanics: [
      { title: "Tradução", detail: "Macros e includes formam uma unidade; type checking rejeita programas incompatíveis com o modelo C." },
      { title: "Lowering", detail: "Expressões viram IR e depois ISA, com registradores, stack e calling convention." },
      { title: "Linkedição", detail: "Símbolos indefinidos recebem endereços; relocations são patcheadas." },
      { title: "Build", detail: "A ferramenta de build decide o que recompilar e quais flags cada alvo recebe." }
    ],
    invariants: [
      "Cada definição externa resolve para um símbolo compatível.",
      "A ABI concorda em tamanho, alinhamento e chamada entre unidades.",
      "O comando de build reproduzido no README gera o mesmo artefato de diagnóstico."
    ],
    pitfalls: [
      { title: "Confundir compile e link", detail: "Um arquivo pode compilar e ainda falhar por símbolos ausentes ou duplicados." },
      { title: "Assumir tamanhos", detail: "Use stdint.h quando a largura for protocolo; static_assert em layouts críticos." }
    ],
    practice: {
      prompt: "Siga uma função soma do source ao executável e automatize com CMake ou Make.",
      tasks: ["Gere só o .o e liste símbolos.", "Ligue dois objetos.", "Escreva um Makefile ou CMakeLists com -Wall -Werror e um alvo test."],
      evidence: "Comandos, trechos de nm/objdump e o grafo de build com duas unidades."
    },
    examplesByTopic: {
      representação: studio(
        C("01_bytes.c", `#include <stdio.h>\n#include <stdint.h>\n#include <string.h>\n\nint main(void) {\n    uint32_t v = 0x01020304;\n    unsigned char b[4];\n    memcpy(b, &v, 4);\n    printf("%02x %02x %02x %02x\\n", b[0], b[1], b[2], b[3]);\n    return 0;\n}`, "Em little endian típico: 04 03 02 01. memcpy evita punning. O valor uint32_t continua 0x01020304."),
        C("02_signed.c", `#include <stdio.h>\n#include <limits.h>\n\nint main(void) {\n    printf("INT_MAX=%d\\n", INT_MAX);\n    return 0;\n}`, "A faixa é da implementação. INT_MAX+1 não é um experimento legal em C — é UB. Use builtins ou checks antes de somar."),
        mistake(
          "Detectar overflow signed depois de somar",
          "A soma já é UB; o compilador pode apagar o if (a+b < a). Valide antes, use unsigned de largura maior ou builtins.",
          C("after.c", `int add(int a, int b) {\n    if (a + b < a) return 0;\n    return a + b;\n}\n`, "O teste usa a operação ilegal."),
          C("before.c", `#include <limits.h>\nint add(int a, int b, int *ok) {\n    if ((b > 0 && a > INT_MAX - b) || (b < 0 && a < INT_MIN - b)) { *ok = 0; return 0; }\n    *ok = 1;\n    return a + b;\n}\n`, "Cheque a faixa antes. Ainda assim, testes com sanitizer de undefined.")
        )
      ),
      compiler: studio(
        C("01_compile.c", `int square(int x) { return x * x; }\n`, "cc -std=c17 -Wall -c square.c -o square.o não precisa de main. O objeto exporta square."),
        C("02_warn.c", `int f(void) {\n    int x;\n    return x;\n}\n`, "Com -Wall isto avisa uso sem inicializar. -Werror transforma o aviso no que ele é: um defeito."),
        mistake(
          "Tratar warning como ruído",
          "Implicit declaration, format e uninitialized são UB à espera. Um build limpo com -Werror é o contrato do curso, não um capricho.",
          C("implicit.c", `int main(void) {\n    printf("hi\\n");\n}\n`, "Sem #include <stdio.h> o compilador antigo inventa um protótipo errado."),
          C("included.c", `#include <stdio.h>\nint main(void) {\n    printf("hi\\n");\n    return 0;\n}\n`, "Declaração visível, tipos da chamada variádica corretos.")
        )
      ),
      linker: studio(
        C("util.h", `#ifndef UTIL_H\n#define UTIL_H\nint add(int a, int b);\n#endif\n`, "O header não cria o símbolo. Só declara."),
        C("util.c", `#include "util.h"\nint add(int a, int b) { return a + b; }\n`, "A definição. cc -c util.c; nm util.o mostra T add."),
        mistake(
          "Definir a função no header incluído por dois .c",
          "Cada unidade gera um add. O linker reporta multiple definition, salvo static/inline com regras corretas.",
          C("util.h.wrong", `int add(int a, int b) { return a + b; }\n`, "Definição no header."),
          C("util.h.ok", `int add(int a, int b);\n`, "Só o protótipo; um .c define. static inline no header é o outro caminho consciente.")
        )
      ),
      "Makefile e CMake": studio(
        C("Makefile", `CC = gcc\nCFLAGS = -std=c17 -Wall -Wextra -Werror -g\napp: main.o util.o\n\t$(CC) $(CFLAGS) -o $@ $^ \n.c.o:\n\t$(CC) $(CFLAGS) -c $< -o $@\n`, "Dependências reais: app depende dos .o; .o do .c. Um tab antes do comando é parte da sintaxe do Make."),
        C("CMakeLists.txt", `cmake_minimum_required(VERSION 3.20)\nproject(app C)\nadd_executable(app main.c util.c)\ntarget_compile_features(app PRIVATE c_std_17)\ntarget_compile_options(app PRIVATE -Wall -Wextra -Werror)\n`, "CMake descreve alvos. O gerador produz Make/Ninja. Compile_commands.json sai com CMAKE_EXPORT_COMPILE_COMMANDS."),
        mistake(
          "Alvo phony que não lista headers",
          "Se main.c inclui util.h e o Makefile só depende de main.c, mudar o header não recompila. O binário mente que está atualizado.",
          C("bad.make", `app: main.c\n\tgcc -o app main.c\n`, "Sem .h nas dependências."),
          C("deps.make", `app: main.o\nmain.o: main.c util.h\n\tgcc -std=c17 -c main.c\n`, "Liste headers ou gere -MD -MP e inclua os .d.")
        )
      )
    }
  }),

  "c-os": guide({
    thesis: "C alcança o sistema por contratos de biblioteca e APIs nativas. POSIX fala em file descriptors e errno; Win32 em HANDLEs e GetLastError. Uma chamada de arquivo atravessa wrapper, kernel, filesystem e driver.",
    context: [
      "read/write e ReadFile/WriteFile podem transferir menos bytes que o pedido. EINTR, ERROR_IO_PENDING e EOF são estados diferentes. Processos POSIX usam fork/exec; Win32 usa CreateProcess — o modelo mental é 'criar um espaço de endereços', não a mesma API.",
      "Sockets reutilizam a ideia de descritor/handle, mas o peer é outra máquina (ou outro processo). TCP é stream: você define mensagens. UDP é datagrama: você define perda."
    ],
    flow: ["C function", "libc / Win32", "syscall boundary", "kernel object", "filesystem / network", "driver"],
    topicNotes: {
      POSIX: "open/read/write/close, pipe, fork, exec, wait. Retorno -1 e errno. O_CLOEXEC evita vazar descritores no exec. Partial I/O é normal; loops de write_all pertencem à sua biblioteca.",
      Win32: "HANDLE é opaco. INVALID_HANDLE_VALUE não é sempre o sentinela — leia a função. CloseHandle em todo caminho. TCHAR/A/W: prefira W e UTF-16 na fronteira, UTF-8 internamente se documentado.",
      "processos e pipes": "Um processo filho herda descritores salvo CLOEXEC. Pipe é um buffer no kernel. Feche as pontas não usadas ou o reader nunca vê EOF. Wait recolhe o zombie.",
      sockets: "socket/bind/listen/accept ou connect. send/recv podem ser parciais. Em Windows, WSAStartup é pré-requisito. Sempre limite o que um peer pode pedir em length."
    },
    code: {
      language: "c",
      filename: "read-loop.c",
      source: `for (;;) {
    ssize_t n = read(fd, buffer, sizeof buffer);
    if (n > 0) consume(buffer, (size_t)n);
    else if (n == 0) break;
    else if (errno != EINTR) return FAIL;
}`,
      explanation: "Dados, EOF, interrupção e erro real são quatro casos. Uma única read não preenche o protocolo inteiro."
    },
    mechanics: [
      { title: "Validar", detail: "O kernel checa handle, endereço de user space, tamanho e permissões." },
      { title: "Resolver objeto", detail: "O descritor aponta para arquivo, pipe, socket ou device." },
      { title: "Executar I/O", detail: "Cache ou dispositivo; a thread pode bloquear." },
      { title: "Retornar", detail: "Bytes e erro voltam sem garantir operação completa." }
    ],
    invariants: [
      "Feche apenas recursos que você possui.",
      "Trate short read/write e interrupções.",
      "Nunca passe ao kernel um length que você não validou."
    ],
    pitfalls: [
      { title: "HANDLE inválido vs null", detail: "APIs Win32 não usam o mesmo sentinela. Confira o contrato da função." },
      { title: "Um recv = uma mensagem", detail: "TCP junta e parte bytes arbitrariamente; framing, acumulação e limites pertencem à aplicação." }
    ],
    practice: {
      prompt: "Implemente um copiador binário robusto em POSIX e descreva o equivalente Win32.",
      tasks: ["Loop de leitura e escrita parcial.", "Propague erros com contexto.", "Compare strace ou Process Monitor com as chamadas."],
      evidence: "Arquivo idêntico e sequência observada de syscalls/API."
    },
    examplesByTopic: {
      POSIX: studio(
        C("01_open.c", `#define _POSIX_C_SOURCE 200809L\n#include <fcntl.h>\n#include <unistd.h>\n\nint main(void) {\n    int fd = open("x.bin", O_RDONLY | O_CLOEXEC);\n    if (fd < 0) return 1;\n    char b[8];\n    ssize_t n = read(fd, b, sizeof b);\n    close(fd);\n    return n >= 0 ? 0 : 2;\n}`, "open devolve descritor ou -1. O_CLOEXEC não vaza no exec. close em todos os caminhos — aqui o feliz."),
        C("02_eintr.c", `ssize_t write_all(int fd, const void *p, size_t n) {\n    const unsigned char *b = p;\n    while (n) {\n        ssize_t r = write(fd, b, n);\n        if (r > 0) { b += r; n -= (size_t)r; }\n        else if (r < 0 && errno == EINTR) continue;\n        else return -1;\n    }\n    return 0;\n}`, "write_all é a API que você queria que write fosse. EINTR não é falha definitiva."),
        mistake(
          "Ignorar short write",
          "write pode aceitar só parte do buffer. Tratar qualquer r>0 como 'já enviei tudo' corrompe o arquivo ou o protocolo.",
          C("once.c", `write(fd, buf, n);\n`, "Sem loop e sem checar r==n."),
          C("loop.c", `write_all(fd, buf, n);\n`, "Repita até n bytes ou erro real.")
        )
      ),
      Win32: studio(
        C("01_createfile.c", `HANDLE h = CreateFileW(L"x.bin", GENERIC_READ, FILE_SHARE_READ,\n    NULL, OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, NULL);\nif (h == INVALID_HANDLE_VALUE) return 1;\nCloseHandle(h);\n`, "INVALID_HANDLE_VALUE, não NULL. GENERIC_READ e share mode são parte do contrato."),
        C("02_readfile.c", `DWORD got = 0;\nif (!ReadFile(h, buf, (DWORD)sizeof buf, &got, NULL)) {\n    /* GetLastError() só agora */\n    return 1;\n}\n`, "Sucesso BOOL primeiro. got pode ser 0 em EOF para arquivos. Não leia GetLastError se ReadFile retornou verdadeiro."),
        mistake(
          "CloseHandle em INVALID_HANDLE_VALUE",
          "Fechar sentinela é um erro. Só feche handles que CreateFile/CreatePipe devolveram válidos.",
          C("close_bad.c", `HANDLE h = CreateFileW(...);\nCloseHandle(h);\nCloseHandle(h);\n`, "Segundo close em handle já fechado é incorreto."),
          C("close_once.c", `if (h != INVALID_HANDLE_VALUE) {\n    CloseHandle(h);\n    h = INVALID_HANDLE_VALUE;\n}\n`, "Owner único, sentinela depois de fechar.")
        )
      ),
      "processos e pipes": studio(
        C("01_fork.c", `pid_t pid = fork();\nif (pid < 0) return 1;\nif (pid == 0) {\n    execlp("true", "true", (char *)NULL);\n    _exit(127);\n}\nint st;\nwaitpid(pid, &st, 0);\n`, "Child chama exec ou _exit. Parent espera. 127 sinaliza falha de exec."),
        C("02_pipe.c", `int fd[2];\npipe(fd);\n/* parent: close(fd[1]); read fd[0] */\n/* child: close(fd[0]); dup2(fd[1], 1); exec */\n`, "Feche a ponta oposta. EOF no read só aparece quando todos os writers fecharam."),
        mistake(
          "Esquecer close da ponta de escrita no pai",
          "O filho já saiu, mas o pai ainda tem fd[1] aberto: o read no pai bloqueia para sempre esperando mais dados.",
          C("hang.c", `pipe(fd);\nif (fork()==0) { dup2(fd[1], 1); exec... }\nread(fd[0], buf, n);\n`, "fd[1] do pai ainda aberto."),
          C("eof.c", `close(fd[1]); /* no pai, depois do fork */\nread(fd[0], buf, n);\n`, "Último writer no filho + close no pai = EOF observável.")
        )
      ),
      sockets: studio(
        C("01_connect.c", `int fd = socket(AF_INET, SOCK_STREAM, 0);\nstruct sockaddr_in a = { .sin_family = AF_INET, .sin_port = htons(9) };\ninet_pton(AF_INET, "127.0.0.1", &a.sin_addr);\nif (connect(fd, (struct sockaddr *)&a, sizeof a) < 0) return 1;\n`, "TCP client mínimo. htons na porta. Sempre trate connect falho e feche fd."),
        C("02_recv.c", `char buf[128];\nssize_t n = recv(fd, buf, sizeof buf, 0);\nif (n == 0) { /* peer fechou */ }\nelse if (n < 0) { /* erro */ }\nelse { /* n bytes, talvez parte de uma mensagem */ }\n`, "Três resultados. O parser acumula. Não assume n == sizeof(mensagem)."),
        mistake(
          "Usar a porta em host order no sockaddr",
          "sin_port espera network byte order. Esquecer htons liga a porta errada e 'nada escuta' vira um mistério de firewall.",
          C("host_order.c", `a.sin_port = 8080;\n`, "8080 em little endian vira outra porta no wire."),
          C("net_order.c", `a.sin_port = htons(8080);\n`, "htons/ntohs em toda fronteira de protocolo.")
        )
      )
    }
  }),

  "c-binary": guide({
    thesis: "O debugger conecta source, instruções e estado do processo. Undefined behavior é um buraco no contrato C: a CPU ainda executa alguma coisa, mas o programa C deixou de ter significado. Sanitizers transformam esse buraco em relatório.",
    context: [
      "Linhas de source não executam. DWARF/PDB mapeiam instruções a arquivos. Otimização quebra a correspondência 1:1. Uma ABI explica onde está o argumento; sem ela, RDI/RCX são números.",
      "UB inclui overflow signed, wild pointers, data race em C11 atomics mal usados, e aliasing. O compilador assume que UB não ocorre. Por isso 'funciona em -O0' não prova correção."
    ],
    flow: ["source", "debug info", "breakpoint", "registers", "memory", "sanitizer report"],
    topicNotes: {
      debugging: "Hipótese, breakpoint mínimo, inspect, passo, compare. Imprima ponteiros com %p. Disassemble a função atual. Não corrija o crash: encontre a primeira invariante quebrada.",
      "undefined behavior": "O padrão não impõe resultado. Wrap da CPU, crash ou exclusão do ramo pelo otimizador são todos 'permitidos'. Liste UBs desta aula: overflow, OOB, UAF, uninitialized, shift ilegal, NULL dereference.",
      sanitizers: "ASan: bounds, UAF, leaks (LSan). UBSan: overflow, shift, bounds de array visível. TSan: data races. Compilam instrumentação; o binário muda. Use em testes, não como substituto de contrato.",
      assembly: "Leia opcode, operandos, largura e flags. Relacione a um store C. -S -masm=intel -O0 é o laboratório; -O2 é o que produção parece.",
      ABI: "Quem passa o primeiro argumento, quem preserva RBX, quanto alinha a stack, onde está o retorno. Windows x64 ≠ System V. Módulos mistos só funcionam se todos mentem o mesmo contrato."
    },
    code: {
      language: "shell",
      filename: "debug.sh",
      source: `clang -g3 -O1 -fno-omit-frame-pointer \
  -fsanitize=address,undefined bug.c -o bug
./bug
gdb --args ./bug`,
      explanation: "Símbolos, frame pointers e sanitizers. O relatório é evidência; a linha do crash pode ser o sintoma tardio."
    },
    mechanics: [
      { title: "Parar", detail: "Trap de software ou hardware devolve o controle ao debugger." },
      { title: "Ler contexto", detail: "Registradores, mapas e stack estão congelados naquela thread." },
      { title: "Relacionar", detail: "Debug info mapeia RIP ao source; sem ela, só resta o disassembly." },
      { title: "Instrumentar", detail: "Sanitizers inserem checks em compile time e alocam shadow memory." }
    ],
    invariants: [
      "Reproduza com os mesmos flags e dados antes de concluir.",
      "A primeira violação reportada pelo sanitizer pesa mais que o último printf.",
      "Código que depende de wrap signed não é C portátil."
    ],
    pitfalls: [
      { title: "Corrigir o crash, não a corrupção", detail: "O acesso inválido pode ser muito depois da escrita errada." },
      { title: "Achar que -O2 'quebra o código certo'", detail: "O otimizador explora UB que -O0 não explorou. O código nunca foi definido." }
    ],
    practice: {
      prompt: "Diagnostique um overflow local em um programa próprio.",
      tasks: ["Reproduza com ASan.", "Pare antes da escrita e examine stack.", "Compare -O0 e -O2 sem assumir assembly idêntico."],
      evidence: "Hipótese, origem da corrupção e correção validada pelo sanitizer."
    },
    examplesByTopic: {
      debugging: studio(
        C("01_assert.c", `#include <assert.h>\n#include <stdio.h>\n\nint at(int *a, int n, int i) {\n    assert(i >= 0 && i < n);\n    return a[i];\n}\n`, "assert documenta o invariante em builds de debug. Não é tratamento de erro de produção — é um alarme do desenvolvedor."),
        C("02_print.c", `fprintf(stderr, "p=%p *p=%d\\n", (void *)p, p ? *p : 0);\n`, "stderr não mistura com stdout buffered. %p exige void*. Não imprima *p se p pode ser NULL — daí o ternário."),
        mistake(
          "printf-debugging que altera o timing e 'conserta' o bug",
          "Um printf pode mudar layout, flush e race. Se o bug some com log, você provavelmente tem lifetime/race, não um mistério quântico. Use sanitizer e um reprodutor mínimo.",
          C("heisen.c", `printf("aqui\\n");\nuse(p);\n`, "O log mascara UAF ou race."),
          C("asan.c", `/* compile com -fsanitize=address e remova o printf ritual */\nuse(p);\n`, "Deixe o detector falar. Depois o log vira evidência pontual, não amuleto.")
        )
      ),
      "undefined behavior": studio(
        C("01_oob.c", `int xs[4];\nreturn xs[4]; /* UB: lê one-past */\n`, "Nem sempre crash. UBSan/ASan tornam o caso visível. O programa C não define o valor."),
        C("02_defined.c", `int xs[4] = {0};\nif (i >= 0 && i < 4) return xs[i];\nreturn 0;\n`, "A guarda torna o acesso definido. Devolva erro em vez de 0 se 0 for um valor legal."),
        mistake(
          "Confiar em wrap de int na CPU",
          "x86 wrapa. O compilador C, em -O2, pode assumir que a+b nunca overflowa e remover o seu if. Isso não é o compilador 'bugado'.",
          C("wrap.c", `int a = INT_MAX;\nint b = 1;\nint c = a + b;\n`, "UB. Não use c."),
          C("wide.c", `#include <stdint.h>\nint64_t c = (int64_t)a + (int64_t)b;\n`, "Largura maior definida, ou unsigned, ou builtin de overflow.")
        )
      ),
      sanitizers: studio(
        C("01_asan.c", `int *p = malloc(4);\nfree(p);\nreturn *p;\n`, "Compile: cc -fsanitize=address -g. ASan imprime heap-use-after-free com três stacks."),
        C("02_ubsan.c", `int x = 1 << 31; /* shift em signed, frequentemente UB */\n`, "UBSan relata shift. Prefira 1u << 31 em uint32_t se o objetivo são bits."),
        mistake(
          "Rodar sanitizer só em -O3 release-like e ignorar o relatório",
          "Falsos negativos existem; falsos positivos de ASan em C puro são raros se você não misturar allocators. Leia o stack de alloc.",
          C("ignore.txt", `# "ASan reclamou mas no gdb parece ok"\n`, "O gdb no binário sem ASan não refuta o relatório."),
          C("build.sh", `cc -O1 -g -fsanitize=address,undefined -o t t.c && ./t\n`, "O teste oficial do módulo inclui este comando no README.")
        )
      ),
      assembly: studio(
        C("01_add.c", `int add(int a, int b) { return a + b; }\n`, "cc -S -O0 -masm=intel: você verá mov, add, ret. Os nomes a e b viram registradores ou [rbp-offset]."),
        C("02_ptr.c", `void inc(int *p) { *p += 1; }\n`, "Esperado: load dword, add 1, store. Se -O2 inline no caller, inc pode desaparecer — a semântica permanece."),
        mistake(
          "Ler o assembly de -O2 como se cada linha C tivesse uma instrução",
          "O otimizador mistura, elimina e reordena sob as regras do as-if. Debug de algoritmo em -O0; medição em -O2 com o mesmo teste.",
          C("line_map.c", `/* breakpoint na linha 3 de um for otimizado pode nunca parar */\n`, "O mapeamento source↔PC é aproximado."),
          C("flags.txt", `-O0 -g3 -fno-omit-frame-pointer para aprender\n-O2 -g para inspecionar o que realmente embarca\n`, "Dois builds, duas perguntas.")
        )
      ),
      ABI: studio(
        C("01_args.c", `int f(int a, int b, int c, int d, int e, int f6, int g) {\n    return a + g;\n}\n`, "No System V, a..f6 em registradores; g na stack. No Windows x64, só quatro inteiros em RCX RDX R8 R9 + shadow space."),
        C("02_struct.c", `struct S { long a; long b; };\nstruct S make(void) { return (struct S){1, 2}; }\n`, "Retorno de struct pode usar registradores ou memória oculta. Confira o calling convention do alvo, não a intuição."),
        mistake(
          "Compilar um .c com convenção A e ligar com .o da convenção B",
          "O primeiro argumento 'some'. Sintoma: valores trocados, crash em call. Cause: MSVC x64 vs SysV, ou 32 vs 64, ou cdecl vs stdcall em i386.",
          C("mix.txt", `/* lib.a de MinGW vs objeto MSVC */\n`, "ABIs diferentes, mesmo source C."),
          C("one_abi.txt", `Compile todas as unidades com o mesmo triplet e as mesmas flags de modelo.\n`, "Um target, uma convenção, um linker.")
        )
      )
    }
  })
};
