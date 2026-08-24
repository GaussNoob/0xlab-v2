import { asmSnippet as A, snippet, studio, type TopicStudio } from "./types";

function miss(title: string, cause: string, wrong: string, right: string) {
  return {
    title,
    cause,
    wrong: A("wrong.asm", wrong, "Este recorte quebra largura, flags, addressing ou o contrato da ABI."),
    corrected: A("ok.asm", right, "A correção deixa o efeito da instrução previsível no debugger.")
  };
}

export const assemblyCoreStudios: Readonly<Record<string, Readonly<Record<string, TopicStudio>>>> = {
  "asm-bits": {
    binary: studio(
      A("01_mask.asm", `; AL = 0b10101100\nmov al, 0xAC\nand al, 0x0F     ; isola nibble baixo: 0x0C\nshl al, 1         ; 0x18`, "Máscara e shift operam sobre a largura da instrução. Os bits que você não toca permanecem; AL não é um int abstrato."),
      A("02_fields.asm", `; flags empacotadas em 8 bits\nmov al, 0b0100_0001  ; bit0=present, bit6=dirty\ntest al, 1\njz  .absent\ntest al, 1 << 6\njz  .clean`, "Campos de bits são convenção do programa. A CPU só vê AND/TEST e o resultado nas flags."),
      miss(
        "Shift além da largura visível",
        "Em 8 bits, deslocar 8 vezes não 'esvazia um inteiro infinito': os bits saem do registrador e o que resta depende da instrução e da contagem mascarada da ISA.",
        `mov al, 1\nshl al, 8    ; em x86 a contagem de 8 bits é mascarada; não pense em matemática de lápis`,
        `mov al, 1\nshl al, 1    ; um bit de cada vez, com largura explícita\n; AL = 2`
      )
    ),
    hex: studio(
      A("01_hex.asm", `mov eax, 0x000000FF   ; 255 unsigned, ou -1 se viesse de um byte sinalizado\nmov ecx, 0xDEADBEEF`, "Cada par hex é um byte. 0xFF cabe em 8 bits; 0xDEADBEEF exige 32. Sem largura, o dígito não significa nada."),
      A("02_imm_width.asm", `mov al,  0xFF         ; 8 bits\nmov ax,  0xFFFF       ; 16 bits\nmov eax, 0xFFFFFFFF   ; 32 bits, e RAX[63:32] zera`, "O encoding da immediate segue a largura do destino. Comparar dumps hex sem anotar a largura mistura valor e padding."),
      miss(
        "Ler 0xFF como sempre 255",
        "0xFF é um padrão de bits. Como unsigned de 8 bits vale 255; como signed vale -1. MOVZX e MOVSX escolhem qual interpretação sobrevive na extensão.",
        `mov al, 0xFF\nmov eax, eax   ; não estende o byte; só reescreve EAX`,
        `mov al, 0xFF\nmovzx eax, al  ; 0x000000FF\nmovsx ecx, al  ; 0xFFFFFFFF`
      )
    ),
    "two's complement": studio(
      A("01_neg.asm", `mov eax, 5\nneg eax            ; EAX = -5 = 0xFFFFFFFB\nadd eax, 5         ; volta a zero, ZF=1`, "NEG inverte e soma um módulo 2^N. O bit alto participa do valor signed; o padrão de bits é o mesmo do unsigned equivalente."),
      A("02_min.asm", `mov eax, 0x80000000 ; INT_MIN em 32 bits\nneg eax             ; overflow signed: o bit de sinal permanece`, "INT_MIN não tem positivo representável na mesma largura. OF pode acender; o resultado continua 0x80000000."),
      miss(
        "Tratar overflow signed como wrap 'inofensivo'",
        "Complemento de dois wrapa módulo 2^N. Isso é definido para a representação, mas C signed overflow é UB: o assembly que você vê em -O2 pode ter desaparecido.",
        `mov eax, 0x7FFFFFFF\nadd eax, 1          ; 0x80000000 — válido em asm, perigoso se veio de int C`,
        `mov eax, 0x7FFFFFFF\nadd eax, 1\njo  .overflow       ; trate OF se a semântica signed importa`
      )
    ),
    "little endian": studio(
      A("01_store.asm", `mov eax, 0x12345678\nmov [buffer], eax\n; bytes em endereços crescentes: 78 56 34 12`, "O registrador mostra o valor lógico. O dump mostra bytes. Little endian coloca o byte menos significativo no menor endereço."),
      A("02_load_byte.asm", `mov eax, 0x12345678\nmov [buf], eax\nmovzx ecx, byte [buf]   ; ECX = 0x78`, "Ler um byte do início do dword não devolve 0x12. Quem quer o byte alto calcula offset 3 ou usa shifts."),
      miss(
        "Inverter a string hex em vez dos bytes",
        "Endianness reordena bytes, não nibble a nibble nem os bits dentro do byte. 0x1234 não vira 0x2143 no dump: vira 34 12.",
        `mov ax, 0x1234\nmov [p], ah\nmov [p+1], al   ; isso NÃO é little endian de AX`,
        `mov ax, 0x1234\nmov [p], ax     ; 34 12 nos endereços crescentes`
      )
    ),
    "big endian": studio(
      A("01_bswap.asm", `mov eax, 0x12345678\nbswap eax             ; EAX = 0x78563412\n; útil para network byte order em 32 bits`, "BSWAP troca a ordem dos bytes do registrador. Não confunda com uma mudança de ISA: a memória continua little endian nesta máquina."),
      A("02_htons.asm", `; uint16_t 0x1234 -> big endian 12 34\nmov ax, 0x1234\nxchg al, ah           ; AX = 0x3412 no register, bytes 12 34 se gravados? cuidado\n; prefira rol ax,8 ou bswap em 32 bits com shift`, "Protocolos e arquivos documentam endian. Converta na fronteira; não 'mude o processador'."),
      miss(
        "Assumir que a CPU x86-64 armazena big endian",
        "x86-64 é little endian para inteiros na memória. Big endian aparece em formatos e redes. Sem conversão explícita, um dump 'ao contrário' é o comportamento normal.",
        `mov eax, 0x12345678\nmov [pkt], eax        ; NÃO produz 12 56 34 78 na wire sem htonl`,
        `mov eax, 0x12345678\nbswap eax\nmov [pkt], eax        ; agora os bytes seguem network order 32-bit`
      )
    )
  },

  "asm-registers": {
    "RAX–R15": studio(
      A("01_zero_extend.asm", `mov rax, 0xFFFF000012345678\nmov eax, 7              ; RAX = 0x0000000000000007`, "Escrever EAX zera a metade alta de RAX. Essa regra é da ISA x86-64, não um detalhe do assembler."),
      A("02_roles.asm", `; System V: argumentos inteiros\n; RDI, RSI, RDX, RCX, R8, R9  depois stack\nmov rdi, rdi            ; 1º arg já está aqui na entrada\nmov rax, rdi            ; retorno também usa RAX`, "Nomes de registrador não são tipos. RAX 'de retorno' só vale enquanto a ABI da função disser isso."),
      miss(
        "Achar que R8–R15 existem em 32-bit",
        "R8–R15 e a forma de 64 bits dos GPRs clássicos pertencem ao modo 64-bit. Código ia-32 usa EAX…EDI e uma ABI diferente, em geral com argumentos na stack.",
        `bits 32\nmov r8, 1`,
        `bits 64\nmov r8, 1\nmov r8d, 1   ; 32 bits de R8, zera R8[63:32]`
      )
    ),
    RIP: studio(
      A("01_rip.asm", `lea rax, [rel message]  ; RIP-relative: endereço de message independente da base\n; RIP arquitetural aponta para a próxima instrução`, "RIP-relative é o addressing padrão de dados em PIC. call/jmp/jcc/ret alteram RIP; um MOV para RIP não existe como GPR genérico."),
      A("02_call.asm", `call target\n; na entrada de target, [RSP] = endereço da instrução seguinte\n; RIP = target`, "CALL empurra o RIP de retorno. O valor não é um 'número mágico': é o endereço da instrução que deve retomar o fluxo."),
      miss(
        "Tratar RIP como um GPR que você MOV à vontade",
        "RIP não é RAX. Você o altera com controle de fluxo (call, ret, jmp, jcc, sysret, exceção). LEA [rel] lê o RIP atual para formar um endereço.",
        `mov rip, target`,
        `jmp target\n; ou: lea rax, [rel target] / jmp rax`
      )
    ),
    RSP: studio(
      A("01_align.asm", `; System V / Windows x64: RSP % 16 == 8 na entrada da função (depois do return addr)\npush rbp            ; RSP mudou 8\nmov  rbp, rsp\nsub  rsp, 32        ; locals + alinhamento para a próxima CALL`, "RSP é o ponteiro de stack, não um temporário. Cada push/call precisa de um pop/ret correspondente no mesmo caminho."),
      A("02_redzone.asm", `; System V: 128 bytes abaixo de RSP são a red zone em leaf user-mode\nmov [rsp-8], rax    ; legal em leaf System V, ilegal como hábito no Windows`, "Red zone não é universal. Windows x64 não oferece a mesma folga; interrupt/kernel também não."),
      miss(
        "Usar RSP como temporário sem restaurar",
        "A ABI exige RSP alinhado e restaurado antes de RET. Um ADD/SUB esquecido transforma o return address em dado e o dado em controle.",
        `sub rsp, 24\nret                 ; RET lê lixo; o return address não está no topo`,
        `sub rsp, 32\n; ... uso ...\nadd rsp, 32\nret`
      )
    ),
    RBP: studio(
      A("01_frame.asm", `push rbp\nmov  rbp, rsp\nsub  rsp, 16\nmov  dword [rbp-4], 7\nleave\nret`, "RBP âncora o frame: locals em [RBP-k], args em [RBP+offset]. LEAVE = mov rsp,rbp / pop rbp."),
      A("02_omit_fp.asm", `; -O2 frequentemente omite frame pointer\nsub rsp, 24\nmov [rsp+4], edi\nadd rsp, 24\nret`, "Sem RBP, offsets são relativos a RSP e o unwind precisa de metadata. O registrador vira GPR extra se a ABI permitir."),
      miss(
        "Esquecer que RBP é callee-saved",
        "Se a função altera RBP, precisa restaurá-lo. Compilers fazem isso no prólogo/epílogo; assembly escrito à mão que 'empresta' RBP e retorna corrompe o caller.",
        `mov rbp, rdi\nret`,
        `push rbp\nmov rbp, rdi\n; ...\npop rbp\nret`
      )
    ),
    "x86 vs x86-64": studio(
      A("01_width.asm", `; 32-bit: EAX, stack args típicos (cdecl/stdcall)\n; 64-bit: RAX e args em registradores (Windows ou System V)\nmov eax, edi        ; em 64-bit System V, 1º int já veio em EDI/RDI`, "A ISA de 64 bits não é 'a de 32 com registradores maiores'. ABI, RIP-relative e zero-extension de 32 bits mudam o modelo."),
      A("02_ptr.asm", `bits 64\nmov rax, [rdi]      ; load de 8 bytes\nbits 32\nmov eax, [eax]      ; load de 4 bytes, endereço 32-bit`, "Tamanho de ponteiro, tamanho de push e calling convention mudam juntos. Não copie um prólogo entre modos."),
      miss(
        "Colar um prólogo 32-bit em um objeto 64-bit",
        "push ebp / mov ebp, esp em código x86-64 usa a forma 32-bit dos registradores e quebra alinhamento, unwind e a largura dos ponteiros.",
        `push ebp\nmov ebp, esp`,
        `push rbp\nmov rbp, rsp`
      )
    )
  },

  "asm-flags": {
    "mov / lea": studio(
      A("01_mov.asm", `mov eax, 10          ; dst=EAX, imm=10, flags intactas\nmov edx, eax         ; cópia register-register`, "MOV pergunta destino, origem e largura. Não calcula endereço sozinho e não atualiza ZF/CF/OF."),
      A("02_lea.asm", `; rdi=base, rcx=index de int32\nlea rax, [rdi+rcx*4] ; &base[index]\nmov edx, [rdi+rcx*4] ; base[index]`, "LEA usa a AGU e devolve o endereço. Os colchetes em LEA não fazem load."),
      miss(
        "Usar MOV com colchetes quando se quer o endereço",
        "Colchetes em um operando de MOV pedem acesso à memória na largura do destino. O endereço efetivo só sai com LEA (ou com um cálculo explícito).",
        `mov rax, [rdi+rcx*4]  ; load, não &array[i]`,
        `lea rax, [rdi+rcx*4]\nmov edx, [rdi+rcx*4]`
      )
    ),
    "add / sub / imul / idiv": studio(
      A("01_add.asm", `mov eax, 7\nadd eax, 5          ; EAX=12, ZF=0, CF=0, OF=0\ncmp eax, 12\nje  .ok`, "ADD/SUB escrevem o resultado e as flags. CMP é SUB que descarta o resultado e mantém as flags."),
      A("02_idiv.asm", `mov eax, -21\ncdq                 ; EDX:EAX = sign-extend de EAX\nmov ecx, 5\nidiv ecx            ; EAX=quot=-4, EDX=rem=-1`, "IDIV usa o dividendo implícito (DX:AX / EDX:EAX / RDX:RAX). Sem CWD/CDQ/CQO o quociente lixo é o sintoma clássico."),
      miss(
        "Dividir sem estender o dividendo",
        "IDIV de 32 bits lê EDX:EAX. Se EDX contém lixo, o quociente explode ou gera #DE. Unsigned usa DIV e zero-extend (XOR EDX,EDX).",
        `mov eax, 100\nmov ecx, 5\nidiv ecx            ; EDX não foi definido`,
        `mov eax, 100\nxor edx, edx\nmov ecx, 5\ndiv ecx`
      )
    ),
    "and / or / xor": studio(
      A("01_xor_zero.asm", `xor eax, eax        ; EAX=0, ZF=1, CF=0, OF=0\n; forma idiomática de zerar sem immediate`, "XOR dest,dest zera e define flags. MOV eax,0 também zera mas não toca flags da mesma forma — MOV não atualiza flags."),
      A("02_test.asm", `test edi, edi\njz  .null           ; ZF=1 se EDI==0\n; TEST é AND sem gravar o resultado`, "TEST/AND atualizam SF/ZF/PF e limpam CF/OF. Use TEST reg,reg para null-check barato."),
      miss(
        "Achar que XOR sempre 'inverte um bit isolado'",
        "XOR com máscara inverte os bits em que a máscara é 1. XOR reg,reg é um caso especial de zerar, não um toggle de um campo.",
        `xor eax, 1          ; inverte só o bit 0 de EAX`,
        `xor eax, eax        ; zera EAX\n; ou: xor eax, 1 para flip do bit 0 se essa for a intenção`
      )
    ),
    "jmp / jcc": studio(
      A("01_signed.asm", `; int max(a,b) System V: edi, esi\nmov eax, esi\ncmp edi, esi\njle .done           ; signed: ZF ou SF!=OF\nmov eax, edi\n.done:\nret`, "jle/jl/jg leem a fórmula signed. Os bits de EDI/ESI são os mesmos; a condição é que muda o significado."),
      A("02_loop.asm", `mov ecx, 3\n.again:\n  dec ecx\n  jnz .again        ; DEC atualiza ZF; não atualiza CF`, "Loops viram cmp/test + jcc ou dec + jnz. INC/DEC não tocam CF — não use-os imediatamente antes de um ja/jb."),
      miss(
        "Usar jle em dados unsigned",
        "0xFFFFFFFF como unsigned é o maior u32; como signed é -1. jle trata -1 < 1; jbe trata 0xFFFFFFFF > 1. A escolha da condição é o tipo lógico.",
        `cmp eax, ecx\njle .less           ; errado se EAX/ECX são unsigned`,
        `cmp eax, ecx\njbe .below          ; unsigned`
      )
    ),
    "ZF CF OF SF PF": studio(
      A("01_cmp_flags.asm", `mov eax, 1\ncmp eax, 1          ; ZF=1, CF=0, SF=0\ncmp eax, 2          ; ZF=0, CF=1 (borrow), SF=1`, "CMP é a forma honesta de produzir flags para um branch. MOV no meio apaga essa informação porque MOV não escreve flags — mas ADD seguinte sim."),
      A("02_inc_cf.asm", `stc                 ; CF=1\ninc eax             ; CF permanece 1: INC não atualiza CF\nadd eax, 1          ; ADD atualiza CF`, "A documentação de cada mnemônico lista quais flags são escritas, preservadas ou undefined. Não generalize a partir de ADD."),
      miss(
        "Ler CF depois de INC",
        "INC e DEC atualizam ZF/SF/OF, mas não CF. Código que detecta wrap unsigned precisa de ADD/SUB (ou de um CMP explícito).",
        `mov al, 0xFF\ninc al\njc  .wrap           ; CF não foi definido por INC`,
        `mov al, 0xFF\nadd al, 1\njc  .wrap`
      )
    )
  },

  "asm-memory": {
    "addressing modes": studio(
      A("01_sib.asm", `; [base + index*scale + disp]\nmov eax, [rdi + rsi*4 + 8]   ; ((int*)rdi)[rsi + 2] se scale 4`, "Scale só pode ser 1, 2, 4 ou 8. A instrução, não o endereço, decide quantos bytes são lidos."),
      A("02_rip_rel.asm", `lea rcx, [rel table]\nmov eax, [rcx + rdx*4]`, "RIP-relative ancora dados PIC. Depois de obter a base, o index*scale percorre a tabela."),
      miss(
        "Confundir a ordem Intel com AT&T no SIB",
        "Intel escreve [base+index*scale+disp]. AT&T escreve disp(base,index,scale) e inverte origem/destino. Copiar um dump misturado produz o endereço errado.",
        `mov rax, [4*rcx + rbx]  ; válido em NASM, mas fácil de inverter mentalmente com GAS`,
        `mov rax, [rbx + rcx*4]\n; AT&T equivalente: movq (%rbx,%rcx,4), %rax`
      )
    ),
    stack: studio(
      A("01_grow.asm", `; x86 stack cresce para endereços menores\npush rax            ; RSP -= 8; [RSP]=RAX\npop  rbx            ; RBX=[RSP]; RSP += 8`, "Push e pop são load/store combinados com a atualização de RSP. O conteúdo só é válido enquanto o frame estiver vivo."),
      A("02_local.asm", `sub rsp, 16\nmov dword [rsp], 7\nmov eax, [rsp]\nadd rsp, 16\nret`, "Locals são só bytes em [RSP+k]. Depois do ADD RSP, esses endereços não são mais seus."),
      miss(
        "Devolver o endereço de um local",
        "O número do endereço pode continuar igual depois do RET, mas o objeto acabou. O caller que grava ou lê por ele usa storage que a próxima CALL reutilizará.",
        `sub rsp, 8\nlea rax, [rsp]\nadd rsp, 8\nret                 ; RAX aponta para stack morta`,
        `; devolva o valor:\nmov eax, 7\nret\n; ou receba um buffer do caller`
      )
    ),
    heap: studio(
      A("01_ptr_only.asm", `; rax = malloc(n) feito pelo runtime C\n; assembly só vê um ponteiro\ntest rax, rax\njz  .oom\nmov dword [rax], 1`, "Heap não é uma instrução. É um contrato de allocator: tamanho, alinhamento, ownership e free. A CPU só faz load/store no endereço."),
      A("02_free.asm", `mov rdi, rax        ; System V: 1º arg\ncall free\n; rax dangling — não leia [rax] depois`, "FREE (ou HeapFree) encerra o objeto. O registrador ainda pode guardar o número; o lifetime não."),
      miss(
        "Tratar o ponteiro de heap como tamanho",
        "O endereço não carrega length. Sem o size que você passou a malloc (ou um header próprio), não existe 'o array' para a CPU — só bytes soltos.",
        `call malloc\nmov ecx, [rax-8]    ; NÃO presuma header do allocator como API`,
        `; guarde n ao alocar\nmov r12, n\ncall malloc\n; percorra 0..r12-1 com bounds explícitos`
      )
    ),
    "push / pop": studio(
      A("01_pair.asm", `push rbx            ; callee-saved\npush r12\n; ... uso ...\npop r12\npop rbx\nret`, "Pares desequilibrados quebram RET. A ordem de POP é inversa à de PUSH."),
      A("02_imm.asm", `push 1              ; em 64-bit, push sign-extends e move RSP em 8 bytes\npop  rax`, "Push de 64-bit alinha naturalmente a 8. Mixar push word em x64 é uma armadilha de encoding e de ABI."),
      miss(
        "POP na ordem errada",
        "A stack é LIFO. Restaurar RBX e R12 invertidos troca os valores callee-saved e o caller vê registradores corrompidos, não um erro de assembler.",
        `push rbx\npush r12\npop rbx\npop r12`,
        `push rbx\npush r12\npop r12\npop rbx`
      )
    ),
    alignment: studio(
      A("01_call_align.asm", `; na CALL, RIP empilhado deixa RSP % 16 == 8\nsub rsp, 8          ; agora RSP % 16 == 0, pronto para outra CALL\ncall foo\nadd rsp, 8`, "Windows x64 e System V exigem RSP alinhado a 16 antes de CALL internas. SIMD pode exigir 16/32 para buffers."),
      A("02_movdqa.asm", `movaps xmm0, [rdi]  ; falta de alinhamento 16 pode #GP em algumas formas\nmovups xmm0, [rdi]  ; forma unaligned`, "Alinhamento é propriedade do acesso e da instrução, não do ponteiro C sozinho. Confirme o ISA reference da forma que você emitiu."),
      miss(
        "Ignorar o return address no cálculo de alinhamento",
        "Você entra na função com 8 bytes já empilhados. SUB RSP de 8 (não 16) é o ajuste típico de uma leaf que precisa chamar alguém mantendo 16.",
        `; RSP % 16 == 8 na entrada\ncall foo            ; desalinhado`,
        `sub rsp, 8\ncall foo\nadd rsp, 8`
      )
    )
  },

  "asm-syntax": {
    "Intel syntax": studio(
      A("01_intel.asm", `mov rax, [rbx+8]\nadd rax, 5\nret`, "Destino à esquerda, colchetes = memória, tamanho por qword/dword ou inferido pelo registrador."),
      A("02_size.asm", `mov dword [rsi], 1  ; immediate 1 não tem largura sozinha\nmov byte  [rsi], 1`, "Quando os dois operandos não revelam o tamanho, o qualifier é obrigatório. Sem ele o assembler recusa ou escolhe errado."),
      miss(
        "Omitir o size em store de immediate",
        "mov [rsi], 1 é ambíguo: 8, 16, 32 ou 64 bits? NASM exige BYTE/WORD/DWORD/QWORD. O erro aqui é de encoding, não de CPU.",
        `mov [rsi], 1`,
        `mov dword [rsi], 1`
      )
    ),
    "AT&T syntax": studio(
      A("01_att.s", `movq 8(%rbx), %rax\naddq $5, %rax\nret`, "Origem à esquerda, % nos registradores, $ em immediates, sufixo q/l/w/b na mnemônica."),
      A("02_mem.s", `movl (%rdi,%rsi,4), %eax\n; Intel: mov eax, [rdi+rsi*4]`, "O mesmo SIB; só a página muda. Compare objdump -Mintel com o default AT&T no mesmo .o."),
      miss(
        "Copiar operandos Intel para uma linha GAS",
        "GAS com syntax AT&T interpreta movq %rax, %rbx como RBX := RAX. Sem os %, labels e immediates viram endereços. Misturei e o encoding muda.",
        `movq rax, rbx        ; não é AT&T válido`,
        `movq %rax, %rbx      ; RBX = RAX\n# Intel: mov rbx, rax`
      )
    ),
    NASM: studio(
      A("01_nasm.asm", `bits 64\ndefault rel\nglobal add1\nadd1:\n    mov eax, edi\n    inc eax\n    ret`, "NASM não infere ABI. global exporta o símbolo; default rel pede RIP-relative. O formato (elf64/win64) vem na linha de comando."),
      A("02_sections.asm", `section .text\nglobal _start\nsection .data\nmsg: db "ok", 10`, "Directives pertencem ao assembler e ao formato de objeto. db não é uma instrução executada em runtime até o RIP chegar nesses bytes — e não deveria."),
      miss(
        "Tratar db como opcode",
        "db/.byte emite bytes na seção. Se caírem em .text sem um salto em volta, a CPU tenta decodificá-los como instruções. Dados não são NOP.",
        `add eax, 1\ndb \"hello\"\nret`,
        `jmp .after\nmsg: db \"hello\"\n.after:\nadd eax, 1\nret`
      )
    ),
    MASM: studio(
      A("01_masm.asm", `; x64 MASM: PROC precisa de frame unwind correto\nMyAdd PROC FRAME\n    mov eax, ecx      ; Windows x64 1º arg\n    add eax, edx\n    ret\nMyAdd ENDP`, "MASM integra ao toolchain Microsoft e ao COFF. Em x64, prólogo sem metadata quebra unwind e exceções."),
      A("02_shadow.asm", `; caller já reservou 32 bytes de shadow space\nMyAdd PROC\n    mov [rsp+8], rcx  ; home space opcional\n    mov eax, ecx\n    ret\nMyAdd ENDP`, "Shadow space é do caller. O callee pode usá-la; não precisa empilhar os quatro primeiros args de novo."),
      miss(
        "Escrever PROC x64 como se fosse 32-bit stdcall",
        "Em x86, stdcall limpa a stack no RET n. Em x64 Windows, o caller gerencia shadow space e stack args. RET N quebra o alinhamento.",
        `MyAdd PROC\n    mov eax, [esp+4]\n    ret 8`,
        `MyAdd PROC\n    mov eax, ecx\n    add eax, edx\n    ret\nMyAdd ENDP`
      )
    ),
    GAS: studio(
      A("01_gas.s", `.intel_syntax noprefix\n.global add1\nadd1:\n    mov eax, edi\n    inc eax\n    ret`, ".intel_syntax muda a notação dos operandos; as directives (.global, .section) continuam sendo GAS."),
      snippet("c", "02_inline.c", `int add1(int x) {\n    __asm__("incl %0" : "+r"(x));\n    return x;\n}`, "Inline asm tem constraints e clobbers. Copiar um arquivo .s para dentro de __asm__ sem isso deixa o compiler alocar registradores em cima do seu código."),
      miss(
        "Usar inline asm como se fosse um .asm",
        "O compiler precisa saber o que você lê, escreve e destrói. Sem clobber de flags/memory/cc, ele pode mover loads através do bloco e gerar miscompilation.",
        `__asm__(\"incl %eax\");  // EAX pode não ser x`,
        `__asm__(\"incl %0\" : \"+r\"(x));`
      )
    )
  }
};
