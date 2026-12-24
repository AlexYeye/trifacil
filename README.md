# ⚡ TriFácil

Resolve circuitos **trifásicos** da disciplina de Circuitos Elétricos 2 e mostra a **resolução passo a passo**, do jeito que se faz no caderno.

**👉 Use agora: https://alexyeye.github.io/trifacil/**

![Tela do TriFácil resolvendo um circuito Y-Y desequilibrado com neutro](docs/screenshot.png)

## O que ele resolve

| | Opções |
|---|---|
| **Gerador** | Estrela (Y) ou triângulo (Δ) · equilibrado (módulo, ângulo e sequência ABC/ACB) ou desequilibrado (três fasores) · tensão de referência de fase ou de linha |
| **Linha** | Impedância de cada condutor (opcional) · fio neutro com ou sem impedância (Y-Y) |
| **Carga** | Estrela (Y) ou triângulo (Δ) · equilibrada ou desequilibrada · qualquer impedância R, L, C |

E entrega:

- tensões de fase e de linha no gerador e na carga;
- correntes de linha, de fase (na carga em Δ) e de neutro;
- deslocamento do neutro (V<sub>Nn</sub>);
- potências P, Q e |S| por fase e totais, fator de potência, perdas na linha e no neutro, balanço de potência;
- diagramas fasoriais de tensões e de correntes;
- **passo a passo** com as fórmulas renderizadas (KaTeX).

Os números complexos podem ser digitados em qualquer forma: `8+6j`, `3-j4`, `-j5`, `10∠36.87`, `10<36.87`. Valores em RMS.

## Como o cálculo funciona

O método é o mesmo dos livros (Alexander & Sadiku, Boylestad):

1. O gerador vira um conjunto de tensões de fase em Y (um gerador em Δ vira o **Y equivalente**).
2. Uma carga em Δ é convertida para o **Y equivalente** (fórmulas Δ → Y, que valem também para carga desequilibrada).
3. A impedância de linha fica em série com cada fase.
4. A tensão do centro da carga sai do **teorema de Millman**; ela é zero quando o circuito é equilibrado ou quando há neutro ideal.
5. Com isso saem as correntes de linha e, a partir delas, as grandezas da carga (I<sub>AB</sub> = V<sub>AB</sub>/Z<sub>AB</sub> etc.) e as potências S = V·I*.

Todo o cálculo está em [`src/engine`](src/engine), em TypeScript puro e sem dependências, separado da interface.

## Testes

O motor tem testes com exercícios resolvidos à mão e com verificações físicas: lei de Kirchhoff nos terminais do Δ, soma das correntes igual a zero sem neutro e balanço de potência (gerador = carga + perdas).

```bash
npm test
```

## Como rodar

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo.

```bash
npm install
npm run dev
```

Abra o endereço que aparecer no terminal (normalmente http://localhost:5173).

Outros comandos: `npm run build` (gera o site em `dist/`), `npm run lint`.

## Tecnologias

React · TypeScript · Vite · KaTeX · Vitest · GitHub Actions / GitHub Pages

## Próximos passos

- [ ] Correção do fator de potência (banco de capacitores)
- [ ] Wattímetros (método dos dois wattímetros)
- [ ] Impedância de linha diferente em cada fase
- [ ] Exportar a resolução em PDF
- [ ] Circuitos monofásicos em regime permanente senoidal

## Autor

Feito por [Alex Gomes Costa](https://github.com/AlexYeye), estudante de Engenharia de Controle e Automação.

Confira sempre os resultados com o seu material de aula. Achou um erro? Abra uma *issue* com os dados do circuito.
