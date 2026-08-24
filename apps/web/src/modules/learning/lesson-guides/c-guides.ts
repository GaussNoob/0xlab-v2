import { cSystemsGuides } from "./c-guides-systems";
import { cSnippet as C, guide, studio, type GuideMap } from "./types";

function mistake(title: string, cause: string, wrong: ReturnType<typeof C>, corrected: ReturnType<typeof C>) {
  return { title, cause, wrong, corrected };
}

const cFoundationGuides: GuideMap = {
  "c-syntax": guide({
    thesis: "Um programa C é texto que atravessa pré-processador, compilador, assembler e linker antes de o sistema operacional mapear um executável e chamar main. Sintaxe sem essa cadeia vira magia; a cadeia sem sintaxe vira um dump ilegível.",
    context: [
      "A unidade de tradução é o arquivo depois do pré-processador. Headers declaram contratos; o .c define funções e objetos. main é o ponto de entrada da aplicação, não o primeiro código que o loader executa.",
      "O pré-processador trabalha com texto: includes, macros e condicionais. Erros nesta etapa aparecem como linhas já expandidas; por isso compile também com -E quando um #include parecer inexplicável."
    ],
    flow: ["source.c", "preprocessor", "compiler", "object.o", "linker", "executable", "loader", "main"],
    topicNotes: {
      "estrutura do programa": "Um arquivo C típico tem includes, declarações e definições. Comentários e espaço em branco não geram instruções; chaves delimitam blocos. A ordem importa: o compilador precisa ver a declaração antes do uso, salvo quando há um protótipo.",
      main: "Em C hosted, a execução da aplicação começa em main. int main(void) não recebe argumentos; int main(int argc, char **argv) recebe a linha de comando. O inteiro devolvido vira status para o processo pai; 0 costuma significar sucesso.",
      headers: "Um header publica tipos, macros e protótipos. Aspas procuram primeiro no projeto; <> consulta os caminhos do sistema. Include guards ou #pragma once evitam redefinição quando o mesmo header entra por vários caminhos.",
      "pré-processador": "Diretivas começam com # e desaparecem antes do parser C. #include copia texto; #define substitui tokens; #if escolhe trechos. Macros não têm escopo de função nem tipos: um erro aqui vira C surpreendente depois da expansão."
    },
    code: {
      language: "c",
      filename: "hello.c",
      source: `#include <stdio.h>

int main(void) {
    printf("hello, 0xlab\\n");
    return 0;
}`,
      explanation: "stdio.h declara printf. main devolve 0. Compile com cc -std=c17 -Wall -Wextra hello.c -o hello e execute; depois gere -E e -S para ver as etapas."
    },
    mechanics: [
      { title: "Ler o source", detail: "O compilador recebe caracteres, produz tokens e descarta comentários depois do pré-processador." },
      { title: "Expandir", detail: "Includes e macros formam uma unidade de tradução única, com linhas mapeadas de volta ao arquivo original." },
      { title: "Traduzir", detail: "O compilador verifica tipos e gera assembly/objeto para a ABI alvo." },
      { title: "Ligar e carregar", detail: "O linker resolve printf em libc; o loader mapeia segmentos e chega a main após o runtime." }
    ],
    invariants: [
      "Todo executável hosted precisa de exatamente uma definição de main.",
      "Uma declaração visível deve existir antes do uso, ou o programa está incompleto.",
      "O status de saída de main é observável; não o ignore em automações e testes."
    ],
    pitfalls: [
      { title: "Confundir declaração e definição", detail: "O header promete que a função existe; o .c (ou a biblioteca) precisa defini-la, senão o linker falha." },
      { title: "Compilar e ligar como se fossem a mesma etapa", detail: "cc -c produz objeto sem main resolvido; pedir um executável sem main gera undefined reference." }
    ],
    practice: {
      prompt: "Siga hello.c do source ao processo.",
      tasks: ["Gere a unidade pré-processada com -E.", "Gere assembly com -S -masm=intel.", "Ligue e mostre o status de saída no shell."],
      evidence: "Três artefatos (pré-processado, .s, executável) e a linha que prova que main devolveu 0."
    },
    examplesByTopic: {
      "estrutura do programa": studio(
        C("01_hello.c", `#include <stdio.h>\n\nint main(void) {\n    printf("hello, 0xlab\\n");\n    return 0;\n}`, "O menor programa observável: um include, um bloco main, uma chamada e um status."),
        C("02_two_functions.c", `#include <stdio.h>\n\nstatic void greet(void) {\n    printf("hello\\n");\n}\n\nint main(void) {\n    greet();\n    return 0;\n}`, "A estrutura cresce por funções, não por um main gigante. static limita greet a este arquivo."),
        mistake(
          "Pedir um executável de um arquivo sem main",
          "O linker procura o símbolo de entrada da aplicação. Funções auxiliares podem viver em .o, mas o programa final ainda precisa de main.",
          C("no_main.c", `#include <stdio.h>\nvoid greet(void) { printf("hello\\n"); }\n`, "Sem main este arquivo só pode virar objeto: cc -c no_main.c."),
          C("with_main.c", `#include <stdio.h>\nvoid greet(void) { printf("hello\\n"); }\nint main(void) { greet(); return 0; }\n`, "Agora o linker encontra o ponto de entrada.")
        )
      ),
      main: studio(
        C("01_main_void.c", `#include <stdio.h>\n\nint main(void) {\n    puts("ok");\n    return 0;\n}`, "int main(void) declara que não há parâmetros. puts escreve uma linha em stdout."),
        C("02_main_args.c", `#include <stdio.h>\n\nint main(int argc, char **argv) {\n    printf("argc=%d first=%s\\n", argc, argv[0]);\n    return argc > 0 ? 0 : 1;\n}`, "argv[0] é o nome usado para lançar o programa. argc nunca deve ser usado como índice sem checagem."),
        mistake(
          "Declarar main como void main()",
          "O padrão hosted pede retorno int. void main não é portátil e impede o SO de receber um status definido pelo programa.",
          C("void_main.c", `#include <stdio.h>\nvoid main() {\n    printf("hello\\n");\n}`, "Alguns compiladores aceitam como extensão; o contrato da plataforma continua sendo o de um int."),
          C("int_main.c", `#include <stdio.h>\nint main(void) {\n    printf("hello\\n");\n    return 0;\n}`, "Devolva 0 em sucesso e um código não zero em falha documentada.")
        )
      ),
      headers: studio(
        C("01_include.c", `#include <stdio.h>\n#include <stdlib.h>\n\nint main(void) {\n    puts("headers visíveis");\n    return EXIT_SUCCESS;\n}`, "stdio.h e stdlib.h publicam puts e EXIT_SUCCESS. O pré-processador copia as declarações para esta unidade."),
        C("greet.h", `#ifndef GREET_H\n#define GREET_H\nvoid greet(const char *name);\n#endif\n`, "O include guard impede redefinição se greet.h entrar duas vezes na mesma unidade de tradução."),
        mistake(
          "Incluir o .c em vez do .h",
          "Incluir implementação duplica definições no linker quando mais de uma unidade puxa o mesmo .c. Headers declaram; .c definem.",
          C("wrong_include.c", `#include "math_utils.c"\nint main(void) { return add(1, 2) == 3 ? 0 : 1; }\n`, "Cada include de um .c pode criar outra definição de add."),
          C("ok_include.c", `#include "math_utils.h"\nint main(void) { return add(1, 2) == 3 ? 0 : 1; }\n`, "Ligue math_utils.c à parte: cc main.c math_utils.c")
        ),
        C("math_utils.h", `#ifndef MATH_UTILS_H\n#define MATH_UTILS_H\nint add(int a, int b);\n#endif\n`, "Protótipo sem corpo. A definição vive em math_utils.c.")
      ),
      "pré-processador": studio(
        C("01_macro.c", `#include <stdio.h>\n#define SCALE 2\n\nint main(void) {\n    printf("%d\\n", 10 * SCALE);\n    return 0;\n}`, "SCALE some antes da compilação. O parser C só vê 10 * 2."),
        C("02_conditional.c", `#include <stdio.h>\n\n#ifndef APP_VERSION\n#define APP_VERSION "dev"\n#endif\n\nint main(void) {\n    puts(APP_VERSION);\n    return 0;\n}`, "Você pode passar -DAPP_VERSION=\\\"1.0\\\" no compilador e mudar o binário sem editar o source."),
        mistake(
          "Macro sem parênteses que quebra precedência",
          "Macros substituem tokens. Sem parênteses, 2 * DOUBLE(1+1) vira 2 * 1+1 e não 2 * (1+1). Prefira funções inline/static quando houver tipos.",
          C("bad_macro.c", `#define DOUBLE(x) x * 2\nint v = DOUBLE(1 + 1); /* 1 + 1 * 2 = 3 */\n`, "A expansão não respeita a intenção matemática do chamador."),
          C("good_macro.c", `#define DOUBLE(x) ((x) * 2)\nint v = DOUBLE(1 + 1); /* 4 */\n`, "Parênteses no parâmetro e na expressão inteira. Ainda assim, macros não avaliam tipos.")
        )
      )
    }
  }),

  "c-values": guide({
    thesis: "Uma variável é um objeto com tipo, storage e lifetime. Operadores transformam valores segundo regras de promoção e signedness; printf e scanf conversam com o mundo externo usando formatos que precisam concordar com esses tipos.",
    context: [
      "O tipo não é um rótulo cosmética: ele decide tamanho, alinhamento, operações válidas e como o compilador emite loads e stores. int não tem a mesma largura em todas as ABIs; use stdint.h quando a largura fizer parte do contrato.",
      "I/O formatado é uma fronteira perigosa. %d não 'detecta' o tipo do argumento; você promete um int. scanf precisa de endereços e de checagem de retorno, senão o objeto permanece indeterminado."
    ],
    flow: ["declaração", "storage", "valor", "operador", "formato", "stdout/stdin"],
    topicNotes: {
      "variáveis e constantes": "Uma definição reserva storage e opcionalmente inicializa. const em C torna o objeto não modificável pelo programa, mas não o transforma em literal de tempo de compilação. enum e #define são outras formas de nomear constantes, com regras diferentes.",
      "tipos primitivos": "char, int, long, float e double têm tamanhos definidos pela implementação. signed vs unsigned muda aritmética e overflows. _Bool e stdint.h (int32_t, uint64_t) tornam a intenção observável em protocolos e layouts.",
      operadores: "Aritméticos, relacionais, lógicos, bitwise e de atribuição seguem precedência e associatividade. Inteiros signed overflow é undefined behavior; unsigned wrap definido. && e || fazem short-circuit; bit a bit não faz.",
      "printf e scanf": "printf escreve segundo um formato; scanf lê e armazena via ponteiros. Sempre verifique o retorno de scanf. Prefira fgets + sscanf/strtol quando a entrada for hostil ou parcial."
    },
    code: {
      language: "c",
      filename: "values.c",
      source: `#include <stdio.h>
#include <stdint.h>

int main(void) {
    const int scale = 3;
    int32_t value = 10;
    value = value * scale + 1;
    printf("value=%d\\n", value);
    return 0;
}`,
      explanation: "scale é um objeto const; value usa largura explícita. O printf promete um int — aqui int32_t coincide com int na ABI comum, mas isso precisa ser consciente."
    },
    mechanics: [
      { title: "Reservar objeto", detail: "O compilador escolhe storage (registrador, stack, estático) compatível com o tipo e o lifetime." },
      { title: "Interpretar bits", detail: "Loads usam a largura do tipo; signedness decide extensões e comparações." },
      { title: "Aplicar operador", detail: "Promoções inteiras ocorrem antes da operação; o resultado pode precisar de conversão na store." },
      { title: "Cruzar I/O", detail: "Format strings descrevem a ABI da chamada variádica; discordância é undefined behavior." }
    ],
    invariants: [
      "Todo objeto usado foi inicializado em um caminho definido.",
      "O especificador de formato concorda com o tipo promovido do argumento.",
      "Overflow signed não é uma forma portátil de 'wrap'."
    ],
    pitfalls: [
      { title: "Usar variável sem inicializar", detail: "Ler storage automático indeterminado é undefined behavior; 'às vezes imprime 0' não é inicialização." },
      { title: "scanf sem checar retorno", detail: "Se a conversão falha, o objeto destino pode permanecer intocado e o programa segue com lixo lógico." }
    ],
    practice: {
      prompt: "Implemente um conversor de Celsius para Fahrenheit com validação.",
      tasks: ["Leia um inteiro com fgets + strtol.", "Aplique a fórmula com tipos explícitos.", "Imprima com formato combinado e trate entrada inválida."],
      evidence: "Três execuções: 0, 100 e uma string não numérica, com status de saída distinto."
    },
    examplesByTopic: {
      "variáveis e constantes": studio(
        C("01_vars.c", `#include <stdio.h>\n\nint main(void) {\n    int count = 2;\n    const int limit = 10;\n    count += 1;\n    printf("%d / %d\\n", count, limit);\n    return 0;\n}`, "count é mutável; limit não pode receber atribuição. Ambos ocupam storage."),
        C("02_enum_const.c", `#include <stdio.h>\n\nenum { MAX_NAME = 32 };\n\nint main(void) {\n    char name[MAX_NAME];\n    name[0] = 'A';\n    name[1] = '\\0';\n    puts(name);\n    return 0;\n}`, "enum anônimo cria constantes inteiras úteis para tamanhos de array, que #define também faria, porém sem higiene de tipos."),
        mistake(
          "Atribuir a um objeto const",
          "const documenta e faz o compilador rejeitar stores através daquele tipo. Cast para remover const e então escrever é undefined behavior se o objeto foi definido const.",
          C("assign_const.c", `const int limit = 10;\nlimit = 11;\n`, "A atribuição viola o qualifier e deve falhar na compilação."),
          C("use_const.c", `const int limit = 10;\nint scaled = limit * 2;\n(void)scaled;\n`, "Leia o const; copie para um mutável se precisar alterar um valor derivado.")
        )
      ),
      "tipos primitivos": studio(
        C("01_sizes.c", `#include <stdio.h>\n#include <stdint.h>\n\nint main(void) {\n    printf("int=%zu int32=%zu ptr=%zu\\n",\n        sizeof(int), sizeof(int32_t), sizeof(void *));\n    return 0;\n}`, "sizeof mede bytes do tipo, não 'quantos números cabem na matemática'. void* segue a ABI (4 ou 8)."),
        C("02_unsigned.c", `#include <stdio.h>\n\nint main(void) {\n    unsigned int x = 0;\n    x = x - 1;\n    printf("%u\\n", x);\n    return 0;\n}`, "Unsigned wrap é definido: 0 - 1 vira o máximo do tipo. Não use isso como sentinela silenciosa sem documentar."),
        mistake(
          "Misturar signed e unsigned na comparação",
          "Se um operando é unsigned, o outro pode ser convertido e um int negativo vira um valor enorme. Compare tipos compatíveis ou faça a conversão explícita depois de validar a faixa.",
          C("mix.c", `int n = -1;\nunsigned int u = 10;\nif (n < u) puts("menor"); else puts("nao");\n`, "n é convertido para unsigned; a condição provavelmente é falsa."),
          C("same_signedness.c", `int n = -1;\nint u = 10;\nif (n < u) puts("menor");\n`, "Com signedness igual, a relação matemática aparece.")
        )
      ),
      operadores: studio(
        C("01_ops.c", `#include <stdio.h>\n\nint main(void) {\n    int a = 7, b = 2;\n    printf("div=%d rest=%d\\n", a / b, a % b);\n    printf("shift=%d\\n", a << 1);\n    return 0;\n}`, "Divisão inteira trunca em direção a zero em C99. Shift à esquerda de 7 é 14, não um float."),
        C("02_logic.c", `#include <stdio.h>\n\nint main(void) {\n    int x = 0;\n    if (x == 0 && ++x == 1) printf("x=%d\\n", x);\n    return 0;\n}`, "&& avalia o lado direito só se o esquerdo for verdadeiro. ++x executa; x termina em 1."),
        mistake(
          "Usar = quando queria ==",
          "Atribuição em C é uma expressão. if (x = 0) atribui e testa o valor atribuído, quase sempre falso. Compiladores avisam com -Wall; trate o aviso como erro.",
          C("assign_in_if.c", `int x = 5;\nif (x = 0) puts("vivo"); else puts("morto");\n`, "x vira 0 e o ramo else corre. O programa 'funciona' com o significado errado."),
          C("compare.c", `int x = 5;\nif (x == 0) puts("vivo"); else puts("morto");\n`, "Compare com ==. Se a atribuição for intencional, escreva if ((x = f()) != 0).")
        )
      ),
      "printf e scanf": studio(
        C("01_printf.c", `#include <stdio.h>\n\nint main(void) {\n    int n = 42;\n    double t = 36.5;\n    printf("n=%d t=%.1f\\n", n, t);\n    return 0;\n}`, "Cada especificador consome um argumento na ordem. %.1f imprime um double com uma casa."),
        C("02_read.c", `#include <stdio.h>\n#include <stdlib.h>\n\nint main(void) {\n    char line[32];\n    if (!fgets(line, sizeof line, stdin)) return 1;\n    char *end = NULL;\n    long value = strtol(line, &end, 10);\n    if (end == line) return 2;\n    printf("value=%ld\\n", value);\n    return 0;\n}`, "fgets limita o buffer; strtol distingue 'nenhum dígito' de zero. scanf(\"%d\") sozinho não oferece esse controle."),
        mistake(
          "Passar o valor a scanf em vez do endereço",
          "scanf precisa escrever no objeto. Sem &, ele interpreta o int como ponteiro — undefined behavior clássico e crash frequente.",
          C("scanf_value.c", `int n;\nscanf("%d", n);\n`, "n é passado por valor; scanf escreve em um endereço inválido."),
          C("scanf_addr.c", `int n;\nif (scanf("%d", &n) != 1) return 1;\n`, "Passe &n e confira que exatamente uma conversão ocorreu.")
        )
      )
    }
  }),

  "c-control": guide({
    thesis: "Controle de fluxo transforma condições em branches e loops em saltos. A CPU não conhece if: ela compara, atualiza flags e desvia. Loops corretos têm invariante, progresso e condição de parada explícitos.",
    context: [
      "if/else e switch escolhem caminhos; a expressão em C é um valor, não um booleano isolado. Zero é falso; qualquer outro valor é verdadeiro. Isso torna if (ptr) útil e if (x = y) perigoso.",
      "for, while e do while são a mesma máquina de repetição com a condição em lugares diferentes. break sai do laço mais interno; continue salta para a próxima iteração. goto existe, mas quase sempre obscurece o invariante."
    ],
    flow: ["expressão", "comparação", "flags", "branch", "próxima instrução"],
    topicNotes: {
      "if e else": "A condição é convertida para scalar. Encadeie else if para faixas mutuamente exclusivas. Chaves evitam o dangling else. Prefira condições positivas e retornos antecipados a pirâmides profundas.",
      switch: "switch compara inteiros (e enum). case precisa ser constante. Sem break, a execução cai no próximo rótulo — às vezes útil, quase sempre um bug. default cobre o resto e deve ser consciente, não um 'nunca chega aqui'.",
      loops: "while testa antes; do while testa depois e roda ao menos uma vez; for agrupa init, condição e incremento. O corpo deve tornar a condição eventualmente falsa, salvo loops de evento com break explícito.",
      "break e continue": "break encerra switch ou loop mais interno. continue vai à próxima iteração, avaliando o incremento do for. Nenhum dos dois substitui uma função com responsabilidade clara; use-os para sair de um caminho local."
    },
    code: {
      language: "c",
      filename: "clamp.c",
      source: `int clamp(int value, int lo, int hi) {
    if (value < lo) return lo;
    if (value > hi) return hi;
    return value;
}`,
      explanation: "Dois retornos antecipados tornam os casos de fronteira óbvios. O caminho feliz fica por último e não precisa de else."
    },
    mechanics: [
      { title: "Avaliar", detail: "A expressão produz um valor; comparações geram flags na ISA." },
      { title: "Desviar", detail: "jcc escolhe o próximo RIP. Otimização pode inverter ramos segundo predição." },
      { title: "Repetir", detail: "O back-edge do loop volta ao teste. Induction variables precisam progredir." },
      { title: "Sair", detail: "break, return ou falha da condição transferem o controle para fora do corpo." }
    ],
    invariants: [
      "Todo caminho de um if/switch produz um estado definido para as variáveis usadas depois.",
      "Um loop declara o que permanece verdadeiro a cada iteração.",
      "Índices e ponteiros usados no corpo permanecem dentro da faixa documentada."
    ],
    pitfalls: [
      { title: "Loop que depende de float para parar", detail: "0.1 somado dez vezes pode não dar 1.0. Conte iterações inteiras e derive o float." },
      { title: "Fall-through esquecido em switch", detail: "Sem break, cases seguintes executam. Comente fall-through só quando for deliberado." }
    ],
    practice: {
      prompt: "Escreva um menu de calculadora com switch e um loop até o usuário sair.",
      tasks: ["Leia a operação.", "Trate divisão por zero sem encerrar o processo se o contrato for 'pedir de novo'.", "Use default para comando desconhecido."],
      evidence: "Transcrição de sessão cobrindo +, /, 0 e um comando inválido."
    },
    examplesByTopic: {
      "if e else": studio(
        C("01_if.c", `#include <stdio.h>\n\nint main(void) {\n    int n = 3;\n    if (n > 0) puts("positivo");\n    else if (n == 0) puts("zero");\n    else puts("negativo");\n    return 0;\n}`, "Três ramos mutuamente exclusivos. A ordem das comparações importa para faixas."),
        C("02_guard.c", `int abs_int(int n) {\n    if (n < 0) return -n;\n    return n;\n}`, "Cuidado: abs de INT_MIN overflow signed. O padrão guard ainda ensina o fluxo; o contrato avançado trata o extremo."),
        mistake(
          "if (x = 1) como se fosse comparação",
          "A atribuição produz 1, sempre verdadeiro. O ramo else nunca corre e x perde o valor anterior.",
          C("bad_if.c", `int x = 0;\nif (x = 1) puts("ligado");\n`, "x vira 1; a condição não testou o valor antigo."),
          C("good_if.c", `int x = 0;\nif (x == 1) puts("ligado");\n`, "Compare. Habilite -Wparentheses e -Werror.")
        )
      ),
      switch: studio(
        C("01_switch.c", `#include <stdio.h>\n\nint main(void) {\n    int op = 2;\n    switch (op) {\n    case 1: puts("add"); break;\n    case 2: puts("sub"); break;\n    default: puts("unknown"); break;\n    }\n    return 0;\n}`, "Cada case com break. default cobre o resto."),
        C("02_enum_switch.c", `#include <stdio.h>\n\ntypedef enum { OFF, ON, BLINK } Mode;\n\nvoid print_mode(Mode mode) {\n    switch (mode) {\n    case OFF: puts("off"); break;\n    case ON: puts("on"); break;\n    case BLINK: puts("blink"); break;\n    }\n}`, "Switch em enum ajuda o compilador a avisar case faltando quando -Wswitch está ligado."),
        mistake(
          "Esquecer break e executar dois comandos",
          "Fall-through é definido pela linguagem, não um erro de compilação. Sem break, case 1 executa também o corpo de case 2.",
          C("fall.c", `switch (1) {\ncase 1: puts("um");\ncase 2: puts("dois");\n}\n`, "Imprime um e dois. Só é correto se você documentar o fall-through."),
          C("breaks.c", `switch (1) {\ncase 1: puts("um"); break;\ncase 2: puts("dois"); break;\n}\n`, "Um único ramo visível.")
        )
      ),
      loops: studio(
        C("01_for.c", `#include <stdio.h>\n\nint main(void) {\n    int sum = 0;\n    for (int i = 1; i <= 5; ++i) sum += i;\n    printf("%d\\n", sum);\n    return 0;\n}`, "for agrupa o contador. i existe só no loop em C99. Soma 1..5 = 15."),
        C("02_while.c", `#include <stdio.h>\n\nint main(void) {\n    int n = 3;\n    while (n > 0) {\n        printf("%d\\n", n);\n        --n;\n    }\n    return 0;\n}`, "A condição é avaliada antes do corpo. n=3,2,1 e para. Esquecer --n cria loop infinito."),
        mistake(
          "Condição de for com <= sizeof em unsigned",
          "sizeof devolve size_t. Uma comparação i <= sizeof(buf) - 1 precisa de tipos coerentes; misturar signed negativo com size_t explode a faixa.",
          C("bad_bound.c", `char buf[8];\nfor (int i = 0; i <= sizeof buf; ++i) buf[i] = 0;\n`, "i == 8 escreve um byte fora do array: off-by-one clássico."),
          C("ok_bound.c", `char buf[8];\nfor (size_t i = 0; i < sizeof buf; ++i) buf[i] = 0;\n`, "Índice size_t e teste estritamente menor que o comprimento.")
        )
      ),
      "break e continue": studio(
        C("01_break.c", `#include <stdio.h>\n\nint main(void) {\n    for (int i = 0; i < 10; ++i) {\n        if (i == 3) break;\n        printf("%d\\n", i);\n    }\n    return 0;\n}`, "Imprime 0 1 2 e sai. O loop não visita 3..9."),
        C("02_continue.c", `#include <stdio.h>\n\nint main(void) {\n    for (int i = 0; i < 5; ++i) {\n        if (i == 2) continue;\n        printf("%d\\n", i);\n    }\n    return 0;\n}`, "Pula o corpo quando i==2, mas o incremento do for ainda ocorre. Saída: 0 1 3 4."),
        mistake(
          "break que só sai do switch interno e o loop segue",
          "break aplica-se à estrutura mais interna. Um switch dentro de um for não encerra o for. Use um flag ou extraia uma função se precisar sair das duas.",
          C("inner_break.c", `for (int i = 0; i < 3; ++i) {\n    switch (i) {\n    case 1: break;\n    default: printf("%d\\n", i);\n    }\n}\n`, "case 1 não imprime, mas i continua 2. O for não parou."),
          C("flag.c", `int stop = 0;\nfor (int i = 0; i < 3 && !stop; ++i) {\n    if (i == 1) { stop = 1; continue; }\n    printf("%d\\n", i);\n}\n`, "A condição do for observa o pedido de parada.")
        )
      )
    }
  }),

  "c-functions": guide({
    thesis: "Uma função é um contrato: parâmetros entram, um resultado sai, e o frame na stack (ou os registradores da ABI) guarda o estado temporário. Escopo e lifetime decidem quais objetos ainda existem quando a função retorna.",
    context: [
      "C passa argumentos por valor. Ponteiros permitem que a função escreva em objetos do chamador; isso não é 'passagem por referência' da linguagem, é um endereço copiado. Protótipos tornam o contrato visível antes da definição.",
      "Objetos automáticos morrem ao sair do bloco. static no arquivo restringe linkage; static em função preserva o valor entre chamadas e torna a função não reentrante. extern declara um objeto definido em outra unidade."
    ],
    flow: ["protótipo", "call", "argumentos na ABI", "frame", "corpo", "return", "destruir automáticos"],
    topicNotes: {
      funções: "Declare o retorno, o nome e os parâmetros. void como retorno significa 'nenhum valor'. Uma função deve ter uma responsabilidade observável. Recursão e funções longas pedem invariantes escritos, não fé.",
      "escopo e lifetime": "Escopo é onde o nome é visível; lifetime é quanto tempo o objeto existe. Um ponteiro pode sair do escopo ainda apontando para um objeto vivo — ou o contrário, que é dangling.",
      "static e extern": "static em objeto de arquivo dá internal linkage. extern promete uma definição única em alguma unidade. static em função cria storage permanente com visibilidade local — útil para caches, perigoso em concorrência.",
      recursão: "Cada chamada empilha um frame. Sem caso base, a stack cresce até o overflow. Prefira iteração quando a profundidade for entrada do usuário; recursão brilha em estruturas e parsers com limite conhecido."
    },
    code: {
      language: "c",
      filename: "max.c",
      source: `static int max_int(int a, int b) {
    return a > b ? a : b;
}

int main(void) {
    return max_int(2, 9) == 9 ? 0 : 1;
}`,
      explanation: "max_int recebe cópias. static evita exportar o símbolo. main observa o contrato com um status."
    },
    mechanics: [
      { title: "Preparar argumentos", detail: "A ABI coloca inteiros em registradores ou na stack; o callee vê cópias." },
      { title: "Abrir frame", detail: "Prológo reserva espaço para locais e registradores preservados." },
      { title: "Executar", detail: "O corpo lê parâmetros e locais; stores ficam nesse frame ou no alvo de um ponteiro." },
      { title: "Retornar", detail: "O valor vai ao registrador de retorno; o epílogo descarta o frame e automáticos terminam." }
    ],
    invariants: [
      "O protótipo visível concorda com a definição (tipos e aridade).",
      "Nenhum endereço de automático é usado depois do fim do lifetime.",
      "Toda função documenta se escreve em ponteiros de entrada e quem libera o que aloca."
    ],
    pitfalls: [
      { title: "Retornar ponteiro para local", detail: "O frame some; o endereço vira dangling mesmo que os bytes ainda 'pareçam' o valor antigo." },
      { title: "Função sem protótipo usada errado", detail: "Sem declaração, C antigo assumia int e a ABI quebra. Compile com -Werror=implicit-function-declaration." }
    ],
    practice: {
      prompt: "Separe uma calculadora em funções com testes por operação.",
      tasks: ["Crie add/sub/mul/div com código de erro para divisão por zero.", "Mantenha main só como I/O.", "Prove cada função sem o terminal."],
      evidence: "Arquivo de testes que falha se div(4,0) não reportar erro e se add(2,2) não for 4."
    },
    examplesByTopic: {
      funções: studio(
        C("01_add.c", `int add(int a, int b) {\n    return a + b;\n}\n\nint main(void) {\n    return add(2, 3) == 5 ? 0 : 1;\n}`, "Parâmetros são cópias. add(2,3) não altera os literais do chamador; devolve um novo int."),
        C("02_out_param.c", `#include <stddef.h>\n\nint fill(int *out, int value) {\n    if (out == NULL) return 0;\n    *out = value;\n    return 1;\n}`, "O ponteiro é copiado; o int apontado é do caller. NULL é falha explícita, não crash."),
        mistake(
          "Protótipo que mente o tipo",
          "Se o .h diz int f(int) e o .c define int f(long), unidades diferentes discordam da ABI. O programa liga e corrompe argumentos.",
          C("lie.h", `int scale(int n);\n`, "A declaração promete int."),
          C("scale.c", `int scale(int n) { return n * 2; }\n`, "A definição deve repetir exatamente o contrato do header. Inclua o próprio .h no .c para o compilador conferir.")
        )
      ),
      "escopo e lifetime": studio(
        C("01_block.c", `#include <stdio.h>\n\nint main(void) {\n    int x = 1;\n    {\n        int y = 2;\n        printf("%d\\n", x + y);\n    }\n    return 0;\n}`, "y existe só no bloco interno. Depois da chave, o nome some e o objeto automático termina."),
        C("02_shadow.c", `#include <stdio.h>\n\nint main(void) {\n    int x = 1;\n    {\n        int x = 5;\n        printf("inner=%d\\n", x);\n    }\n    printf("outer=%d\\n", x);\n    return 0;\n}`, "O x interno sombreia o externo. São dois objetos. Evite shadowing: o debugger e o leitor se perdem."),
        mistake(
          "Usar variável fora do bloco onde nasceu",
          "O nome não existe fora do escopo. Tentar 'aproveitar' o endereço de um local depois do bloco é dangling, mesmo que compile com um truque de ponteiro.",
          C("out_of_scope.c", `int *p;\n{\n    int x = 3;\n    p = &x;\n}\n*p = 4;\n`, "x morreu ao fechar o bloco. *p é undefined behavior."),
          C("keep_alive.c", `int x = 3;\nint *p = &x;\n*p = 4;\n`, "O objeto permanece vivo no mesmo frame que o ponteiro.")
        )
      ),
      "static e extern": studio(
        C("01_static_fn.c", `#include <stdio.h>\n\nstatic int hits;\n\nvoid mark(void) {\n    ++hits;\n}\n\nint main(void) {\n    mark();\n    mark();\n    printf("%d\\n", hits);\n    return hits == 2 ? 0 : 1;\n}`, "hits tem lifetime de todo o programa e linkage interno. Outro .c não vê o símbolo."),
        C("02_static_local.c", `#include <stdio.h>\n\nint next_id(void) {\n    static int id = 0;\n    return ++id;\n}\n\nint main(void) {\n    printf("%d %d\\n", next_id(), next_id());\n    return 0;\n}`, "id sobrevive entre chamadas. A função não é reentrante: duas threads dariam corrida. Para IDs em biblioteca, o caller deve possuir o contador."),
        mistake(
          "Definir o mesmo objeto global em dois .c sem static",
          "Duas definições de int counter; com linkage externo violam a one-definition rule. O linker pode falhar ou, com common symbols antigos, unificar de forma surpreendente.",
          C("a.c", `int counter;\n`, "Definição em a.c."),
          C("counter.c", `int counter;\n/* um único .c define; os outros fazem extern int counter; */\n`, "Uma definição, N declarações extern. Prefira accessors a globais.")
        )
      ),
      recursão: studio(
        C("01_fact.c", `int fact(int n) {\n    if (n <= 1) return 1;\n    return n * fact(n - 1);\n}`, "Caso base n<=1. Cada passo reduz n. Overflow de int e de stack são limites reais: fact(13) já estoura 32-bit signed."),
        C("02_iter.c", `int fact_iter(int n) {\n    int r = 1;\n    for (int i = 2; i <= n; ++i) r *= i;\n    return r;\n}`, "A mesma recorrência em loop: profundidade constante. Compare assembly e stack no Low-Level Lab."),
        mistake(
          "Recursão sem caso base",
          "Cada chamada empilha um frame até o SO matar o processo ou a stack colidir com outra região. Sanitizers podem mostrar stack overflow; o programa não 'volta sozinho'.",
          C("infinite.c", `int boom(int n) {\n    return boom(n) + 1;\n}\n`, "Nunca reduz o argumento e nunca retorna."),
          C("base.c", `int boom(int n) {\n    if (n <= 0) return 0;\n    return boom(n - 1) + 1;\n}\n`, "n diminui até o caso base. Ainda assim limite n na API pública.")
        )
      )
    }
  }),

  "c-arrays": guide({
    thesis: "Um array é um bloco contíguo de objetos do mesmo tipo. O nome do array, em quase todas as expressões, converte para o endereço do primeiro elemento — por isso arrays e ponteiros se tocam, mas não são a mesma coisa. Strings C são arrays de char com um byte NUL no fim.",
    context: [
      "Índices começam em 0. O último elemento válido é length-1. C não guarda o comprimento junto do array: você transporta o tamanho na API, senão qualquer função só vê um ponteiro.",
      "string.h opera em bytes e em strings terminadas. strncpy não garante NUL. gets não existe no seu vocabulário. argc/argv são o array de argumentos que o loader montou na stack inicial."
    ],
    flow: ["elementos", "endereço base", "índice * sizeof(T)", "load/store", "sentinela opcional"],
    topicNotes: {
      arrays: "T a[N] cria N objetos T contíguos. a[i] equivale a *(a+i). Não atribua arrays; copie elemento a elemento ou memcpy com o tamanho certo. Arrays locais têm lifetime automático; não os retorne por endereço.",
      strings: "Uma string C é char[] com '\\0'. Literais têm tipo array de char const na prática e vivem em memória estática. Concatenar sem medir o destino é overflow. Prefira snprintf e tamanhos explícitos.",
      "string.h": "strlen conta até o NUL e não inclui o NUL. strcpy assume espaço. memcpy não para no NUL e precisa de um tamanho. memcmp compara bytes, inclusive depois do texto se você passar um n maior.",
      "argc e argv": "argc é a quantidade de ponteiros em argv. argv[argc] é NULL. argv[i] aponta para strings modificáveis na maioria dos hosted implementations, mas trate-as como input: valide comprimento antes de copiar."
    },
    code: {
      language: "c",
      filename: "avg.c",
      source: `#include <stdio.h>

static int average(const int *values, int count) {
    if (count <= 0) return 0;
    int sum = 0;
    for (int i = 0; i < count; ++i) sum += values[i];
    return sum / count;
}

int main(void) {
    int xs[] = { 2, 4, 6 };
    printf("%d\\n", average(xs, 3));
}`,
      explanation: "O array vira ponteiro na chamada. count viaja junto. Sem o comprimento, average não tem como saber onde parar."
    },
    mechanics: [
      { title: "Alocar contíguo", detail: "N * sizeof(T) bytes alinhados ao tipo, com índices 0..N-1." },
      { title: "Decair", detail: "Em expressões, o array vira ponteiro ao primeiro elemento, salvo sizeof, &_ e inicialização." },
      { title: "Indexar", detail: "O compilador emite escala por sizeof(T) e um load/store da largura de T." },
      { title: "Terminar string", detail: "Rotinas de string param no primeiro 0x00; sem ele, leem memória adjacente." }
    ],
    invariants: [
      "Todo acesso usa índice < length transportado pela API.",
      "Toda string C escrita tem NUL dentro do buffer.",
      "sizeof em parâmetro array mede o ponteiro, não o array original."
    ],
    pitfalls: [
      { title: "sizeof em parâmetro 'int a[]'", detail: "No callee isso é int*. sizeof a é 4 ou 8, nunca o número de elementos do caller." },
      { title: "Esquecer o byte do NUL", detail: "Um buffer de 8 com 8 chars visíveis não tem espaço para '\\0'." }
    ],
    practice: {
      prompt: "Implemente um eco de argumentos: imprima argv[1..] separados por espaço.",
      tasks: ["Trate argc==1.", "Não leia argv[argc].", "Limite o total impresso a um tamanho documentado."],
      evidence: "Execuções com 0, 1 e 3 argumentos extras e um teste de overflow do buffer de saída."
    },
    examplesByTopic: {
      arrays: studio(
        C("01_array.c", `#include <stdio.h>\n\nint main(void) {\n    int xs[4] = { 10, 20, 30, 40 };\n    printf("%d %d\\n", xs[0], xs[3]);\n    return 0;\n}`, "Quatro ints contíguos. xs[4] não existe. Inicializadores omitidos no resto seriam zero se a lista for parcial."),
        C("02_len.c", `#include <stdio.h>\n\nint main(void) {\n    int xs[] = { 1, 2, 3 };\n    size_t n = sizeof xs / sizeof xs[0];\n    printf("%zu\\n", n);\n    return 0;\n}`, "sizeof do array completo só funciona enquanto xs ainda é um array, não um parâmetro decaído."),
        mistake(
          "Escrever um elemento além do último",
          "C não verifica limites em runtime. xs[4] em um array de 4 elementos é undefined behavior: pode corromper o frame, parecer funcionar ou explodir sob ASan.",
          C("oob.c", `int xs[4] = {0};\nxs[4] = 1;\n`, "Índice 4 está one-past e não pode ser escrito."),
          C("in_range.c", `int xs[4] = {0};\nxs[3] = 1;\n`, "O último índice válido é 3. Passe o comprimento às funções.")
        )
      ),
      strings: studio(
        C("01_str.c", `#include <stdio.h>\n\nint main(void) {\n    char word[] = "hi";\n    printf("%s len_storage=%zu\\n", word, sizeof word);\n    return 0;\n}`, "\"hi\" ocupa 3 bytes: h, i, NUL. sizeof word é 3, não 2."),
        C("02_copy.c", `#include <stdio.h>\n#include <string.h>\n\nint main(void) {\n    char dst[8];\n    snprintf(dst, sizeof dst, "%s", "hello");\n    puts(dst);\n    return 0;\n}`, "snprintf limita e garante NUL se o tamanho for > 0. strcpy(dst, src) exigiria que você já tivesse medido."),
        mistake(
          "strcpy em buffer do mesmo tamanho do texto visível",
          "O destino precisa do extra para o NUL. Copiar 8 caracteres para char[8] escreve o zero fora do objeto.",
          C("tight.c", `char dst[8];\nstrcpy(dst, "12345678");\n`, "8 chars + NUL = 9 bytes. Overflow de um byte."),
          C("room.c", `char dst[9];\nmemcpy(dst, "12345678", 8);\ndst[8] = '\\0';\n`, "Espaço para o sentinela, ou use snprintf com sizeof dst.")
        )
      ),
      "string.h": studio(
        C("01_len.c", `#include <stdio.h>\n#include <string.h>\n\nint main(void) {\n    const char *s = "abc";\n    printf("%zu\\n", strlen(s));\n    return 0;\n}`, "strlen devolve 3. Não inclui o NUL. Se s não tiver NUL, a função lê fora do objeto."),
        C("02_cat.c", `#include <stdio.h>\n#include <string.h>\n\nint main(void) {\n    char buf[16] = "a";\n    strncat(buf, "bc", sizeof buf - strlen(buf) - 1);\n    puts(buf);\n    return 0;\n}`, "O terceiro argumento de strncat é o espaço restante para caracteres, não o tamanho total do buffer. Ainda é API fácil de errar; snprintf costuma ser mais claro."),
        mistake(
          "Usar strncpy e assumir string C",
          "Se a origem tem tamanho >= n, strncpy não escreve NUL. O destino fica sem terminador e printf/%s lê adiante.",
          C("strncpy_trap.c", `char dst[4];\nstrncpy(dst, "abcd", 4);\nputs(dst);\n`, "Copia 4 bytes e nenhum NUL."),
          C("snprintf_ok.c", `char dst[4];\nsnprintf(dst, sizeof dst, "%s", "abcd");\nputs(dst);\n`, "dst vira \"abc\" com NUL. Truncamento é visível no retorno de snprintf.")
        )
      ),
      "argc e argv": studio(
        C("01_args.c", `#include <stdio.h>\n\nint main(int argc, char **argv) {\n    for (int i = 0; i < argc; ++i)\n        printf("%d:%s\\n", i, argv[i]);\n    return 0;\n}`, "i < argc. argv[0] é o nome do programa. Não imprima argv[argc] como string — é NULL."),
        C("02_need_arg.c", `#include <stdio.h>\n#include <stdlib.h>\n\nint main(int argc, char **argv) {\n    if (argc < 2) {\n        fprintf(stderr, "uso: %s <n>\\n", argv[0]);\n        return EXIT_FAILURE;\n    }\n    printf("n=%s\\n", argv[1]);\n    return 0;\n}`, "Valide argc antes de argv[1]. Mensagens de uso vão para stderr."),
        mistake(
          "Ler argv[1] sem checar argc",
          "Se o usuário não passou argumentos, argv[1] é NULL (quando argc==1). Dereference ou %s sobre NULL é undefined behavior.",
          C("no_check.c", `int main(int argc, char **argv) {\n    printf("%s\\n", argv[1]);\n    (void)argc;\n    return 0;\n}`, "argc ignorado; argv[1] pode ser NULL."),
          C("check.c", `int main(int argc, char **argv) {\n    if (argc < 2) return 1;\n    printf("%s\\n", argv[1]);\n    return 0;\n}`, "A guarda torna o acesso definido.")
        )
      )
    }
  }),

  "c-pointers": guide({
    thesis: "Ponteiros são valores tipados que localizam objetos. Segurança exige endereço válido, lifetime ativo, alinhamento, tipo compatível e limites respeitados ao mesmo tempo — a CPU só vê um número e um load/store.",
    context: [
      "Comece pelo desenho: variável → endereço → objeto ponteiro → dereference. Só depois avance para aritmética, ponteiro para ponteiro, o decay de arrays e parâmetros de saída.",
      "Aritmética escala por sizeof do tipo apontado e só é definida dentro do mesmo array (e one-past). Arrays não são ponteiros: sizeof, inicialização e o objeto array inteiro diferem, ainda que a[i] e *(p+i) coincidam."
    ],
    flow: ["objeto", "& address", "pointer value", "register", "MMU translation", "load / store"],
    topicNotes: {
      pointers: "Um T* armazena a localização de um T. O valor pode ser nulo, válido, one-past ou inválido; somente alguns desses estados aceitam dereference. Inicialize sempre; wild pointer é o erro zero.",
      "aritmética de ponteiros": "p+1 avança sizeof *p bytes, não um byte. Subtrair dois ponteiros do mesmo array dá a distância em elementos. Aritmética fora do array (exceto one-past) é undefined behavior mesmo que o endereço 'pareça' vizinho.",
      "ponteiro para ponteiro": "T** localiza um T*. Aparece em argv, em parâmetros que precisam reapontar um ponteiro do caller (malloc no callee) e em tabelas de tabelas. Cada nível extra exige lifetime do objeto intermediário.",
      "arrays vs ponteiros": "int a[4] é um objeto de 4 ints. int *p pode apontar para a[0]. sizeof a é 16 neste modelo de 4*4; sizeof p é o tamanho de um endereço. Um parâmetro int a[] já é ponteiro.",
      "passagem por ponteiro": "C copia o ponteiro. O callee escreve no objeto do caller se fizer *p = ... . Para alterar o próprio ponteiro do caller (reapontar), é preciso T**. Documente se o parâmetro é in, out ou in/out."
    },
    code: {
      language: "c",
      filename: "layout.c",
      source: `#include <stdint.h>
#include <stdlib.h>

int main(void) {
    int local = 7;
    int *on_stack = &local;
    int *on_heap = malloc(sizeof *on_heap);
    if (!on_heap) return 1;
    *on_heap = *on_stack + 5;
    free(on_heap);
}`,
      explanation: "Os dois ponteiros têm o mesmo tipo e lifetimes diferentes. Após free, on_heap guarda bits de endereço sem objeto vivo."
    },
    mechanics: [
      { title: "Formar endereço", detail: "& produz a localização; arrays frequentemente convertem para o primeiro elemento." },
      { title: "Transportar", detail: "O endereço vive em registrador ou memória e atravessa a ABI como um valor pointer-sized." },
      { title: "Traduzir", detail: "A MMU verifica mapeamento e permissões da página." },
      { title: "Acessar", detail: "Load/store usa a largura de T; a CPU não valida o lifetime C." }
    ],
    invariants: [
      "Nunca dereference null, dangling ou one-past.",
      "A faixa [ptr, ptr + count) permanece no mesmo array vivo.",
      "Quem aloca documenta quem libera."
    ],
    pitfalls: [
      { title: "Retornar endereço local", detail: "O frame termina ao retornar e o endereço fica dangling mesmo que os bytes ainda pareçam o valor antigo." },
      { title: "Aritmética em void* ou fora do array", detail: "void* não tem escala portátil; p+1 em objeto isolado não é um array de um elemento para ir além de one-past." }
    ],
    practice: {
      prompt: "Construa e desenhe um array dinâmico de quatro inteiros.",
      tasks: ["Registre endereço base e offsets.", "Mostre o valor antes/depois de um store indireto.", "Execute com AddressSanitizer e provoque um acesso one-past controlado."],
      evidence: "Mapa de endereços ilustrativo e o relatório do sanitizer, sem depender de VA fixo."
    },
    examplesByTopic: {
      pointers: studio(
        C("01_address.c", `#include <stdio.h>\n\nint main(void) {\n    int value = 10;\n    int *ptr = &value;\n    printf("%d\\n", *ptr);\n    return 0;\n}`, "value e ptr são dois objetos. ptr guarda o endereço; *ptr designa value."),
        C("02_write.c", `int value = 10;\nint *ptr = &value;\n*ptr = 20;\n`, "O store de 4 bytes acontece em value. ptr continua com o mesmo endereço."),
        mistake(
          "Wild pointer: escrever antes de apontar",
          "Declarar int *ptr não cria um int e não inicializa o endereço. *ptr = 10 escreve em um alvo indeterminado.",
          C("wild.c", `int main(void) {\n    int *ptr;\n    *ptr = 10;\n}\n`, "ptr tem valor indeterminado."),
          C("init.c", `int main(void) {\n    int value = 0;\n    int *ptr = &value;\n    *ptr = 10;\n    return value == 10 ? 0 : 1;\n}\n`, "Primeiro o objeto, depois o endereço, depois o dereference.")
        )
      ),
      "aritmética de ponteiros": studio(
        C("01_plus.c", `#include <stdio.h>\n\nint main(void) {\n    int xs[4] = { 10, 20, 30, 40 };\n    int *p = xs;\n    printf("%d\\n", *(p + 2));\n    return 0;\n}`, "p+2 aponta para xs[2]. O compilador soma 2 * sizeof(int) ao endereço, não 2 bytes."),
        C("02_diff.c", `#include <stdio.h>\n\nint main(void) {\n    int xs[4];\n    printf("%td\\n", &xs[3] - &xs[0]);\n    return 0;\n}`, "A diferença de ponteiros no mesmo array é 3 elementos. %td é o formato de ptrdiff_t."),
        mistake(
          "Incrementar um ponteiro como se fosse byte sempre",
          "char* avança 1; int* avança 4 neste modelo. Cast para char* só é correto quando você está tratando storage como bytes e respeitando o objeto.",
          C("wrong_scale.c", `int xs[2] = { 1, 2 };\nint *p = xs;\np = (int *)((char *)p + 1);\nprintf("%d\\n", *p);\n`, "Endereço provavelmente desalinhado e aliasing inválido."),
          C("element.c", `int xs[2] = { 1, 2 };\nint *p = xs + 1;\nprintf("%d\\n", *p);\n`, "Avance em elementos, não em bytes, quando o tipo é int.")
        )
      ),
      "ponteiro para ponteiro": studio(
        C("01_argv_shape.c", `#include <stdio.h>\n\nint main(int argc, char **argv) {\n    if (argc > 1) puts(argv[1]);\n    return 0;\n}`, "argv é char**: cada argv[i] é char* para uma string. Dois níveis, dois lifetimes (tabela e caracteres)."),
        C("02_repoint.c", `#include <stdlib.h>\n\nint make_int(int **out) {\n    if (out == NULL) return 0;\n    int *p = malloc(sizeof *p);\n    if (!p) return 0;\n    *p = 7;\n    *out = p;\n    return 1;\n}`, "O callee precisa de int** para gravar o novo endereço no ponteiro do caller."),
        mistake(
          "malloc no callee gravando só na cópia local do ponteiro",
          "int *p no caller não muda se o callee faz int *tmp = malloc; e não escreve de volta. O vazamento fica no callee e o caller segue NULL.",
          C("lost.c", `void alloc(int *p) {\n    p = malloc(sizeof *p);\n}\n`, "p é cópia. A atribuição não alcança o caller. Além disso, p nem era int**."),
          C("out.c", `int alloc(int **p) {\n    if (!p) return 0;\n    *p = malloc(sizeof **p);\n    return *p != NULL;\n}\n`, "int** permite reapontar. O caller vira owner do bloco.")
        )
      ),
      "arrays vs ponteiros": studio(
        C("01_sizeof.c", `#include <stdio.h>\n\nvoid show(int *p, size_t n) {\n    printf("ptr=%zu n=%zu\\n", sizeof p, n);\n}\n\nint main(void) {\n    int a[4];\n    printf("array=%zu\\n", sizeof a);\n    show(a, sizeof a / sizeof a[0]);\n    return 0;\n}`, "sizeof a é o array inteiro. Dentro de show, sizeof p é o ponteiro. O comprimento viaja no parâmetro n."),
        C("02_index.c", `int a[3] = { 1, 2, 3 };\nint *p = a;\nint x = a[1];\nint y = p[1];\nint z = *(a + 1);\n`, "a[1], p[1] e *(a+1) designam o mesmo int enquanto p aponta para a[0] e o array vive."),
        mistake(
          "Retornar um array local 'convertido' em ponteiro",
          "O decay não estende lifetime. return local_array devolve o endereço de storage que termina no ret.",
          C("ret_arr.c", `int *nums(void) {\n    int xs[3] = { 1, 2, 3 };\n    return xs;\n}\n`, "xs decai para ponteiro dangling no return."),
          C("fill.c", `int nums(int *xs, int n) {\n    if (!xs || n < 3) return 0;\n    xs[0] = 1; xs[1] = 2; xs[2] = 3;\n    return 1;\n}\n`, "O caller fornece o array vivo.")
        )
      ),
      "passagem por ponteiro": studio(
        C("01_swap.c", `void swap(int *a, int *b) {\n    int t = *a;\n    *a = *b;\n    *b = t;\n}\n\nint main(void) {\n    int x = 1, y = 2;\n    swap(&x, &y);\n    return x == 2 && y == 1 ? 0 : 1;\n}`, "swap recebe endereços. Sem ponteiros, a função só trocaria cópias e x,y no main permaneceriam 1 e 2."),
        C("02_const.c", `int sum(const int *xs, int n) {\n    int s = 0;\n    for (int i = 0; i < n; ++i) s += xs[i];\n    return s;\n}`, "const int * promete que sum não escreve nos elementos. O ponteiro em si ainda pode ser incrementado localmente."),
        mistake(
          "Esquecer & no argumento e passar o valor",
          "swap(x, y) tenta converter ints em ponteiros ou nem compila com protótipo correto. Sem protótipo antigo, a ABI explode.",
          C("no_amp.c", `int x = 1, y = 2;\nswap(x, y);\n`, "Falta &; tipos não combinam com int *."),
          C("with_amp.c", `int x = 1, y = 2;\nswap(&x, &y);\n`, "Passe a localização dos objetos que devem mudar.")
        )
      )
    }
  })
};

export const cGuides: GuideMap = {
  ...cFoundationGuides,
  ...cSystemsGuides
};
