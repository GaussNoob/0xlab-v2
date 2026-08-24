import { cppSnippet as CXX, studio, type TopicStudio } from "./types";

function miss(title: string, cause: string, wrong: string, right: string) {
  return {
    title,
    cause,
    wrong: CXX("wrong.cpp", wrong, "Este recorte ignora a fronteira de processo, o original ou o alvo do Arena Lab."),
    corrected: CXX("ok.cpp", right, "A correção amarra a ferramenta ao processo da plataforma e devolve o controle ao original.")
  };
}

export const gsecToolsStudios: Readonly<Record<string, TopicStudio>> = {
  "internal tools": studio(
    CXX("01_internal.cpp", `#include <cstdio>\n\nstruct Player { int health; };\n\nint main() {\n    Player p{100};\n    std::printf("internal health=%d\\n", p.health);\n    return 0;\n}`, "Internal compartilha o address space. Overlay lê Player* direto. Crash do tool derruba o lab game."),
    CXX("02_same_heap.cpp", `#include <cstdio>\n\nint main() {\n    std::puts("same heap, same pointers, same lifetime as the tick");\n    return 0;\n}`, "Ponteiro válido no jogo é válido no módulo interno. Não envie esse ponteiro para um processo externo."),
    miss(
      "Assumir que internal é sempre 'mais fácil e seguro'",
      "Mesmo espaço significa mesmo blast radius. Um hook ruim congela o Arena. External isola a falha e paga com atraso e racing.",
      `Player* p = game->local; p->health = 999; /* sem telemetria nem AC */\n`,
      `#include <cstdio>\nstruct Player { int health; };\nint main() {\n    Player p{100};\n    std::printf("%d\\n", p.health);\n    return 0;\n}`
    )
  ),
  "external tools": studio(
    CXX("01_pid.cpp", `#include <cstdio>\n\nint main() {\n    std::puts("external tool: debug handle to the Arena PID only");\n    return 0;\n}`, "Outro processo. Read atravessa o kernel. O handle aponta ao filho da plataforma, não a um título da loja."),
    CXX("02_copy.cpp", `#include <cstdio>\n#include <cstdint>\n\nint main() {\n    std::uint32_t health = 100;\n    std::printf("copied bytes %u\\n", health);\n    return 0;\n}`, "A tool vê uma cópia. Sem sync com o frame, health é de outro tick. Documente o instante."),
    miss(
      "OpenProcess em PID digitado pelo usuário",
      "Campo PID livre sai do laboratório. A UI do lab escolhe o processo Arena que ela mesma lançou.",
      `OpenProcess(PROCESS_ALL_ACCESS, FALSE, user_pid);\n`,
      `#include <cstdio>\nint main() {\n    std::puts("target = spawn_arena_child()");\n    return 0;\n}`
    )
  ),
  "process boundary": studio(
    CXX("01_va.cpp", `#include <cstdio>\n\nint main() {\n    int x = 1;\n    std::printf("VA %p is meaningless in another process\\n", (void*)&x);\n    return 0;\n}`, "Espaços de endereço não compartilham ponteiros crus. External traduz via Read no alvo autorizado."),
    CXX("02_map.cpp", `#include <cstdio>\n\nint main() {\n    std::puts("module base in game != base in tool");\n    return 0;\n}`, "Rebase/ASLR: some RVA do módulo do jogo, não um absoluto copiado da tool."),
    miss(
      "Dereferenciar o ponteiro do jogo dentro da tool",
      "É um inteiro. Sem Read/Write educacional no par lab-game/lab-tool, o acesso é no seu próprio processo e está errado.",
      `Player* p = (Player*)game_va; return p->health;\n`,
      `#include <cstdio>\n#include <cstdint>\nint main() {\n    std::uintptr_t game_va = 0;\n    std::printf("copy via lab Read, va=%llu\\n", (unsigned long long)game_va);\n    return 0;\n}`
    )
  ),
  "function hook": studio(
    CXX("01_hook.cpp", `#include <cstdio>\n\nusing DamageFn = int (*)(int, int);\nint original_damage(int hp, int amt) { return hp - amt; }\nint hooked_damage(int hp, int amt) {\n    std::printf("ApplyDamage %d %d\\n", hp, amt);\n    return original_damage(hp, amt);\n}\nDamageFn apply_damage = original_damage;\n\nint main() {\n    apply_damage = hooked_damage;\n    std::printf("%d\\n", apply_damage(10, 3));\n    apply_damage = original_damage;\n    return 0;\n}`, "lab_hook.cpp: ponteiro no próprio binário. Visualize no Hook Lab. Sem loader para PID alheio."),
    CXX("02_abi.cpp", `#include <cstdio>\n\nint add(int a, int b) { return a + b; }\nint main() {\n    std::printf("%d\\n", add(1, 2));\n    return 0;\n}`, "O wrapper respeita a ABI do lab game. Shadow space errado crasha de forma visível — isso é evidência, não um bypass."),
    miss(
      "Hook que descarta o original",
      "ApplyDamage precisa aplicar dano. Logger observa e devolve. Stub que trava health em 100 não ensina o fluxo nem a detecção.",
      `int hooked(int hp, int) { return hp; }\n`,
      `#include <cstdio>\nint orig(int hp, int a) { return hp - a; }\nint hook(int hp, int a) { std::printf("log\\n"); return orig(hp, a); }\nint main() { std::printf("%d\\n", hook(8, 1)); return 0; }\n`
    )
  ),
  "IAT trampoline": studio(
    CXX("01_iat.cpp", `#include <cstdio>\n\nusing Puts = int (*)(const char*);\nPuts orig = std::puts;\nPuts slot = orig;\nint spy(const char* s) {\n    std::fputs("IAT:", stdout);\n    return orig(s);\n}\nint main() {\n    slot = spy;\n    slot("lab\\n");\n    slot = orig;\n    return 0;\n}`, "IAT = slot; trampoline = guardar orig. Modelo no .data deste módulo, não patch em ntdll alheia."),
    CXX("02_bytes.cpp", `#include <cstdio>\n\nint main() {\n    std::puts("E9 rel32 is a diagram; restore uses the saved pointer");\n    return 0;\n}`, "Encoding para reconhecer prólogo no listing do Arena. Sem VirtualProtect em .text de terceiros."),
    miss(
      "Injector + IAT patch genérico",
      "Ferramenta que recebe path de DLL e PID arbitrário sai da classificação RESEARCH do laboratório.",
      `inject(pid, dll);\n`,
      `#include <cstdio>\nint main() {\n    std::puts("hook slot compiled into this lab binary");\n    return 0;\n}`
    )
  ),
  "calling original": studio(
    CXX("01_tail.cpp", `#include <cstdio>\n\nint orig(int x) { return x + 1; }\nint hook(int x) { return orig(x); }\nint main() {\n    std::printf("%d\\n", hook(4));\n    return 0;\n}`, "Chamar o original é o contrato. Trampoline existe para isso. Sem orig, o tick quebra."),
    CXX("02_order.cpp", `#include <cstdio>\n\nint orig(int hp, int a) { return hp - a; }\nint hook(int hp, int a) {\n    std::printf("before %d\\n", hp);\n    int n = orig(hp, a);\n    std::printf("after %d\\n", n);\n    return n;\n}\nint main() {\n    std::printf("%d\\n", hook(10, 1));\n    return 0;\n}`, "Log before/after prova que o original correu. Mini AC pode correlacionar dano esperado vs aplicado."),
    miss(
      "Chamar orig depois de já ter alterado os argumentos destrutivamente",
      "Se o logger muta amount e depois chama orig, você mistura observação e cheat. Copie os args para o log; passe os originais adiante.",
      `int hook(int hp, int a) { a = 0; return orig(hp, a); }\n`,
      `#include <cstdio>\nint orig(int hp, int a) { return hp - a; }\nint hook(int hp, int a) {\n    std::printf("amt=%d\\n", a);\n    return orig(hp, a);\n}\nint main() { std::printf("%d\\n", hook(10, 2)); return 0; }\n`
    )
  ),
  "hook restore": studio(
    CXX("01_restore.cpp", `#include <cstdio>\n\nusing Fn = int (*)(int);\nint orig(int x) { return x; }\nint hook(int x) { std::printf("h\\n"); return orig(x); }\nint main() {\n    Fn slot = orig;\n    Fn saved = slot;\n    slot = hook;\n    std::printf("%d\\n", slot(1));\n    slot = saved;\n    std::printf("%d\\n", slot(1));\n    return 0;\n}`, "Restore é o A/B. Detecção do AC fictício compara slot com o módulo esperado."),
    CXX("02_telemetry.cpp", `#include <cstdio>\n\nint main() {\n    std::puts("event=hook_installed module=lab_game restored=1");\n    return 0;\n}`, "Telemetria: instalado, restaurado, hash do binário. Sem isso o Mini AC não explica o alerta."),
    miss(
      "Patch permanente de bytes sem backup",
      "Sem restore você não prova causalidade e quebra o lab game. O exercício exige baseline visível depois da desinstalação.",
      `slot = hook; /* never saved */\n`,
      `#include <cstdio>\nint orig(int x) { return x; }\nint main() {\n    int (*slot)(int) = orig;\n    auto saved = slot;\n    slot = saved;\n    std::printf("%d\\n", slot(3));\n    return 0;\n}`
    )
  )
};
