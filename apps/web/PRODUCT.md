# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

O repositório indica como público pessoas que estudam ou praticam engenharia de computadores e software de sistemas: C, C++, Assembly, memória, redes, Windows/Linux, gráficos, engenharia reversa e pesquisa de segurança.

Decisão aberta: ainda não foi confirmado se o público primário deve ser priorizado como estudante autodidata, profissional de software ou instrutor. Até essa definição, os fluxos devem continuar atendendo estudo individual orientado por prática.

## Product Purpose

O 0xLAB é um ambiente técnico de aprendizagem que conecta currículo, código executável e visualizações do estado interno da máquina. Seu objetivo é permitir que uma pessoa observe, explique e teste a mesma operação através das camadas de linguagem, compilador, ABI/ISA, memória, sistema operacional, driver e hardware.

Sucesso significa transformar conceitos de baixo nível em evidência verificável: código, trace, estado, diagnóstico, exercício e projeto — sem apresentar simulações como execução real nem páginas incompletas como conteúdo concluído.

## Positioning

O mecanismo distintivo do produto é a continuidade entre teoria e estado observável. A mesma ideia reaparece no currículo, no editor, em artefatos reais de compilação, em simulações determinísticas identificadas e em laboratórios especializados, permitindo acompanhar relações que materiais isolados normalmente tratam como caixas-pretas.

## Operating Context

- Uso pessoal e local, pelo navegador, com navegação inspirada em ferramentas de desenvolvimento.
- Desenvolvimento com Node.js 22+, Next.js e um daemon Docker disponível.
- Execução de código C/C++ delegada a um runner e a containers Linux descartáveis.
- Progresso e fila de revisão persistidos localmente.
- Fluxo principal: aprender um conceito, declarar uma previsão, executar ou simular, inspecionar evidências, revisar e aplicar em projeto.

## Capabilities and Constraints

- Currículo conectado de C, C++, Assembly, sistemas, Windows, Linux, memória, redes, gráficos, engenharia reversa e segurança.
- Playground Monaco multi-arquivo com GCC/Clang, diagnósticos, sanitizers e terminal.
- Laboratórios de baixo nível, Assembly, compiladores/ABI, Windows internals, memória, redes, gráficos e segurança.
- Execução real e assíncrona ocorre somente no runner isolado; não existe fallback apresentado como execução real.
- Visualizações e snapshots educacionais devem continuar identificados como modelos determinísticos.
- O alvo inicial de execução é Linux x86-64. Conteúdo Win32/Winsock pode ser comparativo; execução Windows depende de workers Windows.
- SQLite e a fila em memória atendem o uso pessoal atual; operação multiusuário exige persistência e isolamento adicionais.
- O runner acessa o socket Docker e não deve ser publicado diretamente.
- A plataforma diferencia conteúdo navegável, simulação educacional e artefato real.

## Brand Commitments

- Nome: **0xLAB**.
- Idioma principal da interface: português do Brasil.
- Voz: técnica, direta e precisa; termos em inglês permanecem quando são nomes canônicos de APIs, instruções, formatos ou ferramentas.
- A marca e a navegação devem preservar a sensação de uma bancada de engenharia, sem inventar telemetria, progresso ou atividade em tempo real.

## Evidence on Hand

- Definição funcional e limites do produto: `README.md`.
- Arquitetura: `docs/architecture.md`.
- Modelo de ameaças: `docs/threat-model.md`.
- Escopo incremental: `docs/roadmap.md`.
- Implementação visual: `src/app`, `src/components` e `src/styles`.
- Contratos e cobertura automatizada: testes Vitest e Playwright em `src/**/*.test.ts` e `tests/e2e`.
- Capturas da interface após auditoria: `../../artifacts/impeccable-after`.

Não há no repositório depoimentos, clientes, benchmarks comerciais, preços ou compromissos de implantação pública; trabalhos futuros não devem fabricá-los.

## Product Principles

1. **Estado observável antes de abstração:** conceitos devem apontar para bytes, registradores, chamadas, traces ou artefatos concretos.
2. **Proveniência explícita:** execução real, simulação e referência estática nunca compartilham uma aparência enganosa.
3. **Aprender fazendo e explicando:** previsão, prática, evidência e revisão fazem parte do caminho principal.
4. **Camadas conectadas:** linguagem, compilador, sistema e hardware formam uma sequência, não catálogos independentes.
5. **Densidade com legibilidade:** a interface pode ser técnica e compacta sem sacrificar leitura, foco, responsividade ou controles utilizáveis.

## Accessibility & Inclusion

A implementação oferece navegação por teclado, foco visível, nomes acessíveis, preferência de movimento reduzido e escala persistente de texto. O padrão formal de conformidade ainda é uma decisão aberta; futuras alterações devem ao menos preservar contraste, zoom, semântica e uso completo por teclado nos fluxos centrais.
