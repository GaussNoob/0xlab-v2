import { cppSnippet as CC, guide, studio, type GuideMap } from "./types";

function mistake(title: string, cause: string, wrong: ReturnType<typeof CC>, corrected: ReturnType<typeof CC>) {
  return { title, cause, wrong, corrected };
}

export const cppGuides: GuideMap = {
  "cpp-basics": guide({
    thesis: "C++ não é C com um compilador mais rígido: referências, sobrecarga, tipos de enumeração com escopo, auto e constexpr mudam o contrato de leitura e o que pode ser avaliado em compile time. Ainda assim, o modelo de memória e UB de C continuam no chão.",
    context: [
      "Você pode ligar com libc e chamar APIs C, mas new/delete, referências, nomes mangled e exceptions (se habilitadas) já são outro runtime. Compile com o mesmo padrão visível: C++20 ou C++23 neste curso, warnings altos.",
      "auto não é 'sem tipo': é um tipo deduzido. enum class não vaza identificadores. constexpr pede funções cujo resultado possa ser constante quando os argumentos forem. Referência é um nome extra para um objeto vivo — não é um ponteiro com sintaxe doce só na superfície."
    ],
    flow: ["fonte C++", "tipos e sobrecarga", "instanciação/constexpr", "codegen", "objeto / ABI"],
    topicNotes: {
      "C++ vs C": "Mangling, overload, referências, RAII e templates não existem em C. linkage extern \"C\" restaura nomes C para APIs e callbacks. Não compile C++ com um driver C; não ignore new vs malloc quando o tipo tem constructor.",
      auto: "auto deduz a partir do inicializador, descartando referência e const no caso simples — auto x = t; copia. auto& e const auto& expressam borrow. decltype(auto) preserva categoria; use com parcimônia e testes.",
      "referências": "T& é alias não nulo de um objeto. Não há aritmética de referências. T&& é referência a rvalue, base de move. Uma referência não estende lifetime de um local da função que a devolve — dangling ref é o irmão do dangling pointer.",
      "enum class": "enum class Color : uint8_t { Red } exige Color::Red e não converte para int sem cast. Evita colisões de nomes e comparações acidentais com inteiros crus de protocolos.",
      constexpr: "Uma função constexpr pode rodar em compile time se os argumentos forem constantes. Não é mágica de performance: é um contrato de avaliação. I/O, new não-transient e UB continuam proibidos nesse contexto."
    },
    code: {
      language: "cpp",
      filename: "hello.cpp",
      source: `#include <iostream>
#include <string_view>

int main() {
    constexpr int n = 2 + 2;
    const std::string_view name = "0xlab";
    std::cout << name << ' ' << n << '\\n';
}`,
      explanation: "iostream, string_view sem cópia, constexpr visível. Compile: c++ -std=c++20 -Wall -Wextra hello.cpp"
    },
    mechanics: [
      { title: "Parse C++", detail: "Tokens incluem sobrecarga, templates e nomes aninhados; o pré-processador ainda existe e é igualmente perigoso." },
      { title: "Deduzir", detail: "auto, templates e constexpr escolhem tipos e valores antes do codegen." },
      { title: "Emitir", detail: "O compilador gera funções com nomes mangled e constructors implícitos quando o tipo pede." },
      { title: "Ligar", detail: "libstdc++/libc++ entram; símbolos C++ e C convivem se a linkage estiver certa." }
    ],
    invariants: [
      "Toda referência aponta para um objeto cujo lifetime cobre o uso.",
      "auto escrito na API pública ainda precisa de um tipo mental documentado.",
      "enum class não mistura com int de protocolo sem conversão explícita."
    ],
    pitfalls: [
      { title: "auto x = *ptr raro que copia um objeto pesado", detail: "Se você queria um alias, era auto&. Meça e leia o tipo deduzido no IDE/compiler explorer." },
      { title: "Compilar .cpp como C", detail: "O driver errado não entende overload nem iostream e produz erros inúteis." }
    ],
    practice: {
      prompt: "Reescreva um programa C de temperatura em C++20 com enum class de unidade e constexpr de conversão.",
      tasks: ["Use enum class Unit.", "Converta com constexpr quando o valor for constante.", "Leia a linha com std::string e recuse input inválido."],
      evidence: "Testes de 0°C e 100°C e um static_assert na conversão constante."
    },
    examplesByTopic: {
      "C++ vs C": studio(
        CC("01_hello.cpp", `#include <cstdio>\nint main() {\n    std::puts("hello from C++");\n    return 0;\n}`, "Você ainda pode usar libc. O arquivo é C++, o nome main é o mesmo, o mangling de puts é C."),
        CC("02_overload.cpp", `#include <cstdio>\nvoid show(int n) { std::printf("i=%d\\n", n); }\nvoid show(double x) { std::printf("d=%g\\n", x); }\nint main() { show(1); show(1.5); }`, "Duas funções, mesmo identificador. O compilador escolhe pela overload resolution. Em C isso nem compila."),
        mistake(
          "new em tipo C e free no ponteiro",
          "new T[] pede delete[]. malloc pede free. Misturar allocators e lifetimes de constructor/destructor é UB e corrompe o heap.",
          CC("mix.cpp", `int *p = new int[4];\nstd::free(p);\n`, "new[] não é malloc. free não chama destructors."),
          CC("match.cpp", `int *p = new int[4];\ndelete[] p;\n`, "O par new[]/delete[] (ou melhor: vector) mantém o allocator coerente.")
        )
      ),
      auto: studio(
        CC("01_auto.cpp", `#include <vector>\nint sum(const std::vector<int>& xs) {\n    auto total = 0;\n    for (auto n : xs) total += n;\n    return total;\n}`, "auto total é int. auto n no range-for copia cada int — barato aqui. Em structs grandes, const auto&."),
        CC("02_ref.cpp", `std::vector<int> xs{1,2,3};\nauto a = xs;      // cópia\nauto& b = xs;     // alias\nconst auto& c = xs; // alias só leitura\n`, "Três tipos diferentes. Escreva a intenção; não deixe o default de auto esconder uma cópia de 10 MB."),
        mistake(
          "auto em proxy de vector<bool>",
          "auto x = v[0] de vector<bool> não é bool estável: é um proxy. Código que pega o endereço quebra. Use vector<uint8_t> ou explicit bool.",
          CC("proxy.cpp", `std::vector<bool> v{true};\nauto x = v[0];\nbool *p = &x;\n`, "Não há bool objeto com endereço estável."),
          CC("real.cpp", `std::vector<char> v{1};\nauto x = v[0];\n`, "char (ou uint8_t) é um objeto normal. Evite vector<bool>.")
        )
      ),
      "referências": studio(
        CC("01_ref.cpp", `void inc(int& n) { ++n; }\nint main() {\n    int x = 1;\n    inc(x);\n    return x == 2 ? 0 : 1;\n}`, "inc recebe um alias de x, não uma cópia e não um ponteiro com * na chamada. x muda."),
        CC("02_bind.cpp", `int g = 1;\nint& r = g;\nr = 2; // g == 2\n`, "r não é um objeto separado. sizeof(r) é sizeof(int). Não existe r = nullptr."),
        mistake(
          "Devolver referência a local",
          "O objeto morre no return. O caller tem um alias para storage morto — o mesmo bug do ponteiro para local, com sintaxe mais educada.",
          CC("dangle.cpp", `int& bad() {\n    int x = 1;\n    return x;\n}\n`, "x termina; a referência dangle."),
          CC("value.cpp", `int ok() {\n    int x = 1;\n    return x;\n}\n`, "Retorne por valor. NRVO/move cuidam do custo quando o tipo for grande e móvel.")
        )
      ),
      "enum class": studio(
        CC("01_enum.cpp", `#include <cstdint>\nenum class Color : std::uint8_t { Red, Green, Blue };\nColor c = Color::Green;\n`, "Color::Green não é um int solto. Sem cast, c == 1 não compila."),
        CC("02_switch.cpp", `int code(Color c) {\n    switch (c) {\n    case Color::Red: return 1;\n    case Color::Green: return 2;\n    case Color::Blue: return 3;\n    }\n    return 0;\n}`, "Switch em enum class. Compiladores avisam case faltando. O return 0 é defesa contra valor castado."),
        mistake(
          "enum clássico que colide com #define",
          "TRUE, ERROR e STATUS já existem em headers C. enum class coloca o nome no tipo e evita o choque.",
          CC("leak.cpp", `enum Status { ERROR, OK };\n`, "ERROR pode já ser uma macro do Windows.h."),
          CC("scoped.cpp", `enum class Status { Error, Ok };\n`, "Status::Error não compete com macros de identificador nu.")
        )
      ),
      constexpr: studio(
        CC("01_ce.cpp", `constexpr int sq(int x) { return x * x; }\nstatic_assert(sq(3) == 9);\nint main() { return sq(4) == 16 ? 0 : 1; }`, "sq(3) é constante de compilação no assert. sq(4) pode ser runtime se o compilador quiser — o resultado é o mesmo."),
        CC("02_array.cpp", `constexpr int n = 4;\nint xs[n];\n`, "n constexpr pode ser tamanho de array. Um int lido de stdin não pode."),
        mistake(
          "Marcar constexpr uma função que lê arquivo",
          "I/O não é constexpr. O compilador recusa ou a função só serve em runtime. Não finja avaliação estática.",
          CC("io.cpp", `constexpr int size() {\n    // fopen? não.\n    return 0;\n}\n`, "Sem efeito observável permitido além de computar um valor."),
          CC("pure.cpp", `constexpr int size(int w, int h) { return w * h; }\n`, "Só aritmética e controle sobre constantes. Testável com static_assert.")
        )
      )
    }
  }),

  "cpp-objects": guide({
    thesis: "C++ organiza recursos em lifetimes de objetos: construção estabelece invariantes, destruição libera ownership e RAII torna o controle de fluxo responsável pela limpeza. Encapsulamento protege o invariante; não é uma cerimônia de get/set.",
    context: [
      "Uma classe é layout, operações e invariantes. Objetos podem ser automáticos, membros, estáticos ou new. Encapsulamento esconde representação para que você possa mudar o layout sem quebrar o caller que só usa a API.",
      "Move transfere um estado válido. Smart pointers modelam único, compartilhado e observador. unique_ptr é o default; shared_ptr é um grafo que você deve desenhar antes de usar."
    ],
    flow: ["storage", "constructor", "invariante válido", "uso", "move / scope exit", "destructor", "release"],
    topicNotes: {
      classes: "class e struct diferem no acesso default. Construtores inicializam na member initializer list na ordem dos membros. Rule of Zero: se membros já gerenciam recursos, não escreva destructor/copy/move à mão.",
      encapsulamento: "private protege o invariante, não a segurança contra o debugger. API pequena: construtores que recusam estado inválido, observers const, mutators que preservam o invariante. Getters que devolvem referência mutável a campo privado anulam o encapsulamento.",
      RAII: "Aquisição no constructor, liberação no destructor. return, exceptions e gotos de C++ ainda rodam destructors de automáticos já construídos. Nunca lance de um destructor durante unwind.",
      move: "Move constructor/assignment rouba recursos e deixa a origem destruível. std::move não move: habilita overload de T&&. Depois do move, o objeto origem só pode ser atribuído ou destruído, salvo contrato mais forte (como válido vazio).",
      "smart pointers": "unique_ptr: um owner, movable, não copiável. shared_ptr: control block, custo atômico, ciclos com weak_ptr. raw pointer/T& observam sem ownership. Não misture new nu com smart pointer 'às vezes'."
    },
    code: {
      language: "cpp",
      filename: "unique_handle.cpp",
      source: `class unique_handle {
    HANDLE value_ = INVALID_HANDLE_VALUE;
public:
    explicit unique_handle(HANDLE h) : value_(h) {}
    ~unique_handle() { if (valid()) CloseHandle(value_); }
    unique_handle(const unique_handle&) = delete;
    unique_handle(unique_handle&& other) noexcept
      : value_(std::exchange(other.value_, INVALID_HANDLE_VALUE)) {}
    bool valid() const { return value_ != INVALID_HANDLE_VALUE; }
};`,
      explanation: "Um owner, sem cópia, move explícito. O destructor traduz fim de lifetime C++ em CloseHandle."
    },
    mechanics: [
      { title: "Storage", detail: "Memória existe antes do constructor; o objeto passa a existir pelas regras de lifetime." },
      { title: "Invariante", detail: "Ao terminar a construção, operações públicas pressupõem o estado documentado." },
      { title: "Transferência", detail: "Move altera dois objetos e ambos permanecem destruíveis." },
      { title: "Destruição", detail: "Destructors em ordem inversa dos constructors; membros depois da classe? Não: corpo da classe primeiro, depois membros na ordem inversa de declaração." }
    ],
    invariants: [
      "Todo recurso tem uma política de ownership identificável.",
      "Destructors não lançam durante unwinding.",
      "Objetos movidos continuam destruíveis."
    ],
    pitfalls: [
      { title: "shared_ptr por padrão", detail: "Esconde o grafo e cria ciclos. Comece com unique_ptr e valores." },
      { title: "Destructor virtual ausente", detail: "delete pela base sem destructor virtual é UB quando o tipo é polimórfico." }
    ],
    practice: {
      prompt: "Crie wrappers RAII para FILE* e um tipo Point encapsulado.",
      tasks: ["FILE* com deleter no unique_ptr ou classe própria.", "Point com construtor que recusa NaN se documentado.", "Teste return antecipado e move."],
      evidence: "Cada FILE fechado uma vez; Point nunca expõe campos públicos mutáveis sem invariante."
    },
    examplesByTopic: {
      classes: studio(
        CC("01_point.cpp", `class Point {\n    int x_ = 0;\n    int y_ = 0;\npublic:\n    Point() = default;\n    Point(int x, int y) : x_(x), y_(y) {}\n    int x() const { return x_; }\n    int y() const { return y_; }\n};\n`, "Invariante trivial: dois ints. Acesso const. Inicialização na lista, na ordem x_ então y_."),
        CC("02_ctor.cpp", `class Buffer {\n    std::size_t n_;\n    std::unique_ptr<std::byte[]> data_;\npublic:\n    explicit Buffer(std::size_t n)\n        : n_(n), data_(n ? std::make_unique<std::byte[]>(n) : nullptr) {}\n};\n`, "explicit evita Buffer b = 10; acidental. unique_ptr membro dá Rule of Zero no restante."),
        mistake(
          "Inicializar membros no corpo em vez da lista, fora de ordem",
          "Membros constroem na ordem de declaração, não na ordem da lista. Trabalho no corpo acontece depois. Dependências cruzadas viram bugs sutis.",
          CC("body.cpp", `A() { x_ = f(y_); y_ = 1; }\n`, "y_ já foi default-construído; f(y_) viu o valor velho."),
          CC("list.cpp", `A(int y) : y_(y), x_(f(y_)) {}\n`, "Ainda assim declare y_ antes de x_ na classe se x depende de y. A lista deve refletir a ordem real.")
        )
      ),
      encapsulamento: studio(
        CC("01_priv.cpp", `class Account {\n    int balance_ = 0;\npublic:\n    bool withdraw(int amount) {\n        if (amount <= 0 || amount > balance_) return false;\n        balance_ -= amount;\n        return true;\n    }\n    int balance() const { return balance_; }\n};\n`, "Não há set_balance público. withdraw recusa estado inválido. O invariante balance_ >= 0 fica no tipo."),
        CC("02_leak.cpp", `int& bad_balance(Account& a);\n`, "Se a API devolver int& para o campo, o caller zera o saldo sem passar por withdraw. Encapsulamento zerado."),
        mistake(
          "Tornar tudo public e 'usar a classe como struct C'",
          "Pode ser válido para DTOs sem invariante. Se há regra (não-negativo, não-nulo, sorted), campos públicos deixam a regra como comentário — ou seja, mentira.",
          CC("open.cpp", `struct Account { int balance; };\n`, "Qualquer um escreve -100."),
          CC("closed.cpp", `a.withdraw(30);\n`, "A mutação tem nome e checagem. Teste o false de saldo insuficiente.")
        )
      ),
      RAII: studio(
        CC("01_lock.cpp", `void f(std::mutex& m) {\n    std::lock_guard<std::mutex> lock(m);\n    // seção crítica\n}\n`, "lock_guard trava no ctor e destrava no dtor, inclusive se uma exception estourar no bloco."),
        CC("02_file.cpp", `struct File {\n    std::unique_ptr<std::FILE, int(*)(std::FILE*)> f;\n    explicit File(const char *path)\n        : f(std::fopen(path, "rb"), &std::fclose) {}\n};\n`, "fopen no constructor. fclose no destructor via deleter. Falha de fopen deixa unique_ptr vazio — cheque."),
        mistake(
          "new no começo e delete no fim sem RAII, com return no meio",
          "Cada return antecipado esquece o delete. Exception idem. O bug não é 'esquecer uma vez': é o modelo de limpeza espalhado no fluxo.",
          CC("manual.cpp", `auto *p = new Widget;\nif (!p->ok()) return; // leak\ndelete p;\n`, "O return pula o delete."),
          CC("unique.cpp", `auto p = std::make_unique<Widget>();\nif (!p->ok()) return;\n`, "O destructor de p corre no return.")
        )
      ),
      move: studio(
        CC("01_move.cpp", `std::string a = "hello";\nstd::string b = std::move(a);\n`, "b possui o buffer. a está válido mas não especificado — em libstdc++ costuma estar vazio. Não leia a como \"hello\"."),
        CC("02_take.cpp", `void sink(std::unique_ptr<int> p);\nauto p = std::make_unique<int>(3);\nsink(std::move(p)); // p == nullptr depois\n`, "unique_ptr por valor na API = transferência. O caller usa move e perde o owner."),
        mistake(
          "Usar o objeto após move como se fosse o original",
          "O standard só exige estado válido. Código que lê a.size() depois de move(string) pode ver 0 ou outra coisa da implementação. Trate como morto-exceto-assign.",
          CC("use_after.cpp", `auto b = std::move(a);\nuse(a);\n`, "use(a) assume conteúdo antigo."),
          CC("clear.cpp", `auto b = std::move(a);\na = {};\nuse(b);\n`, "Trabalhe com b. Reinicialize a se for reutilizar a variável.")
        )
      ),
      "smart pointers": studio(
        CC("01_unique.cpp", `auto p = std::make_unique<int>(10);\n*p += 1;\n`, "make_unique evita new nu e leak se um segundo argumento lançar. *p e p.get() observam; release() transfere para raw — raro."),
        CC("02_shared.cpp", `auto a = std::make_shared<Node>();\nauto b = a; // dois owners\n`, "O control block vive até o último shared_ptr. Se Node aponta shared para si, o ciclo nunca morre — use weak_ptr no back-edge."),
        mistake(
          "shared_ptr a partir de this sem enable_shared_from_this",
          "shared_ptr<T>(this) cria um control block novo. Dois contadores, um objeto, double free no fim.",
          CC("this_shared.cpp", `std::shared_ptr<T> T::self() { return std::shared_ptr<T>(this); }\n`, "Segundo owner independente."),
          CC("enable.cpp", `struct T : std::enable_shared_from_this<T> {\n    std::shared_ptr<T> self() { return shared_from_this(); }\n};\n`, "Só chame shared_from_this se o objeto já nasceu em make_shared.")
        )
      )
    }
  }),

  "cpp-oop": guide({
    thesis: "Herança modela 'é-um' de interface, não reuso de campos. Polimorfismo em C++ é, no caso clássico, uma vtable: a chamada olha um ponteiro no objeto e salta para a função do tipo dinâmico. Exceptions são outro canal de controle, com custo e regras de unwind.",
    context: [
      "Prefira composição. Quando herdar, herde para substituir comportamento via funções virtuais, não para ganhar 3 campos de graça. Bases com destructor não virtual não devem ser deleteadas pelo tipo base.",
      "throw desfaz automáticos já construídos (RAII). noexcept documenta o que não lança e habilita otimizações. Use exceptions para erros raros e tipos de erro ricos, ou um padrão expected — mas não misture os dois sem política."
    ],
    flow: ["objeto com vptr", "chamada virtual", "vtable", "override", "corpo do tipo dinâmico"],
    topicNotes: {
      herança: "public herda contrato. protected é API para derivados. private herda implementação. Herança múltipla e virtual base existem; neste curso, uma base de interface + composição cobre 95% dos designs sãos.",
      polimorfismo: "Ponteiro ou referência à base chama a função do objeto real se ela for virtual. Slice (passar a base por valor) corta o derivado. Templates são outro polimorfismo, em compile time, sem vtable.",
      "virtual e override": "virtual na base abre o slot. override na derivada prova que você realmente sobrescreveu. final fecha. Destructor virtual na base polimórfica. Construtores não são virtuais: o tipo ainda está em construção.",
      exceções: "throw T copia/move T. catch por referência. noexcept(true) + throw chama terminate. Destructors com throw durante unwind também. std::exception é a raiz convencional da hierarquia de erros."
    },
    code: {
      language: "cpp",
      filename: "shape.cpp",
      source: `struct Shape {
    virtual ~Shape() = default;
    virtual int area() const = 0;
};
struct Rect : Shape {
    int w, h;
    int area() const override { return w * h; }
};`,
      explanation: "Interface com destructor virtual. Rect preenche o slot area. unique_ptr<Shape> pode possuir Rect sem slicing."
    },
    mechanics: [
      { title: "Construir base", detail: "A base constrói primeiro; o vptr aponta para a vtable da base durante esse ctor." },
      { title: "Construir derivado", detail: "Depois o vptr aponta para a vtable do tipo completo." },
      { title: "Chamar", detail: "A chamada virtual carrega o vptr, indexa a tabela e faz um call indireto." },
      { title: "Destruir", detail: "Derivado primeiro, depois a base; destructor virtual garante o começo certo no delete via base." }
    ],
    invariants: [
      "Toda hierarquia usada via ponteiro de base tem destructor virtual ou protected não deletável.",
      "override marca toda sobrescrita.",
      "Não lance de destructor."
    ],
    pitfalls: [
      { title: "Slicing", detail: "void f(Shape s) perde Rect. Passe Shape& ou unique_ptr<Shape>." },
      { title: "catch (...)", detail: "Engole tudo, inclusive o que você não pode recuperar. Catch específico e relance o resto." }
    ],
    practice: {
      prompt: "Modele um Logger com sinks polimórficos (stderr e vetor em memória para testes).",
      tasks: ["Interface com destructor virtual.", "unique_ptr<Sink> no logger.", "Prove o teste sem tocar o terminal real."],
      evidence: "Uma mensagem aparece no vetor; o sink de stderr não é necessário no unit test."
    },
    examplesByTopic: {
      herança: studio(
        CC("01_is_a.cpp", `struct Animal { virtual ~Animal() = default; virtual void speak() const = 0; };\nstruct Dog : Animal { void speak() const override {} };\n`, "Dog é um Animal no contrato speak. Não herde Dog de Vector só para reusar o buffer."),
        CC("02_compose.cpp", `struct Dog {\n    std::string name;\n    void speak() const;\n};\n`, "Sem hierarquia. Adicione uma interface depois, se um container de Animal* for requisito real."),
        mistake(
          "Herança para copiar três campos",
          "A base vira um acoplamento eterno. Prefira um membro. Herança pública promete substitutabilidade (Liskov), não um atalho de layout.",
          CC("reuse.cpp", `struct Player : Vector3 { int hp; };\n`, "Player é um Vector3? Quase nunca."),
          CC("member.cpp", `struct Player { Vector3 pos; int hp; };\n`, "Posição é parte, não ancestral.")
        )
      ),
      polimorfismo: studio(
        CC("01_call.cpp", `void ping(const Animal& a) { a.speak(); }\nDog d;\nping(d);\n`, "a tem tipo estático Animal, dinâmico Dog. speak virtual despacha para Dog."),
        CC("02_container.cpp", `std::vector<std::unique_ptr<Animal>> zoo;\nzoo.push_back(std::make_unique<Dog>());\nfor (const auto& a : zoo) a->speak();\n`, "unique_ptr preserva o objeto dinâmico. vector<Animal> faria slicing."),
        mistake(
          "Passar o objeto por valor na API polimórfica",
          "O parâmetro Shape s constrói só a parte base. Campos e vtable do derivado desaparecem. O bug compila.",
          CC("slice.cpp", `void ping(Animal a) { a.speak(); }\n`, "Animal é abstrato neste exemplo e nem copiaria; se não fosse, slice."),
          CC("ref.cpp", `void ping(const Animal& a) { a.speak(); }\n`, "Referência ou ponteiro mantém o tipo dinâmico.")
        )
      ),
      "virtual e override": studio(
        CC("01_override.cpp", `struct B { virtual void f(int); virtual ~B() = default; };\nstruct D : B { void f(int) override; };\n`, "override falha de compilar se a assinatura não bater — proteção contra f(long) que só esconde."),
        CC("02_hide.cpp", `struct D : B { void f(double); }; // esconde B::f(int) sem override\n`, "Name hiding. using B::f; ou override na assinatura certa. -Woverloaded-virtual ajuda."),
        mistake(
          "Esquecer virtual no destructor da base",
          "delete (B*)d chama só ~B se ~B não é virtual, e ~D nunca corre: leak de recursos do derivado e UB.",
          CC("novirt.cpp", `struct B {};\nstruct D : B { std::string s; };\nB *p = new D;\ndelete p;\n`, " ~D não roda."),
          CC("virt.cpp", `struct B { virtual ~B() = default; };\ndelete p;\n`, "Começa em ~D, depois ~B.")
        )
      ),
      exceções: studio(
        CC("01_throw.cpp", `int parse(const std::string& s) {\n    if (s.empty()) throw std::invalid_argument("empty");\n    return std::stoi(s);\n}\n`, "Erro raro de contrato. O caller usa try/catch ou deixa subir. stoi também lança."),
        CC("02_catch.cpp", `try {\n    return parse(s);\n} catch (const std::exception& e) {\n    std::cerr << e.what() << '\\n';\n    return -1;\n}\n`, "Catch por const& evita cópia e slicing da hierarquia std::exception."),
        mistake(
          "throw no destructor",
          "Se o destructor corre durante unwind de outra exception, throw chama terminate. Destructors devem ser noexcept na prática.",
          CC("dtor_throw.cpp", `~File() { if (fclose(f)) throw std::runtime_error("close"); }\n`, "fclose falhou no meio de outro throw: o processo morre."),
          CC("dtor_log.cpp", `~File() noexcept {\n    if (f && fclose(f) != 0) std::perror("fclose");\n}\n`, "Log e segue. Erros de close no caminho feliz devem ser APIs explícitas, não o dtor.")
        )
      )
    }
  }),

  "cpp-generic": guide({
    thesis: "Templates geram código concreto em compile time; a STL combina containers, iterators e algorithms por contratos de complexidade e invalidação. Lambdas são objetos função que o compilador instancia no ponto da chamada.",
    context: [
      "vector é um array dinâmico com capacity. string é um container de char com SSO possível. map/set são árvores ordenadas; unordered_* são hash. Escolha pela operação dominante, não pela familiaridade.",
      "Iterators não são ponteiros, mas ponteiros são iterators de array. Invalidação de vector no realloc é o bug número um. Lambdas com [&] em threads e em containers persistentes capturam dangling com facilidade."
    ],
    flow: ["template", "argumentos", "instanciação", "código gerado", "container / iterator / algorithm"],
    topicNotes: {
      templates: "template<typename T> é uma receita. Erros aparecem na instanciação, às vezes em profundidade. Prefira conceitos (módulo seguinte) e static_assert. Especialização e overload de templates têm regras; comece por uma função genérica simples.",
      STL: "A biblioteca padrão não é 'a STL histórica' só: containers, iterators, algorithms, ranges, utilities. Zero-cost quer dizer 'você não paga o que não usa', não 'vector é grátis'.",
      "vector e string": "Contiguidade, size/capacity, realloc. string::c_str() é válido até a próxima invalidação. operator[] não checa; at() lança. reserve se você conhece o n.",
      "map e set": "Chave única, ordenação, find log n. A chave de map é const. unordered_map precisa de hash e igualdade; pior caso degrada. Não use map como lista.",
      iteradores: "begin/end, categorias, invalidação. Range-for usa begin/end. Não guarde iterator de vector através de push_back sem reserve. end() não é dereferenceável.",
      lambdas: "[] captura nada. [&] captura referências do scope — perigoso se a lambda viver mais. [=] copia. mutable permite alterar cópias. Generic lambdas (auto param) são templates na prática."
    },
    code: {
      language: "cpp",
      filename: "sum.hpp",
      source: `template<typename R>
auto sum(const R& values) {
    using T = std::decay_t<decltype(*std::begin(values))>;
    T result{};
    for (const auto& value : values) result += value;
    return result;
}`,
      explanation: "Uma função genérica sobre qualquer range com begin e operator+=. A instanciação conhece T concreto."
    },
    mechanics: [
      { title: "Deduzir", detail: "Template argument deduction e overload resolution escolhem a receita." },
      { title: "Instanciar", detail: "O compilador gera uma função/classe com T substituído e type-check de novo." },
      { title: "Inlinar", detail: "Lambdas e iterators finos frequentemente desaparecem em -O2; verifique no assembly." },
      { title: "Gerenciar storage", detail: "vector realoca; iterators para o buffer antigo morrem." }
    ],
    invariants: [
      "Iterators respeitam categoria e faixa.",
      "Reallocation invalida conforme o container.",
      "Capturas de lambda não outlivem os objetos capturados por referência."
    ],
    pitfalls: [
      { title: "Guardar iterator após push_back", detail: "reserve ou recálculo. Ponteiro para elemento idem." },
      { title: "[&] em std::thread", detail: "A função retorna, as referências dangling, a thread segue." }
    ],
    practice: {
      prompt: "Compare vector e map para um índice id→nome e meça lookups.",
      tasks: ["Preencha N elementos.", "Faça M buscas.", "Explique invalidação e complexidade, não só o tempo do laptop."],
      evidence: "Tabela N, estrutura, tempo, e quando iterators sobrevivem a insert."
    },
    examplesByTopic: {
      templates: studio(
        CC("01_max.cpp", `template<typename T>\nconst T& max_of(const T& a, const T& b) {\n    return a < b ? b : a;\n}\n`, "T precisa de operator<. max_of(1, 2) instancia max_of<int>. Não misture int e double sem conversão: T único."),
        CC("02_class.cpp", `template<typename T>\nstruct Cell { T value; };\nCell<int> c{3};\n`, "Classe template. Cada T é um tipo distinto: Cell<int> e Cell<double> não se misturam."),
        mistake(
          "Erro de template ilegível por falta de requisito",
          "Passar um tipo sem < explode em cinco camadas de STL. static_assert(std::is_comparable) ou um concept no módulo seguinte corta o ruído.",
          CC("raw.cpp", `max_of(std::cout, std::cin);\n`, "Instanciação profunda, mensagem enorme."),
          CC("assert.cpp", `static_assert(requires(T a, T b) { a < b; });\n`, "Falha na sua função, na linha do requisito.")
        )
      ),
      STL: studio(
        CC("01_algo.cpp", `#include <algorithm>\n#include <vector>\nstd::vector<int> xs{3,1,2};\nstd::sort(xs.begin(), xs.end());\n`, "sort exige random access — vector ok, list não para std::sort. list::sort existe."),
        CC("02_find.cpp", `auto it = std::find(xs.begin(), xs.end(), 2);\nif (it != xs.end()) return *it;\n`, "end() é o sentinela. Nunca dereference end."),
        mistake(
          "Usar a STL como caixa preta de O(1)",
          "vector insert no início é O(n). map[] cria o elemento se faltar. unordered_map rehash invalida iterators. Leia a complexidade na cppreference como parte da aula.",
          CC("insert_front.cpp", `for (int i = 0; i < n; ++i) v.insert(v.begin(), i);\n`, "Quadrático."),
          CC("push.cpp", `v.reserve(n);\nfor (int i = 0; i < n; ++i) v.push_back(i);\n`, "Amortizado, contíguo, medível.")
        )
      ),
      "vector e string": studio(
        CC("01_vec.cpp", `std::vector<int> v;\nv.reserve(3);\nv.push_back(1);\nv.push_back(2);\n`, "reserve evita realloc nas três inserções. size=2, capacity>=3. data() é T* contíguo."),
        CC("02_str.cpp", `std::string s = "hi";\ns += " there";\nconst char *c = s.c_str();\n`, "c_str() vale até a string mudar. Não guarde c através de s += mais texto."),
        mistake(
          "Referência a elemento após realloc",
          "int& r = v[0]; v.push_back(x) quando size==capacity move o buffer. r dangling.",
          CC("ref.cpp", `int& r = v[0];\nv.push_back(1);\nuse(r);\n`, "r pode apontar para heap liberado."),
          CC("index.cpp", `v.push_back(1);\nuse(v[0]);\n`, "Busque de novo depois da mutação, ou reserve o suficiente antes.")
        )
      ),
      "map e set": studio(
        CC("01_map.cpp", `std::map<int, std::string> names;\nnames.emplace(1, "ada");\nauto it = names.find(1);\n`, "find não cria. operator[] criaria string vazia para a chave ausente — bug clássico em tabelas de contagem."),
        CC("02_set.cpp", `std::set<int> s{1,2,2,3};\n`, "s.size()==3. Unicidade pela ordem <."),
        mistake(
          "map[] para consultar",
          "if (m[k] == \"\") mistura lookup com insert. Em const map, [] nem existe.",
          CC("index.cpp", `if (m[k].empty()) ...\n`, "Insere k se faltava."),
          CC("find.cpp", `if (auto it = m.find(k); it == m.end()) ...\n`, "Consulta pura. C++17 if-init.")
        )
      ),
      iteradores: studio(
        CC("01_it.cpp", `for (auto it = v.begin(); it != v.end(); ++it) use(*it);\n`, "O par [begin, end) é meio-aberto. ++it, não it++. sem necessidade."),
        CC("02_range.cpp", `for (int n : v) use(n);\nfor (int& n : v) n += 1;\n`, "Cópias vs aliases. Em vector<string>, for (const auto& s : v)."),
        mistake(
          "Loop que apaga enquanto itera em vector",
          "erase devolve o próximo iterator. ++it depois de erase pula ou invalida.",
          CC("erase.cpp", `for (auto it = v.begin(); it != v.end(); ++it)\n    if (*it < 0) v.erase(it);\n`, "it inválido após erase."),
          CC("erase_ok.cpp", `for (auto it = v.begin(); it != v.end(); )\n    if (*it < 0) it = v.erase(it); else ++it;\n`, "Reassigne it. Ou use std::erase_if em C++20.")
        )
      ),
      lambdas: studio(
        CC("01_lam.cpp", `int k = 2;\nauto add = [k](int x) { return x + k; };\nreturn add(3); // 5\n`, "k copiado. add é um objeto com operator() const. Pode ir a um algorithm."),
        CC("02_sort.cpp", `std::sort(v.begin(), v.end(), [](int a, int b) { return a > b; });\n`, "Lambda como comparator. Precisa ser strict weak ordering — não use <=."),
        mistake(
          "Capturar [&] e guardar a lambda",
          "A lambda vive no vector de callbacks; as variáveis locais morreram. Cada chamada é dangling.",
          CC("store.cpp", `std::function<void()> f;\n{ int x = 1; f = [&] { use(x); }; }\nf();\n`, "x acabou."),
          CC("copy.cpp", `{ int x = 1; f = [x] { use(x); }; }\nf();\n`, "Cópia. Ou shared_ptr/owned data se for grande.")
        )
      )
    }
  }),

  "cpp-modern": guide({
    thesis: "C++ moderno junta categoria de valor (lvalue/rvalue), concepts como requisitos nomeados, CMake como grafo de alvos e um debugger que entende tipos, destructors e STL. Juntos, eles substituem o reflexo de 'escrever C e compilar com g++'.",
    context: [
      "T&& em parâmetro template é forwarding reference; T&& em tipo concreto é rvalue reference. std::forward restaura a categoria. Isso alimenta emplace e unique_ptr factories.",
      "CMake não é um compilador. Você descreve targets, includes e libs; o gerador emite o build. compile_commands.json é parte da entrega. Debugging C++ exige -g, -fno-omit-frame-pointer em estudo, e pretty printers da STL."
    ],
    flow: ["categoria de valor", "overload T&& / const T&", "concept check", "CMake target", "debug info"],
    topicNotes: {
      "rvalue references": "T&& liga a temporários. Permite steal de recursos. Em template<typename T> void f(T&&), T&& é forwarding: use std::forward<T>(t). Não retorne std::move(local) em return de valor — atrapalha NRVO.",
      concepts: "concept é um predicado de tipos. std::ranges::range, std::integral. requires clauses cortam overloads. Erros ficam no contrato, não no umbigo da STL.",
      CMake: "add_library, add_executable, target_link_libraries com PUBLIC/PRIVATE. FetchContent com pin de versão. -Wall no target, sanitizers em preset Debug. Não use glob recursivo de sources em produção sem gerar de novo.",
      "debugging C++": "Inspect unique_ptr, vector size/capacity, string. Break em constructors. catch throw. Compare ASan/UBSan/TSan. gdb/lldb/msvc: o mesmo invariante, ferramentas diferentes."
    },
    code: {
      language: "cpp",
      filename: "forward.hpp",
      source: `template<typename T, typename... Args>
auto make_thing(Args&&... args) {
    return std::make_unique<T>(std::forward<Args>(args)...);
}`,
      explanation: "Factory que preserva lvalues e rvalues até o constructor de T. Padrão de emplace em todo C++ moderno."
    },
    mechanics: [
      { title: "Classificar valor", detail: "lvalue tem nome; xvalue/prvalue podem doar recursos." },
      { title: "Selecionar overload", detail: "T&& vs const T& vs T. Concepts eliminam candidatos." },
      { title: "Gerar build", detail: "CMake produz compile_commands e o grafo Ninja/Make/MSVC." },
      { title: "Observar", detail: "Debugger e sanitizers leem o mesmo programa com instrumentações diferentes." }
    ],
    invariants: [
      "std::forward só em T&& de template que realmente encaminha.",
      "Cada target CMake declara includes e libs que o consumidor precisa.",
      "O binário de debug da aula tem símbolos e sanitizers combináveis."
    ],
    pitfalls: [
      { title: "return std::move(local)", detail: "std::move no return de uma variável local bloqueia NRVO; escreva return local e deixe o compilador elidir ou mover." },
      { title: "include_directories global", detail: "Paths globais vazam para alvos que não deveriam vê-los. Use target_include_directories com PUBLIC/PRIVATE." }
    ],
    practice: {
      prompt: "Monte um binário com lib estática, CMake e um teste que captura uma exception.",
      tasks: ["Dois alvos: lib e app.", "export compile_commands.", "breakpoint no throw e no catch."],
      evidence: "Árvore CMake, comando de build reproduzível e um backtrace de exception."
    },
    examplesByTopic: {
      "rvalue references": studio(
        CC("01_rv.cpp", `void take(std::string&& s);\nstd::string t = "x";\n// take(t); // não liga: t é lvalue\ntake(std::move(t));\n`, "&& pede temporário ou move explícito. Depois de move(t), t não é 'a string x'."),
        CC("02_fwd.cpp", `template<typename T>\nvoid wrapper(T&& v) { sink(std::forward<T>(v)); }\n`, "T&& aqui não é 'sempre rvalue'. Se passar lvalue, T é U& e forward restaura U&."),
        mistake(
          "std::move em return de variável local",
          "O standard permite elisão. std::move transforma em xvalue e pode forçar um move extra, impedindo NRVO.",
          CC("ret_move.cpp", `std::string f() {\n    std::string s = "hi";\n    return std::move(s);\n}\n`, "Move explícito desnecessário e às vezes pior."),
          CC("ret.cpp", `std::string f() {\n    std::string s = "hi";\n    return s;\n}\n`, "Deixe o compilador elidir ou mover.")
        )
      ),
      concepts: studio(
        CC("01_con.cpp", `#include <concepts>\ntemplate<std::integral T>\nT twice(T x) { return x + x; }\n`, "twice(1.5) não entra na overload set. A mensagem cita integral."),
        CC("02_req.cpp", `template<typename R>\nrequires std::ranges::input_range<R>\nauto first(const R& r) { return *std::ranges::begin(r); }\n`, "Range vazio ainda é um problema de runtime: o concept não prova elementos."),
        mistake(
          "Concept que só verifica begin e esquece o valor",
          "Um tipo com begin que devolve void passa um concept mal escrito e explode na instanciação. Teste o concept com static_assert em tipos bons e ruins.",
          CC("weak.cpp", `template<typename T> concept HasBegin = requires(T t) { t.begin(); };\n`, "Não exige iterator nem *."),
          CC("strong.cpp", `template<typename T>\nconcept HasBegin = requires(T t) {\n    { *t.begin() };\n};\n`, "O * no requirement documenta o uso real.")
        )
      ),
      CMake: studio(
        CC("CMakeLists.txt", `cmake_minimum_required(VERSION 3.20)\nproject(lab CXX)\nadd_library(core src/core.cpp)\ntarget_include_directories(core PUBLIC include)\nadd_executable(app src/main.cpp)\ntarget_link_libraries(app PRIVATE core)\n`, "PUBLIC no include: app vê os headers de core. PRIVATE nas libs que não devem vazar."),
        CC("presets.json", `{\n  "version": 3,\n  "configurePresets": [{\n    "name": "dev",\n    "binaryDir": "build",\n    "cacheVariables": { "CMAKE_EXPORT_COMPILE_COMMANDS": "ON" }\n  }]\n}\n`, "Presets fixam o gerador e flags. O IDE abre compile_commands.json no binaryDir."),
        mistake(
          "file(GLOB) no configure e nunca reconfigure",
          "Novo .cpp não entra no alvo até alguém rodar cmake de novo. Liste sources ou gere a lista no script de bootstrap.",
          CC("glob.cmake", "file(GLOB SRC src/*.cpp)\nadd_executable(app ${SRC})\n", "Incremental quebrado."),
          CC("list.cmake", `add_executable(app src/main.cpp src/core.cpp)\n`, "Explícito. Ou CONFIGURE_DEPENDS com consciência do custo.")
        )
      ),
      "debugging C++": studio(
        CC("01_catch.cpp", `try { throw std::runtime_error("boom"); }\ncatch (const std::runtime_error& e) { std::puts(e.what()); }\n`, "No debugger: catch throw. Veja o backtrace no throw, não só no catch."),
        CC("02_vec.cpp", `std::vector<int> v{1,2,3};\nreturn v.at(5);\n`, "at lança out_of_range. operator[] seria UB. Quebre em throw ou rode UBSan no []."),
        mistake(
          "Debug em RelWithDebInfo achando que unique_ptr 'sumiu'",
          "O otimizador inline e elide. O objeto existe semanticamente. -O0 para aprender o layout; -O2 + sanitizer para a verdade de produção.",
          CC("opt.cpp", `/* breakpoint no dtor inlined some */\n`, "Não significa que o resource não foi fechado."),
          CC("flags.txt", `Debug: -O0 -g -fsanitize=address,undefined\nRelease study: -O2 -g -fno-omit-frame-pointer\n`, "Duas perguntas, dois binários.")
        )
      )
    }
  }),

  "cpp-runtime": guide({
    thesis: "Concorrência em C++ combina threads do SO com o memory model da linguagem. Mutex cria exclusão e happens-before; atomics oferecem RMW e ordens. Data race em objeto não atômico é UB, não 'evento raro'.",
    context: [
      "std::thread mapeia a uma thread do kernel na prática. join espera; detach exige que o callable e os dados outlivam a thread. condition_variable sempre revalida o predicado sob o lock.",
      "Profiling em debug mente. Meça release, com aquecimento, e separe wall time de contenção. memory_order_relaxed não é um lock rápido — é um contrato que você precisa desenhar."
    ],
    flow: ["std::thread", "OS thread", "scheduler", "CPU core", "cache coherence", "shared state"],
    topicNotes: {
      threads: "O callable da thread não pode capturar referências de locals que morrem. Exceções na thread que não sejam capturadas chamam std::terminate. jthread (C++20) junta join no destructor e stop_token cooperativo.",
      "mutex e condition_variable": "lock_guard/unique_lock. Um mutex por invariante. notify_one vs notify_all. A espera é while (!pred) cv.wait(lock). Spurious wakeup é real.",
      atomics: "std::atomic<T> para T triviais pequenos. fetch_add, compare_exchange. seq_cst é o default e o mais fácil de raciocinar. relaxed exige prova. Não use atomic como substituto de mutex para estruturas compostas.",
      "memory model": "happens-before é a relação que autoriza um load a ver um store. Tempo de relógio não conta. volatile em C++ não é atomic e não sincroniza threads.",
      profiling: "Amostra de CPU, tracing, contention. Benchmarks com Google Benchmark ou o seu harness, mas com -O2 e sem I/O. Compare 1 vs N threads e olhe o falso sharing de atomics adjacentes."
    },
    code: {
      language: "cpp",
      filename: "handoff.cpp",
      source: `std::mutex mutex;
std::condition_variable ready;
std::queue<Job> jobs;

void push(Job job) {
    { std::lock_guard lock(mutex); jobs.push(std::move(job)); }
    ready.notify_one();
}`,
      explanation: "O mutex protege a queue. notify depois de soltar o lock reduz lock convoy. A espera no outro lado revalida !jobs.empty()."
    },
    mechanics: [
      { title: "Criar", detail: "Runtime chama a API do SO; kernel aloca thread e stack virtual." },
      { title: "Escalonar", detail: "O scheduler escolhe o core; preempção ocorre entre operações." },
      { title: "Sincronizar", detail: "Mutex/atomic emitem barreiras; espera longa vira futex/WaitOnAddress." },
      { title: "Observar", detail: "Profiler amostra stacks; TSan instrumenta acessos." }
    ],
    invariants: [
      "Nenhum acesso concorrente conflitante sem sincronização.",
      "Toda espera tem predicado e wakeup.",
      "Join ou jthread cobre o lifetime da thread criada."
    ],
    pitfalls: [
      { title: "volatile como lock", detail: "Não cria atomicidade nem happens-before em C++." },
      { title: "Benchmark em Debug", detail: "unique_lock e iterator checks dominam o tempo." }
    ],
    practice: {
      prompt: "Fila produtor/consumidor limitada com shutdown.",
      tasks: ["Predicados cheio/vazio.", "stop sem deadlock.", "TSan e um teste de 1/2/8 workers."],
      evidence: "Invariantes, TSan limpo, perfil da contenção."
    },
    examplesByTopic: {
      threads: studio(
        CC("01_th.cpp", `int x = 0;\nstd::thread t([&] { x = 1; });\nt.join();\nreturn x;\n`, "join estabelece happens-before: o main vê x==1. Sem join e sem detach coordenado, ~thread chama terminate se ainda joinable."),
        CC("02_jthread.cpp", `std::jthread t([](std::stop_token st) {\n    while (!st.stop_requested()) { }\n});\n`, "O destructor de jthread pede stop e faz join. O loop precisa cooperar."),
        mistake(
          "Capturar [&] e deixar a thread correr após o return",
          "As locals morreram. A thread escreve em stack reutilizada. TSan/ASan às vezes pegam; é UB sempre.",
          CC("detach.cpp", `void start() {\n    int x = 0;\n    std::thread([&] { use(x); }).detach();\n}\n`, "x dangling."),
          CC("own.cpp", `void start(std::vector<std::thread>& pool) {\n    pool.emplace_back([] { work(); });\n}\n`, "Dados em lifetime compartilhado explícito; join no shutdown.")
        )
      ),
      "mutex e condition_variable": studio(
        CC("01_lock.cpp", `std::mutex m;\nint n = 0;\nvoid inc() {\n    std::lock_guard<std::mutex> g(m);\n    ++n;\n}\n`, "Todas as leituras/escritas de n passam pelo mesmo mutex. Esquecer um caminho é data race."),
        CC("02_cv.cpp", `std::unique_lock lock(m);\ncv.wait(lock, [&] { return !q.empty() || stop; });\n`, "Predicado. unique_lock porque wait destrava. stop evita espera eterna no shutdown."),
        mistake(
          "wait sem predicado",
          "Spurious wakeup acorda sem notify. Você processa a queue vazia. O while/predicado é obrigatório.",
          CC("bare.cpp", `cv.wait(lock);\njob = q.front();\n`, "q pode estar vazia."),
          CC("pred.cpp", `cv.wait(lock, [&] { return !q.empty(); });\njob = q.front();\n`, "Só segue com item ou com um stop no predicado.")
        )
      ),
      atomics: studio(
        CC("01_count.cpp", `std::atomic<int> n{0};\n++n; // fetch_add(1)\n`, "Incremento atômico. Duas threads não perdem updates. Não protege um if (n==0) n=1 composto — use compare_exchange."),
        CC("02_flag.cpp", `std::atomic<bool> ready{false};\ndata = 1;\nready.store(true, std::memory_order_release);\n// outra thread:\nwhile (!ready.load(std::memory_order_acquire)) {}\nuse(data);\n`, "release/acquire sincroniza data. relaxed no flag não bastaria para publicar data."),
        mistake(
          "atomic no ponteiro e data race no objeto",
          "atomic<Widget*> garante o ponteiro, não *p. Duas threads em p->x sem sync em x continuam em UB.",
          CC("ptr_only.cpp", `std::atomic<Widget *> p;\np.load()->x += 1;\n`, "x não é atômico."),
          CC("protect.cpp", `std::mutex m;\nWidget *p;\n{ std::lock_guard g(m); p->x += 1; }\n`, "O mutex cobre o objeto. Ou atomic nos campos que realmente competem.")
        )
      ),
      "memory model": studio(
        CC("01_race.cpp", `int x = 0;\nstd::thread t([&] { x = 1; });\nstd::printf("%d\\n", x);\nt.join();\n`, "O printf pode correr com o write: data race, UB. join depois do printf não retroage."),
        CC("02_hb.cpp", `int x = 0;\nstd::thread t([&] { x = 1; });\nt.join();\nstd::printf("%d\\n", x);\n`, "join acontece-before o printf. x==1 é requerido."),
        mistake(
          "volatile int como bandeira entre threads",
          "volatile impede elidir loads no compilador, não gera barreira de memória nem atomicidade de RMW. Em C++ isso não sincroniza.",
          CC("vol.cpp", `volatile int ready = 0;\n`, "Outra thread pode nunca ver 1, ou ver metade de um int em teoria de data race."),
          CC("atm.cpp", `std::atomic<int> ready{0};\n`, "atomic com ordem adequada. Ou mutex.")
        )
      ),
      profiling: studio(
        CC("01_clock.cpp", `auto t0 = std::chrono::steady_clock::now();\nwork();\nauto us = std::chrono::duration_cast<std::chrono::microseconds>(\n    std::chrono::steady_clock::now() - t0).count();\n`, "steady_clock não anda com o relógio de parede. Meça muitos runs; um único us mente."),
        CC("02_hot.cpp", `/* compile -O2 -g, perf record ou Visual Studio profiler */\n`, "O hot path em unique_ptr::operator* some no inline. Procure a alocação e o lock, não o 'custo de C++' genérico."),
        mistake(
          "Otimizar sem medir, em build Debug",
          "iterator checks e -O0 fazem vector parecer lento. A otimização errada (reservar um object pool prematuro) nasce daí.",
          CC("debug_bench.cpp", `#ifndef NDEBUG\n// este é o único número que você coletou\n#endif\n`, "Número inútil para produção."),
          CC("rel.cpp", `cmake --build . --config Release\n# 1000 iterações, mediana, sem I/O\n`, "Depois, se o lock aparecer no perfil, aí sim mude o design.")
        )
      )
    }
  }),

  "cpp-native": guide({
    thesis: "Uma aplicação nativa conecta lifetime C++ a uma janela, uma fila de eventos e recursos de GPU. Cada camada tem thread affinity, erros e ordem de destruição próprias — RAII precisa mapear essa ordem, não só fclose.",
    context: [
      "Win32 entrega mensagens à thread que criou a HWND. SDL3 porta janela e input, mas ainda há um native handle por baixo. OpenGL é uma máquina de estado no contexto current; Vulkan torna comandos e sync explícitos.",
      "O loop separa poll, update e present. Destruir o device com a GPU ainda usando o buffer é o UAF da GPU. Fences e idle no shutdown não são burocracia."
    ],
    flow: ["C++ application", "Win32 / SDL3", "native window", "graphics API", "driver", "GPU", "present"],
    topicNotes: {
      Win32: "WinMain/wWinMain, RegisterClass, CreateWindowEx, GetMessage, DispatchMessage, WndProc. HWND é o contrato. Unicode = W. O loop não é boilerplate: é o scheduler da UI.",
      SDL3: "SDL_Init, window, event pump, renderer ou native GL/Vulkan. Encapsule SDL_Window em RAII. Backend específico exige handles nativos e cuidado com a thread.",
      OpenGL: "Contexto current por thread. VAO/VBO/EBO, shaders, state. glGetError é fraco; debug callback é o caminho. Objetos têm nomes, não tipos C++ — seu wrapper precisa do destructor certo.",
      Vulkan: "Instance, device, queues, swapchain, pipeline, command buffers, semaphores/fences. Validation layers desde o dia um. Lifetime: filhos antes dos pais, GPU idle antes de destroy."
    },
    code: {
      language: "cpp",
      filename: "app-loop.cpp",
      source: `while (running) {
    while (poll_event(event)) handle(event, state);
    update(state, clock.tick());
    Frame frame = renderer.begin_frame();
    renderer.draw(frame, scene);
    renderer.present(frame);
}`,
      explanation: "Input, simulação, record e present. Instrumente cada fase para atribuir frame time à CPU, driver ou GPU."
    },
    mechanics: [
      { title: "Plataforma", detail: "Cria a janela e coleta eventos do window system." },
      { title: "Surface", detail: "A API gráfica liga o render a um alvo apresentável." },
      { title: "Record/submit", detail: "CPU grava comandos; o driver agenda a GPU." },
      { title: "Present", detail: "Swapchain entrega ao compositor; vsync pode bloquear." }
    ],
    invariants: [
      "Filhos GPU morrem antes do device.",
      "Eventos são drenados com frequência suficiente.",
      "Recursos em voo permanecem vivos até a fence."
    ],
    pitfalls: [
      { title: "Destruir cedo demais", detail: "O retorno de submit não significa que a GPU terminou; use fence ou idle no shutdown antes de destroy." },
      { title: "Lógica atada ao FPS", detail: "Atualização variável sem delta ou timestep fixo produz comportamento dependente da máquina e do vsync." }
    ],
    practice: {
      prompt: "Loop com backend de janela intercambiável (SDL3 ou Win32 stub).",
      tasks: ["Modele eventos e shutdown.", "Registre CPU frame time.", "Troque o backend sem mudar a simulação."],
      evidence: "Mesma cena, lista do que realmente mudou na camada de plataforma."
    },
    examplesByTopic: {
      Win32: studio(
        CC("01_class.cpp", `WNDCLASSEXW wc{};\nwc.cbSize = sizeof wc;\nwc.lpfnWndProc = &WndProc;\nwc.hInstance = instance;\nwc.lpszClassName = L"Lab";\nRegisterClassExW(&wc);\n`, "A classe de janela aponta para WndProc. Unicode explícito. cbSize é parte do contrato."),
        CC("02_loop.cpp", `MSG msg;\nwhile (GetMessageW(&msg, nullptr, 0, 0) > 0) {\n    TranslateMessage(&msg);\n    DispatchMessageW(&msg);\n}\n`, "GetMessage > 0 continua. 0 é WM_QUIT. <0 é erro. Dispatch entrega a WndProc."),
        mistake(
          "Tratar HWND como objeto C++ sem owner",
          "DestroyWindow precisa ocorrer; o destructor C++ não sabe. HWND dangling depois de WM_DESTROY.",
          CC("raw.cpp", `HWND h = CreateWindowExW(...);\n`, "Sem owner, leak de janela e callback em objeto C++ já morto."),
          CC("raii.cpp", `struct Window {\n    HWND h{};\n    ~Window() { if (h) DestroyWindow(h); }\n};\n`, "Lifetime da HWND = lifetime do objeto. WndProc usa GWLP_USERDATA com cuidado de order.")
        )
      ),
      SDL3: studio(
        CC("01_win.cpp", `SDL_Window *w = SDL_CreateWindow("lab", 800, 600, 0);\nif (!w) return 1;\nSDL_DestroyWindow(w);\n`, "Cheque NULL. Destroy simétrico. Envolva em unique_ptr com deleter."),
        CC("02_events.cpp", `SDL_Event e;\nwhile (SDL_PollEvent(&e)) {\n    if (e.type == SDL_EVENT_QUIT) running = false;\n}\n`, "Drenar a fila. QUIT não é o único evento; input e resize entram no mesmo pump."),
        mistake(
          "Chamar SDL no destructor estático após SDL_Quit",
          "Ordem de destructors globais vs Quit é indefinida o suficiente para doer. Encerrar SDL depois dos owners, explicitamente no main.",
          CC("static.cpp", `static Window gWin;\n`, " ~Window pode correr depois de SDL_Quit."),
          CC("main_order.cpp", `int main() {\n    SdlRuntime sdl;\n    Window w;\n    loop();\n} // w, depois sdl\n`, "RAII empilhado no main deixa a ordem óbvia.")
        )
      ),
      OpenGL: studio(
        CC("01_buf.cpp", `GLuint vbo = 0;\nglGenBuffers(1, &vbo);\nglBindBuffer(GL_ARRAY_BUFFER, vbo);\nglBufferData(GL_ARRAY_BUFFER, bytes, data, GL_STATIC_DRAW);\n`, "Nome, bind, upload. O VAO guarda o binding de atributo. Sem contexto current isto é inválido."),
        CC("02_draw.cpp", `glUseProgram(prog);\nglBindVertexArray(vao);\nglDrawArrays(GL_TRIANGLES, 0, 3);\n`, "Programa, VAO, draw. Tela vazia? Viewport, clear, framebuffer, shader compile log — nesta ordem."),
        mistake(
          "delete no buffer ainda usado pelo VAO em outra thread",
          "OpenGL não é thread-safe no contexto. Delete no objeto bound pode deixar o VAO apontando para nome reciclado.",
          CC("early.cpp", `glDeleteBuffers(1, &vbo);\n// outro código ainda desenha o VAO\n`, "Use-after-free de nome GL."),
          CC("order.cpp", `glBindVertexArray(0);\nglDeleteBuffers(1, &vbo);\n`, "Desvincule, delete, e só na thread do contexto.")
        )
      ),
      Vulkan: studio(
        CC("01_inst.cpp", `VkApplicationInfo app{VK_STRUCTURE_TYPE_APPLICATION_INFO};\napp.apiVersion = VK_API_VERSION_1_3;\nVkInstanceCreateInfo ci{VK_STRUCTURE_TYPE_INSTANCE_CREATE_INFO};\nci.pApplicationInfo = &app;\nvkCreateInstance(&ci, nullptr, &instance);\n`, "sType em todas as structs. Layers de validação entram em ci.ppEnabledLayerNames no dev."),
        CC("02_idle.cpp", `vkDeviceWaitIdle(device);\nvkDestroyDevice(device, nullptr);\nvkDestroyInstance(instance, nullptr);\n`, "Idle no shutdown simples. Em frame loop, fences por frame. Ordem: device antes de instance."),
        mistake(
          "Destruir instance com device vivo",
          "Validation VUID de lifetime. Sem layers, o driver pode crashar tarde. Sempre destrua folhas primeiro.",
          CC("order.cpp", `vkDestroyInstance(instance, nullptr);\nvkDestroyDevice(device, nullptr);\n`, "Pai morreu antes do filho."),
          CC("ok.cpp", `vkDeviceWaitIdle(device);\nvkDestroyDevice(device, nullptr);\nvkDestroyInstance(instance, nullptr);\n`, "Filhos, depois pais. Validation layer ligada.")
        )
      )
    }
  })
};
