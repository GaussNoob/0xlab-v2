import { asmSnippet as A, snippet, studio, type TopicStudio } from "./types";

function miss(title: string, cause: string, wrong: string, right: string) {
  return {
    title,
    cause,
    wrong: A("wrong.asm", wrong, "Este recorte quebra ABI, encoding, privilégio ou o modelo de vetorização."),
    corrected: A("ok.asm", right, "A correção alinha registradores, stack e o contrato da plataforma.")
  };
}

export const assemblySystemsStudios: Readonly<Record<string, Readonly<Record<string, TopicStudio>>>> = {
  "asm-abi": {
    "Windows x64": studio(
      A("01_win64.asm", `; int sum(int a, int b)\nmov eax, ecx        ; 1º arg\nadd eax, edx        ; 2º arg\nret                 ; retorno em EAX`, "RCX, RDX, R8, R9 — depois stack. XMM0–3 para floats na mesma posição. RAX devolve inteiros."),
      A("02_home.asm", `; caller reservou 32 bytes de shadow space\nsum PROC\n    mov [rsp+8], rcx\n    mov eax, ecx\n    add eax, edx\n    ret\nsum ENDP`, "Home space existe mesmo com menos de quatro argumentos. O callee pode spill RCX ali; o caller já pagou os 32 bytes."),
      miss(
        "Passar o 1º argumento em RDI no Windows",
        "RDI/RSI são volatile no System V e nonvolatile no Windows x64. Copiar um prólogo Linux para um .obj MSVC corrompe RDI do caller e lê o arg no registrador errado.",
        `mov eax, edi\nadd eax, esi\nret`,
        `mov eax, ecx\nadd eax, edx\nret`
      )
    ),
    "System V AMD64": studio(
      A("01_sysv.asm", `; int sum(int a, int b)\nmov eax, edi\nadd eax, esi\nret`, "RDI, RSI, RDX, RCX, R8, R9. Inteiros/ponteiros voltam em RAX. XMM0–7 carregam floating."),
      A("02_six.asm", `; 6º inteiro já está em R9; o 7º viria em [RSP+8] na entrada\nmov eax, r9d\nret`, "Depois de seis integer args, a stack entra. Alinhamento: RSP % 16 == 8 na entrada da função."),
      miss(
        "Usar RCX como 1º argumento no Linux",
        "No System V o 1º integer arg é RDI e RCX é o 4º. Um callee escrito 'no estilo Windows' lê lixo e ignora o valor real que o compiler C colocou em RDI.",
        `mov eax, ecx\nret`,
        `mov eax, edi\nret`
      )
    ),
    "shadow space": studio(
      A("01_caller.asm", `; Windows x64 caller de foo(a,b)\nsub rsp, 40         ; 32 shadow + 8 de alinhamento (entrada já tinha 8)\nmov ecx, 1\nmov edx, 2\ncall foo\nadd rsp, 40`, "Os 32 bytes ficam imediatamente acima do return address da callee. Não são opcionais quando há menos de quatro args."),
      A("02_spill.asm", `; callee pode home os regs\nmov [rsp+8], rcx\nmov [rsp+16], rdx\n; ...\nret`, "Homes ajudam unwind e varargs. Não empurre os quatro primeiros na stack 'por hábito stdcall'."),
      miss(
        "Reservar só o espaço dos argumentos usados",
        "A ABI Windows pede 32 bytes sempre. Reservar 8 porque 'só há um int' desalinha a próxima CALL e deixa o callee escrever fora da área combinada.",
        `sub rsp, 8\nmov ecx, 1\ncall foo`,
        `sub rsp, 40\nmov ecx, 1\ncall foo\nadd rsp, 40`
      )
    ),
    "stack frame": studio(
      A("01_prologue.asm", `push rbp\nmov  rbp, rsp\nsub  rsp, 32\n; locals em [rbp-8] ...\nleave\nret`, "Frame = return addr + saved regs + locals + padding. O padding existe para a próxima CALL, não por estética."),
      A("02_no_fp.asm", `sub rsp, 40\nmov [rsp+32], rdi\n; ...\nadd rsp, 40\nret`, "Sem frame pointer, todos os offsets são RSP-relative e mudam depois de cada PUSH. Unwind info descreve isso."),
      miss(
        "Subtrair da stack sem considerar o return address",
        "Na entrada, RSP já aponta para o return address. Locals começam abaixo. Um diagrama que coloca o primeiro local em [RSP] na entrada sobrescreve o RIP de retorno.",
        `; na entrada:\nmov [rsp], rax      ; destrói return address`,
        `sub rsp, 16\nmov [rsp], rax\nadd rsp, 16\nret`
      )
    ),
    "call / ret": studio(
      A("01_callret.asm", `call callee         ; push RIP_next; RIP=callee\n; ...\ncallee:\n    ret             ; pop RIP`, "CALL e RET são um protocolo de stack. Um RET extra ou um CALL sem RET correspondente desvia para um endereço que era dado."),
      A("02_tail.asm", `; tail call: reusa o return address do caller\nmov edi, esi\njmp other           ; não é CALL; other fará RET para o caller original`, "JMP no lugar de CALL não empilha. Só é válido se a stack e os callee-saved estiverem no estado que 'other' espera."),
      miss(
        "RET com a stack desalinhada do CALL",
        "Se a função fez PUSH sem POP, RET interpreta o valor salvo (RBX, local, padding) como endereço de retorno. O crash aparece 'em outro lugar'.",
        `push rbx\nret`,
        `push rbx\n; ...\npop rbx\nret`
      )
    )
  },

  "asm-compiler": {
    compiler: studio(
      snippet("c", "01_sum.c", `int soma(int a, int b) {\n    return a + b;\n}`, "GCC, Clang e MSVC baixam a mesma função a ABIs diferentes. Compare -S -masm=intel com a versão do laboratório, não com um dump memorizado."),
      A("02_msvc.asm", `; MSVC x64 -O2 típico para soma\nmov eax, ecx\nadd eax, edx\nret`, "O compiler escolhe encoding e registradores. Sem a flag e a versão, 'o assembly de soma' não existe como verdade única."),
      miss(
        "Tratar um dump -O0 como o modelo da linguagem",
        "-O0 preserva locals na stack e prólogos verbosos. Produção usa -O2/-O3, inlining e deleção de código morto. Aprender só com -O0 ensina um filme que o optimizer não vai passar.",
        `; -O0: load de [rbp-4], add, store\n; achar que C 'é isso'`,
        `; meça -O0 e -O2 no mesmo source\n; a semântica observável permanece; a forma não`
      )
    ),
    optimization: studio(
      snippet("c", "01_dead.c", `int f(void) {\n    int x = 1 + 1;\n    return 2;\n}`, "O optimizer pode provar x inútil e emitir só mov eax,2. Isso não 'menta' o source: o comportamento observável é o mesmo."),
      snippet("c", "02_ub.c", `int g(int *p) {\n    int a = *p;\n    *p = 1;\n    return a + *p;\n}`, "Se o compiler assumir que p não aliasa de formas proibidas, pode reordenar. UB no source autoriza transformações que o -O0 ainda não faz."),
      miss(
        "Julgar otimização pelo número de instruções",
        "Menos linhas no dump não implica menos ciclos. Latência, throughput, cache e branches dominam. Sem benchmark e counters, a hipótese é estética.",
        `; "O2 tem 3 instr, então é 3× mais rápido que 9 instr em O0"`,
        `; meça o hot path com o mesmo workload\n; leia o optimization remark, não só o comprimento`
      )
    ),
    opcodes: studio(
      A("01_b8.asm", `mov eax, 10\n; B8 0A 00 00 00     opcode B8+rd, imm32 little endian`, "Opcode identifica uma forma, não necessariamente toda a instrução. Registradores e addressing frequentemente vivem em ModR/M."),
      A("02_rex.asm", `mov rax, 10\n; 48 C7 C0 0A 00 00 00   REX.W + mov r/m64, imm32 sign-extended`, "O prefixo REX seleciona largura 64 e os registradores altos. Dois dumps 'mov rax,10' podem ter encodings diferentes e equivalentes."),
      miss(
        "Igualar mnemonic a um único opcode",
        "MOV tem dezenas de encodings. B8+rd não é o mesmo que C7 /0. O disassembler escolhe uma grafia; os bytes é que são o fato.",
        `; "MOV é sempre B8"`,
        `mov eax, 10          ; B8 ...\nmov dword [rdi], 10 ; C7 /0 ...`
      )
    ),
    "instruction bytes": studio(
      A("01_len.asm", `nop                 ; 90           1 byte\nmov eax, 10         ; B8 0A 00 00 00  5 bytes\njmp  short $+2      ; EB 00        2 bytes`, "x86 tem comprimento variável 1–15. Um decoder que assume 4 bytes fixos dessincroniza o fluxo."),
      A("02_boundary.asm", `; RIP avança pelo tamanho decodificado, não pelo 'tamanho do mnemonic'\n; um immediate de 32 bits ocupa 4 bytes no fluxo mesmo se o valor cabe em 8 bits`, "Displacement e immediate entram no length. Prefixos também. A fronteira da próxima instrução é um fato do decoder."),
      miss(
        "Avançar RIP como se fosse RISC de 4 bytes",
        "Se o decoder erra o length, todas as instruções seguintes são lidas no meio de immediates. O 'lixo' no disassembly é dessincronização, não um opcode novo.",
        `; assumir 4 bytes e pular para o meio de B8 0A 00 00 00`,
        `; use um decoder: ndisasm/objdump/capstone\n; avance exatamente o size devolvido`
      )
    ),
    disassembly: studio(
      A("01_objdump.asm", `; objdump -d -Mintel a.out\n; mostra VA, bytes, mnemonic e operandos\n; não reconstitui tipos, nomes de variáveis nem macros`, "Disassembly é uma leitura dos bytes. O source original pode ter desaparecido no optimizer. Trate nomes do dump como hipóteses."),
      snippet("text", "02_limits.txt", `bytes        B8 0A 00 00 00\nmnemonic     mov eax, 0xa\nsource?      int x = 10;   ← hipótese, não prova\ntypes?       desapareceram`, "Um decompiler tenta uma hipótese de alto nível. Confirme com execução autorizada e com o binário que você mesmo construiu no laboratório."),
      miss(
        "Acreditar no nome do símbolo como prova de comportamento",
        "Símbolos ajudam a navegar. Strip, inlining e identical code folding fazem a mesma função aparecer com outro nome ou em outro endereço. Bytes + teste batem mais que o rótulo.",
        `; "chama foo() porque o plt diz foo"`,
        `; confirme o alvo real (PLT/GOT, thunk, inline)\n; execute o caso e compare o estado`
      )
    )
  },

  "asm-syscalls": {
    syscall: studio(
      A("01_write.asm", `; Linux x86-64, contrato desta tabela — não copie IDs Windows\nmov eax, 1          ; __NR_write\nmov edi, 1          ; fd = stdout\nlea rsi, [rel msg]\nmov edx, 3          ; count\nsyscall`, "A instrução SYSCALL troca de privilégio. O número em RAX escolhe o serviço. A libc ainda é o wrapper portável."),
      A("02_ret.asm", `syscall\ntest rax, rax\njs  .errno          ; valor negativo: -errno no Linux x86-64 raw`, "O retorno cru da syscall não é o mesmo que errno da libc. Wrappers traduzem, cancelam e escondem restart."),
      miss(
        "Tratar syscall como um CALL comum",
        "CALL permanece em user mode e usa a ABI C. SYSCALL usa a ABI do kernel (RCX/R11 clobbered no Linux x86-64) e muda RIP para um stub privilegiado.",
        `call write          ; ainda é user-mode libc\n; ≠ syscall`,
        `mov eax, 1\n; ... args da ABI de syscall ...\nsyscall`
      )
    ),
    interrupts: studio(
      A("01_kinds.asm", `; síncrono: INT / SYSCALL / fault de página na instrução atual\n; assíncrono: IRQ de dispositivo\n; trap: int3 para debug`, "Interrupção, exceção e syscall salvam contexto e escolhem handler. Só a syscall é uma entrada intencional de serviço."),
      A("02_int3.asm", `int3                ; CC  — breakpoint software\n; o debugger recupera o byte original`, "INT3 é um instrumento de observação, não um serviço de arquivo. Confundir com syscall mistura dois mundos."),
      miss(
        "Chamar toda entrada no kernel de 'interrupt'",
        "Syscall é síncrona e pedida pelo programa. IRQ é assíncrona. Page fault é uma exceção da instrução corrente. Os três compartilham a ideia de handler, não o motivo.",
        `int 0x80            ; legado i386, não é o modelo x86-64 atual`,
        `syscall             ; Linux x86-64\n; no Windows, use a API Win32 documentada`
      )
    ),
    "user mode": studio(
      A("01_ring.asm", `; user mode: RIP em páginas user, CPL=3\n; instruções privilegiadas (cli, hlt, wrsmr) #GP`, "O processo não mapeia RAM física à vontade. Ponteiros são virtuais e as permissões da página fecham o resto."),
      snippet("text", "02_boundary.txt", `app  -> libc/Win32\n     -> syscall/sysenter/int\n     -> kernel valida ptr/size/handle\n     -> objeto do kernel\n     -> retorno + status`, "A fronteira é estreita de propósito. Um ponteiro user passado ao kernel é capturado e validado, não 'acreditado'."),
      miss(
        "Achar que um ponteiro user é um endereço kernel",
        "O mesmo número pode ser VA de um processo. O kernel traduz e checa. Usar um ponteiro da aplicação como se fosse kernel-space é exatamente o que a boundary impede.",
        `syscall             ; rdi = ptr sem o kernel copiar`,
        `; o kernel faz copy_from_user / ProbeForRead\n; a aplicação só passa o VA e o length`
      )
    ),
    "kernel mode": studio(
      snippet("text", "01_validate.txt", `entrada syscall\n  captura args\n  lookup objeto (fd/handle)\n  check permission\n  opera\n  return status`, "Kernel mode não torna o código infalível. Torna o impacto de um bug maior. Por isso a validação é o começo, não um detalhe."),
      snippet("text", "02_no_trust.txt", `ponteiro user: copy\nlength: clamp\nhandle: tabela do processo\ntimeout: sempre`, "Um driver ou módulo que confia em buffer user sem captura reproduz a classe clássica de bug de kernel. No laboratório, modele a checagem."),
      miss(
        "Expor um serviço kernel sem quota",
        "Sem limite de tamanho, profundidade e tempo, um caller user esgota memória/CPU do sistema. A boundary também é um contrato de recurso.",
        `; copy loop até EAX=0 sem teto`,
        `; recuse length > MAX\n; cobre o copy com timeout e status`
      )
    ),
    "Native API": studio(
      snippet("text", "01_layers.txt", `app -> Kernel32/KernelBase (Win32)\n    -> ntdll (Native API / stubs)\n    -> syscall\n    -> executive / drivers`, "Win32 é o contrato estável da aplicação. Native API existe, parte documentada para casos específicos; números de serviço mudam entre builds."),
      snippet("c", "02_win32.c", `HANDLE h = CreateFileW(path, GENERIC_READ, FILE_SHARE_READ,\n    NULL, OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, NULL);\nif (h == INVALID_HANDLE_VALUE) return GetLastError();`, "No Windows, comece pela API documentada. GetLastError imediatamente após falha. Não grave um ID de syscall no source."),
      miss(
        "Hardcodar o número de syscall Windows",
        "O SSN muda com build, patch e, às vezes, com o processo. Código que 'funciona no seu Windows' quebra no próximo update e ainda foge do contrato público.",
        `mov eax, 0x55       ; SSN inventado\nsyscall`,
        `; CreateFileW / NtCreateFile documentado\n; deixe o ntdll daquele build escolher o stub`
      )
    )
  },

  "asm-simd": {
    SIMD: studio(
      snippet("cpp", "01_scalar.cpp", `void add(float *out, const float *a, const float *b, std::size_t n) {\n    for (std::size_t i = 0; i < n; ++i) out[i] = a[i] + b[i];\n}`, "SIMD é o mesmo loop com lanes. Não é um thread pool. O ganho aparece quando dados e independência alimentam as unidades vetoriais."),
      A("02_xmm.asm", `; 4 floats em XMM\nmovaps xmm0, [rdi]\naddps  xmm0, [rsi]\nmovaps [rdx], xmm0`, "Uma instrução trata o registrador como lanes. O resto do array (tail) ainda precisa de um caminho escalar ou de máscara."),
      miss(
        "Confundir SIMD com paralelismo de threads",
        "Quatro ADDs em XMM acontecem no fluxo de uma core. Mutex e atomics não entram. O limite vira largura de vetor, alinhamento, aliasing e banda de memória.",
        `; "addps cria 4 threads"`,
        `; 4 lanes no mesmo RIP\n; threads são outro mapa (OS)`
      )
    ),
    "SSE/SSE2": studio(
      A("01_sse2.asm", `movapd xmm0, [rdi]  ; 2 doubles\naddpd  xmm0, [rsi]\nmovapd [rdx], xmm0`, "SSE2 é baseline em x86-64: double e integer 128-bit. Formas legacy (não-VEX) podem criar dependências parciais diferentes das VEX."),
      A("02_pxor.asm", `pxor xmm0, xmm0     ; zera 128 bits\n; xorps também zera, com domínio floating`, "Zerar vetor tem encoding idiomático. Mixing SSE legacy com AVX posterior pede vzeroupper em alguns caminhos."),
      miss(
        "Usar MOVAPS em ponteiro não alinhado a 16",
        "MOVAPS/MOVAPD exigem alinhamento. O sintoma é #GP, não um resultado 'quase certo'. MOVUPS existe exatamente para o caso unaligned.",
        `movaps xmm0, [rdi]  ; rdi % 16 != 0`,
        `movups xmm0, [rdi]`
      )
    ),
    "AVX/AVX2": studio(
      A("01_avx.asm", `vmovaps ymm0, [rdi]\nvaddps  ymm0, ymm0, [rsi]\nvmovaps [rdx], ymm0\nvzeroupper`, "AVX amplia para 256 bits (YMM). VEX destroi a forma de 3 operandos. vzeroupper evita penalidade ao voltar para SSE legacy."),
      A("02_avx2.asm", `vpcmpeqd ymm0, ymm1, ymm2  ; integer 256-bit (AVX2)`, "AVX2 traz integer 256-bit. Frequência e downclock importam: meça, não assuma 2× de AVX."),
      miss(
        "Misturar AVX e SSE legacy sem vzeroupper",
        "Em várias microarquiteturas, YMM dirty + instrução SSE legacy paga uma penalidade de transição. O código 'correto' na ISA ainda pode ser lento.",
        `vaddps ymm0, ymm0, ymm1\naddps  xmm2, xmm3     ; transição cara`,
        `vaddps ymm0, ymm0, ymm1\nvzeroupper\naddps  xmm2, xmm3`
      )
    ),
    "AVX-512": studio(
      A("01_mask.asm", `; ilustrativo — só execute se CPUID e o SO habilitarem AVX-512\nvaddps zmm0 {k1}, zmm1, zmm2`, "AVX-512 não é um bit único: são subsets. Máscaras k1–k7 e ZMM de 512 bits exigem dispatch em runtime."),
      snippet("text", "02_dispatch.txt", `cpuid / xgetbv\n  baseline SSE2\n  if AVX2: caminho 256\n  if AVX-512 subset: caminho 512\nmedir frequência / energia`, "Um binário que assume ZMM em todas as máquinas falha em #UD. O caminho escalar/SSE2 continua sendo o contrato mínimo x86-64."),
      miss(
        "Compilar com -mavx512f e enviar a todos os usuários",
        "A instrução ilegal aborta o processo. Feature detect + fallback não é otimização precoce: é o mínimo para um binário honesto.",
        `vaddps zmm0, zmm1, zmm2   ; sem CPUID`,
        `; if (cpu.avx512f) avx512_add();\n; else avx2_add();`
      )
    ),
    "aligned memory": studio(
      snippet("cpp", "01_alignas.cpp", `alignas(32) float block[8];\nstatic_assert(alignof(decltype(block)) >= 32);`, "alignas/std::aligned_alloc documentam o contrato. O ponteiro que você recebe de new float[n] não promete 32 bytes."),
      A("02_load.asm", `vmovaps ymm0, [rdi] ; exige 32-byte align nesta forma\nvmovups ymm0, [rdi] ; aceita unaligned, pode cruzar cache line`, "Unaligned não é grátis: cruzar cache line/page custa. Alinhamento continua obrigatório para algumas instruções."),
      miss(
        "Ler o tail vetorial além do buffer",
        "Mesmo que a máscara ignore lanes extras, o LOAD pode tocar a próxima página e faultar. O restante precisa de caminho mascarado seguro ou de loop escalar.",
        `vmovups ymm0, [rdi+n-1]  ; 32 bytes a partir do último elemento`,
        `; processe n/8 lanes inteiras\n; tail com máscara ou scalar até n`
      )
    )
  },

  "asm-capstone": {
    profiling: studio(
      snippet("text", "01_profile.txt", `amostra: onde o tempo está\ntrace:   a sequência\ncounters: stall, miss, mispredict\nhot path != trecho visualmente complexo`, "Otimize o caminho que o perfil aponta no workload real. Um inner loop frio não paga o rewrite."),
      snippet("cpp", "02_keep.cpp", `// impeça o compiler de apagar o trabalho medido\nbenchmark::DoNotOptimize(acc);\nbenchmark::ClobberMemory();`, "Sem live output, -O3 apaga o loop. O número que você publica precisa sobreviver ao optimizer de propósito."),
      miss(
        "Otimizar o trecho que 'parece lento'",
        "Complexidade visual e custo dinâmico divergem. Sem amostra, você reescreve o prólogo e deixa o miss de cache no meio do loop.",
        `; reescrever o print de debug porque tem muitas linhas`,
        `; perf record / VTune no binário -O2\n; mude só o hotspot com regressão`
      )
    ),
    microarchitecture: studio(
      snippet("text", "01_lat_tp.txt", `latency:    ciclos até o resultado depender\nthroughput: resultados por ciclo quando independentes\nports:      quem executa add vs load vs branch`, "A ISA diz o resultado. A µarch diz o preço. Dois CPUs executam o mesmo opcode com stalls diferentes."),
      snippet("text", "02_evidence.txt", `hipótese: o add está no caminho crítico\nexperimento: quebre a dependência / aumente ILP\ncounter:   resource_stalls / uops_executed`, "Sem evidência de porta, cache ou branch, 'está lento por causa do assembly' é um palpite."),
      miss(
        "Usar só o número de uops do manual como prova",
        "O manual dá um modelo. Store-forwarding, 4k aliasing e mispredict mudam o quadro. Confirme com counters no silício que você tem.",
        `; "ADD tem 1 uop então é 1 ciclo sempre"`,
        `; meça dependente vs independente\n; leia o evento de stall correspondente`
      )
    ),
    VM: studio(
      snippet("cpp", "01_isa.cpp", `enum class Op : uint8_t { mov_ri = 0x10, add_rr = 0x20, halt = 0xff };\nstruct Cpu { uint32_t r[8]; uint32_t ip; };`, "Uma VM didática limita o subset. Formato, endian e faults entram no contrato antes da primeira instrução executada."),
      snippet("cpp", "02_step.cpp", `StepResult step(Cpu& cpu, std::span<const uint8_t> code) {\n    if (cpu.ip >= code.size()) return Fault::fetch;\n    switch (static_cast<Op>(code[cpu.ip++])) {\n      case Op::halt: return StepResult::halted;\n      default: return Fault::invalid_opcode;\n    }\n}`, "Decode valida todos os bytes antes do commit. Um opcode inválido não deixa IP no meio de um immediate."),
      miss(
        "Executar um opcode antes de validar o length",
        "Se o IP avança e só depois você descobre que faltam bytes, o estado ficou parcial. Faults devem ser atômicos em relação ao modelo da VM.",
        `cpu.ip++; auto op = code[cpu.ip]; // já passou do fim`,
        `if (cpu.ip >= code.size()) return Fault::fetch;\nconst auto op = code[cpu.ip];\n// valide size; só então ip += size`
      )
    ),
    emulator: studio(
      snippet("cpp", "01_flags.cpp", `struct Flags { bool z, c, s, o; };\nvoid add32(uint32_t& d, uint32_t s, Flags& f) {\n    const uint64_t w = uint64_t{d} + s;\n    f.c = w > 0xffffffffu;\n    d = uint32_t(w);\n    f.z = d == 0;\n}`, "Emular ADD é emular flags. Um tester diferencial contra o hardware (ou contra outro emulator) pega o off-by-one em OF."),
      snippet("cpp", "02_width.cpp", `void movzx_r32_r8(uint32_t& d, uint8_t s) { d = s; }\nvoid movsx_r32_r8(uint32_t& d, int8_t s) { d = uint32_t(int32_t{s}); }`, "Largura e extensão de sinal são o coração da ISA. Emular só o mnemonic sem a largura reproduz os bugs que a aula de MOV já mostrou."),
      miss(
        "Começar emulando x86 inteiro",
        "O espaço de opcodes, prefixos e modos é enorme. Uma ISA de 8 instruções com testes por opcode ensina mais do que um subset 'quase completo' sem oráculo.",
        `switch (op) { default: /* ignora */; }`,
        `switch (op) {\n  case Op::add_rr: return decode_add(cpu, code);\n  default: return Fault::invalid_opcode;\n}`
      )
    ),
    disassembler: studio(
      snippet("cpp", "01_decode.cpp", `struct Inst { uint64_t va; uint8_t bytes[15]; uint8_t size; char text[64]; };\nbool decode(std::span<const uint8_t> at, Inst& out);`, "O decoder devolve endereço, bytes, mnemonic, operandos e size. Input truncado vira erro, não um size inventado."),
      snippet("text", "02_sync.txt", `se size errado:\n  o próximo VA cai no meio de um immediate\n  o texto 'parece' instruções novas\nre-sincronizar exige uma fronteira conhecida (símbolo, após call)`, "Disassembly linear mente se a entrada não começa numa fronteira real. Use símbolos ou um trace para ancorar."),
      miss(
        "Avançar um size fixo quando o decode falha",
        "Um byte inválido não vira NOP de 1 byte só para o listing continuar 'bonito'. Reporte o erro e pare, ou ressincronize com uma regra explícita.",
        `if (!decode(p, inst)) { p += 1; continue; }`,
        `if (!decode(p, inst)) return DecodeError::invalid;\np += inst.size;`
      )
    )
  }
};
