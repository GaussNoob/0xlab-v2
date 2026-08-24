import { cSnippet as C, studio, type TopicStudio } from "./types";

function miss(title: string, cause: string, wrong: string, right: string) {
  return {
    title,
    cause,
    wrong: C("wrong.c", wrong, "Este recorte quebra ABI, restore, bound ou o contrato de laboratório (somente este processo)."),
    corrected: C("ok.c", right, "A correção preserva o original chamável e deixa o efeito previsível no debugger.")
  };
}

export const reverseHookStudios: Readonly<Record<string, Readonly<Record<string, TopicStudio>>>> = {
  "re-c-recovery": {
    "calling convention": studio(
      C("01_sysv.c", `#include <stdio.h>\n\nint add4(int a, int b, int c, int d) {\n    return a + b + c + d;\n}\n\nint main(void) {\n    printf("%d\\n", add4(1, 2, 3, 4));\n    return 0;\n}`, "System V: EDI, ESI, EDX, ECX. Windows x64: ECX, EDX, R8, R9. Sem a ABI, o C reconstruído troca os parâmetros."),
      C("02_float.c", `#include <stdio.h>\n\nfloat scale(float x, float k) { return x * k; }\n\nint main(void) {\n    printf("%.1f\\n", (double)scale(2.f, 3.f));\n    return 0;\n}`, "Floats viajam em XMM0. Um decompiler que promove tudo a int inventa o tipo errado."),
      miss(
        "Assumir sempre cdecl com args na stack",
        "x86-64 passa os primeiros inteiros em registradores. Reconstruir a função como se fosse ia-32 cdecl troca ordem e apaga shadow space no Windows.",
        `int add(int a, int b) { return a + b; } /* 'push b; push a; call' no x64 */\n`,
        `#include <stdio.h>\nint add(int a, int b) { return a + b; }\nint main(void) { printf("%d\\n", add(5, 6)); return 0; }\n`
      )
    ),
    "stack locals": studio(
      C("01_frame.c", `#include <stdio.h>\n\nint sum3(int a, int b, int c) {\n    int t = a + b;\n    return t + c;\n}\n\nint main(void) {\n    printf("%d\\n", sum3(1, 2, 3));\n    return 0;\n}`, "Em -O0, t vive num slot. Em -O2 some. Locals reconstruídas são hipóteses de debug, não o layout de release."),
      C("02_array.c", `#include <stdio.h>\n\nint main(void) {\n    char buf[8] = "lab";\n    printf("%s\\n", buf);\n    return 0;\n}`, "Buffer automático abaixo do saved RBP/return no modelo clássico. Offsets mudam com canary, shadow space e alinhamento."),
      miss(
        "Copiar offsets de um tutorial de outra build",
        "Canary, /GS, frame pointer omission e ABI mudam o frame. Meça o listing deste compilador, neste -O, neste binário da plataforma.",
        `/* [rbp-0x20] sempre é buf — falso entre MSVC e gcc -O2 */\n`,
        `#include <stdio.h>\nint main(void) {\n    volatile char buf[8] = "lab";\n    printf("%s\\n", buf);\n    return 0;\n}`
      )
    ),
    "reconstructing structs": studio(
      C("01_layout.c", `#include <stdio.h>\n#include <stddef.h>\n\nstruct Player { float x, y, z; int hp; };\n\nint main(void) {\n    printf("hp@%zu\\n", offsetof(struct Player, hp));\n    return 0;\n}`, "Campos viram offsets. Padding entre z e hp pode existir. static_assert/offsetof no lab valida a hipótese."),
      C("02_access.c", `#include <stdio.h>\n\nstruct Rec { int id; int n; };\n\nint take_n(struct Rec *r) { return r->n; }\n\nint main(void) {\n    struct Rec r = { 9, 4 };\n    printf("%d\\n", take_n(&r));\n    return 0;\n}`, "Load [rdi+4] sugere o segundo int. Sem tamanho do struct, o decompiler inventa campos."),
      miss(
        "Ignorar padding e alinhamento",
        "Um int depois de três floats pode estar em +12 ou +16. A hipótese de struct precisa fechar com sizeof e com o store observado.",
        `struct S { char c; int n; }; /* achar que n está em +1 */\n`,
        `#include <stdio.h>\n#include <stddef.h>\nstruct S { char c; int n; };\nint main(void) {\n    printf("n@%zu sizeof=%zu\\n", offsetof(struct S, n), sizeof(struct S));\n    return 0;\n}`
      )
    ),
    "return ABI": studio(
      C("01_int.c", `#include <stdio.h>\n\nint code(void) { return 7; }\n\nint main(void) {\n    printf("%d\\n", code());\n    return 0;\n}`, "Inteiro/pointer retorna em RAX/EAX. Struct grande pode usar slot oculto. O C reconstruído deve bater com o mov eax, imm."),
      C("02_pair.c", `#include <stdio.h>\n\nstruct Pair { int a; int b; };\nstruct Pair mk(void) { struct Pair p = { 1, 2 }; return p; }\n\nint main(void) {\n    struct Pair p = mk();\n    printf("%d %d\\n", p.a, p.b);\n    return 0;\n}`, "Dois ints podem caber em RAX (packed) ou em memória. Compare o listing: se há hidden pointer, a assinatura C não é Pair mk(void) simples."),
      miss(
        "Descartar o valor de retorno porque a função 'é void no IDA'",
        "O decompiler chuta void quando ninguém usa EAX. O caller pode ter ignorado o status. Confira a call site.",
        `void f(void) {} /* na verdade devolvia int de erro */\n`,
        `#include <stdio.h>\nint f(void) { return 0; }\nint main(void) { printf("%d\\n", f()); return 0; }\n`
      )
    ),
    "compiler leftovers": studio(
      C("01_dead.c", `#include <stdio.h>\n\nint live(int x) {\n    int unused = x * 2;\n    (void)unused;\n    return x + 1;\n}\n\nint main(void) {\n    printf("%d\\n", live(4));\n    return 0;\n}`, "Em -O2 unused some. Reconstruir C a partir de -O2 não recupera variáveis de debug. Sobram efeitos e ABI."),
      C("02_inline.c", `#include <stdio.h>\n\nstatic int twice(int x) { return x + x; }\n\nint main(void) {\n    printf("%d\\n", twice(5));\n    return 0;\n}`, "Inlining apaga a call. A 'função' no source pode não existir no binário. Não invente um frame que o optimizer fundiu."),
      miss(
        "Tratar listing -O2 como source comentado",
        "CSE, inlining e DCE apagam nomes. O C recuperado é um modelo que reproduz efeitos, não um pretty-print do arquivo original.",
        `/* cada local C tem um slot — falso em release */\n`,
        `#include <stdio.h>\nint main(void) {\n    printf("%d\\n", 10);\n    return 0;\n}`
      )
    )
  },

  "re-hooks": {
    "function pointer hook": studio(
      C("01_slot.c", `#include <stdio.h>\n\ntypedef int (*Dmg)(int hp, int amt);\n\nint original(int hp, int amt) { return hp - amt; }\nint hooked(int hp, int amt) {\n    printf("log hp=%d amt=%d\\n", hp, amt);\n    return original(hp, amt);\n}\nstatic Dmg apply = original;\n\nint main(void) {\n    apply = hooked; /* LAB: this binary only */\n    printf("%d\\n", apply(10, 3));\n    return 0;\n}`, "Original → hook logger → original. O slot é um ponteiro neste processo, stand-in honesto da IAT."),
      C("02_toggle.c", `#include <stdio.h>\n\ntypedef void (*Fn)(void);\nstatic void real(void) { puts("real"); }\nstatic void wrap(void) { puts("wrap"); real(); }\nstatic Fn slot = real;\n\nint main(void) {\n    slot();\n    slot = wrap;\n    slot();\n    slot = real;\n    slot();\n    return 0;\n}`, "Instalar e restaurar o mesmo slot prova que o hook é reversível. Sem restore, você não compara com o baseline."),
      miss(
        "Substituir o ponteiro e não chamar o original",
        "Hook que engole a função quebra o lab game e a lição. Telemetria observa; o estado (health, tick) continua correto depois.",
        `int hooked(int hp, int amt) { printf("log\\n"); return hp; } /* original nunca corre */\n`,
        `#include <stdio.h>\nint original(int hp, int amt) { return hp - amt; }\nint hooked(int hp, int amt) { printf("log\\n"); return original(hp, amt); }\nint main(void) { printf("%d\\n", hooked(10, 1)); return 0; }\n`
      )
    ),
    "IAT hook": studio(
      C("01_iat_slot.c", `#include <stdio.h>\n\ntypedef int (*Puts)(const char *);\nstatic Puts iat;\nstatic Puts orig;\nstatic int spy(const char *s) {\n    fputs("spy:", stdout);\n    return orig(s);\n}\n\nint main(void) {\n    orig = puts;\n    iat = orig;\n    iat = spy; /* modelo de IAT: slot deste módulo */\n    iat("hi\\n");\n    iat = orig;\n    return 0;\n}`, "Troca o slot, guarda o original em outro ponteiro, chama, restaura. Não é WriteProcessMemory na IAT de outro PID."),
      C("02_resolve.c", `#include <stdio.h>\n\nint main(void) {\n    printf("%p\\n", (void *)(void (*)(void))puts);\n    return 0;\n}`, "GetProcAddress educacional é 'qual endereço este módulo usa'. O lab resolve símbolos próprios ou libc do sandbox."),
      miss(
        "Escrever um patcher de IAT para PID arbitrário",
        "Ferramenta que aceita qualquer processo sai do laboratório e vira ofensiva. O exercício amarra o slot a uma tabela estática deste executável.",
        `/* OpenProcess(pid) + escrever IAT — fora de escopo */\n`,
        `#include <stdio.h>\ntypedef void (*Fn)(const char *);\nstatic Fn slot;\nint main(void) {\n    slot = (Fn)puts;\n    slot("own IAT model\\n");\n    return 0;\n}`
      )
    ),
    trampoline: studio(
      C("01_model.c", `#include <stdio.h>\n#include <string.h>\n\n/* Modelo: guardar o ponteiro original e um "prólogo" simbólico.\n * Não copia bytes de JMP rel32 para código de terceiros. */\ntypedef int (*Fn)(int);\nint target(int x) { return x + 1; }\nint trampoline(int x) { return target(x); }\nstatic Fn slot = target;\n\nint main(void) {\n    Fn saved = slot;\n    slot = trampoline;\n    printf("%d\\n", slot(4));\n    slot = saved;\n    printf("%d\\n", slot(4));\n    return 0;\n}`, "Trampoline real guarda bytes do prólogo e salta de volta. Aqui o equivalente seguro é salvar o ponteiro e restaurar."),
      C("02_bytes.c", `#include <stdio.h>\n#include <stdint.h>\n\nint main(void) {\n    /* JMP rel32 educacional: E9 xx xx xx xx — só como diagrama */\n    unsigned char jmp_rel32[5] = { 0xE9, 0, 0, 0, 0 };\n    printf("opcode=%02X len=%d\\n", jmp_rel32[0], 5);\n    return 0;\n}`, "O encoding existe na ISA. A aula mostra o tamanho do prólogo; não aplica o patch em módulo alheio."),
      miss(
        "Overwrite de prólogo sem guardar os bytes",
        "Sem trampoline (cópia do prólogo), você não consegue chamar o original. Restore vira chute e o processo do lab fica quebrado.",
        `/* memset(fn, 0x90, 5) sem backup */\n`,
        `#include <stdio.h>\ntypedef int (*Fn)(int);\nint orig(int x) { return x; }\nint wrap(int x) { return orig(x) + 0; }\nint main(void) {\n    Fn slot = orig;\n    Fn saved = slot;\n    slot = wrap;\n    printf("%d\\n", slot(1));\n    slot = saved;\n    printf("%d\\n", slot(1));\n    return 0;\n}`
      )
    ),
    "prologue detour": studio(
      C("01_len.c", `#include <stdio.h>\n\nint add(int a, int b) { return a + b; }\n\nint main(void) {\n    printf("%d\\n", add(2, 3));\n    return 0;\n}`, "Detour precisa de um prólogo completo (instruções inteiras). Cortar no meio do ModR/M explode o decoder — por isso o lab usa ponteiro, não memcpy em .text."),
      C("02_abi.c", `#include <stdio.h>\n\nint wrap(int a, int b, int (*orig)(int, int)) {\n    printf("detour\\n");\n    return orig(a, b);\n}\nint add(int a, int b) { return a + b; }\n\nint main(void) {\n    printf("%d\\n", wrap(8, 1, add));\n    return 0;\n}`, "O wrapper respeita a mesma ABI. Shadow space e volatile registers no x64 quebram se o detour for artesanal e errado."),
      miss(
        "Patch de 5 bytes em função hot-patchable sem medir",
        "MSVC às vezes deixa mov edi,edi; nem todo prólogo tem 5 bytes livres. No lab, não escreva .text: redirecione o slot de função.",
        `/* escrever E9 no início de add sem disasm */\n`,
        `#include <stdio.h>\nint add(int a, int b) { return a + b; }\nint main(void) { printf("%d\\n", add(1, 1)); return 0; }\n`
      )
    ),
    "restore and telemetry": studio(
      C("01_restore.c", `#include <stdio.h>\n\ntypedef int (*Fn)(int);\nint orig(int x) { return x * 2; }\nint hook(int x) { printf("t=%d\\n", x); return orig(x); }\nstatic Fn slot = orig;\n\nint main(void) {\n    Fn saved = slot;\n    slot = hook;\n    printf("%d\\n", slot(3));\n    slot = saved;\n    printf("%d\\n", slot(3));\n    return 0;\n}`, "Telemetria no hook; restore devolve o baseline. Mini AC do lab pode marcar slot != expected."),
      C("02_log.c", `#include <stdio.h>\n\nstatic int calls;\nint work(int x) { calls++; return x; }\n\nint main(void) {\n    work(1); work(2);\n    printf("calls=%d\\n", calls);\n    return 0;\n}`, "Contador no próprio processo é telemetria honesta. Não envie o log para fora da sandbox."),
      miss(
        "Deixar o hook instalado como 'patch permanente'",
        "Sem restore você não prova causalidade: o comportamento pode ser o hook, um bug, ou os dois. A aula exige baseline → hook → baseline.",
        `static int (*slot)(int); /* instala e nunca volta */\n`,
        `#include <stdio.h>\nint orig(int x) { return x; }\nint main(void) {\n    int (*slot)(int) = orig;\n    int (*saved)(int) = slot;\n    slot = orig;\n    printf("%d\\n", slot(1));\n    slot = saved;\n    return 0;\n}`
      )
    )
  },

  "re-graphics": {
    "render loop": studio(
      C("01_loop.c", `#include <stdio.h>\n\nint main(void) {\n    int frame = 0;\n    while (frame < 3) {\n        printf("poll update draw present %d\\n", frame);\n        frame++;\n    }\n    return 0;\n}`, "Poll → update → draw → present. Instrumente fases no próprio renderer; capture de terceiros não é o exercício."),
      C("02_dt.c", `#include <stdio.h>\n\nint main(void) {\n    int acc = 0, dt = 16;\n    while (acc < 48) acc += dt;\n    printf("ticks=%d\\n", acc / dt);\n    return 0;\n}`, "Fixed timestep descola física de FPS. Frame capture sem dt mistura simulação e apresentação."),
      miss(
        "Tratar o framebuffer como o game state",
        "Pixels atrasam um frame. Saúde e posição 'reais' estão nas structs, iguais à trilha de game security no lab.",
        `/* ler a cor do pixel do HP em vez do int health */\n`,
        `#include <stdio.h>\nint main(void) {\n    int health = 100;\n    printf("state=%d not a pixel\\n", health);\n    return 0;\n}`
      )
    ),
    swapchain: studio(
      C("01_idx.c", `#include <stdio.h>\n\nint main(void) {\n    int images[2] = { 0, 1 };\n    int i = 0;\n    printf("acquire %d\\n", images[i]);\n    i = 1 - i;\n    printf("present next=%d\\n", images[i]);\n    return 0;\n}`, "Duas imagens: acquire, render, present. Ownership muda; inspecionar o buffer do frame anterior mente."),
      C("02_sync.c", `#include <stdio.h>\n\nint main(void) {\n    int gpu_busy = 1;\n    if (gpu_busy) puts("wait fence before reuse");\n    else puts("reuse");\n    return 0;\n}`, "Sem fence/vsync o CPU reescreve um recurso ainda na GPU. O capture precisa do índice certo."),
      miss(
        "Reusar a imagem antes do present completar",
        "Frames in flight. O recurso observado pode ser do frame N-1 se o índice e a sincronização não forem seguidos.",
        `/* write image[0] while GPU still presents image[0] */\n`,
        `#include <stdio.h>\nint main(void) {\n    puts("track image index + fence");\n    return 0;\n}`
      )
    ),
    shaders: studio(
      C("01_bind.c", `#include <stdio.h>\n\nint main(void) {\n    int slot = 0;\n    printf("vs constants slot %d\\n", slot);\n    return 0;\n}`, "Bindings revelam uniforms. Reflection no próprio pipeline; não infira slots por tentativa em jogo alheio."),
      C("02_pass.c", `#include <stdio.h>\n\nint main(void) {\n    puts("pass: depth prepass then color");\n    return 0;\n}`, "Markers e passes organizam o capture. Uma draw isolada sem o pass mente sobre o target."),
      miss(
        "Achar que o nome do shader no disco é o que a GPU executou",
        "HLSL/GLSL compilam para ISA. O artefato é o blob ligado ao PSO/program. Source no repo pode não bater com o driver cache.",
        `/* abrir .hlsl e chamar de evidência do frame */\n`,
        `#include <stdio.h>\nint main(void) {\n    puts("inspect bound shader blob + reflection");\n    return 0;\n}`
      )
    ),
    camera: studio(
      C("01_view.c", `#include <stdio.h>\n\nint main(void) {\n    float eye[3] = { 0.f, 1.f, 5.f };\n    printf("eye %.0f %.0f %.0f\\n", eye[0], eye[1], eye[2]);\n    return 0;\n}`, "Câmera é view + projection. Em memória pode estar transposta. Confirme a convenção do renderer do lab."),
      C("02_mvp.c", `#include <stdio.h>\n\nint main(void) {\n    puts("model * view * proj — order is a contract");\n    return 0;\n}`, "MVP versus PVM. Row vs column major muda o dump de 16 floats. Anote handedness."),
      miss(
        "Copiar a view matrix de um overlay de outro jogo",
        "Offsets e layout pertencem a este binário. World-to-screen da trilha de graphics usa o mesmo renderer educacional.",
        `/* 16 floats de um tutorial online colados como 'a câmera' */\n`,
        `#include <stdio.h>\nint main(void) {\n    float m[16] = {0};\n    m[0] = m[5] = m[10] = m[15] = 1.f;\n    printf("identity lab matrix %f\\n", m[0]);\n    return 0;\n}`
      )
    )
  }
};
