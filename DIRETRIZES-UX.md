# Diretrizes de UX — sites SENAI e SESI Amapá

O **SESI Saúde** (`sesi-saude/`) é o campo de teste do UX. O que é decidido e validado nele vira o padrão dos três sites: **SESI Saúde**, **SENAI** (`senai/`) e **SESI Educação** (`sesi-educacao/`).

> **Estado (dez/2026):** as diretrizes estão aplicadas nos três sites. Novas ideias continuam sendo testadas primeiro no SESI Saúde e só depois levadas aos outros. A [tabela de menus por site](#menus-de-cada-site) mostra o que muda entre eles.

---

## 1. Princípios

1. **O celular é a referência.** A maior parte do público usa o celular. Desenhar primeiro para ele e derivar o desktop.
2. **Tudo à vista para o público em geral.** Não esconder opções importantes atrás de rolagem lateral, de "Mais" ou de gestos pouco óbvios. Uma grade que mostra tudo vale mais que uma linha compacta que rola.
3. **Sem redundância.** O mesmo conjunto de opções não deve aparecer duas vezes na mesma tela, por exemplo na faixa de atalhos e de novo no corpo da página.
4. **Familiaridade com apps.** A navegação no celular segue o Instagram: barra de abas embaixo, cada aba é uma página, troca lateral.
5. **Movimento suave e opcional.** Toda troca de estado é animada (abrir, fechar, trocar de página), e tudo respeita `prefers-reduced-motion`, que troca na hora, sem animação.

---

## 2. Navegação no desktop

- **Menus de nível 1 no navbar.** No SESI Saúde são *Início, Saúde, Esportes, Para empresas*. Não há switch "Para você / Para empresa": empresa é um menu como os outros.
- **O menu troca só a faixa de atalhos, nunca a página.** A página abaixo é sempre a do Início. Uma página por menu foi rejeitada por repetir o que a faixa já mostra.
- **O menu ativo sobe, não desce.** Ele se eleva alguns pixels (`translateY(-4px)`) e ganha o sublinhado como sombra interna, que não ocupa espaço. Antes ele ficava mais baixo que os vizinhos.
- **A faixa de atalhos (subbar)** mostra os atalhos do menu escolhido, e cada atalho leva a uma página daquela área.
  - Na troca de menu a faixa só faz um fade. A altura dela não muda, e os atalhos ficam sempre centralizados na vertical.
  - **Nada pode pular de altura entre menus.** O breadcrumb tem altura fixa, para a página não subir nem descer ao trocar de menu.
- **CTA único no navbar** ("Agende seu atendimento"). Ele leva a uma **página de escolha** (`agendamento.html`) entre as áreas: Serviços em saúde, Matrículas no Esporte e Agendamento para empresas. Cada opção é um cartão com ícone e título na mesma linha.
- **Sites externos** (ex.: Hub de Inovação e Observatório da Indústria, no SENAI) são **atalhos da faixa** do menu a que pertencem (`.atalho-externo`): ficam em azul `#008bd2`, com a seta de link externo, e abrem em nova aba. Nas seções de área, o card do serviço externo segue o mesmo azul (`.area-servico-externo`).

## 3. Navegação no celular

- **Barra de abas embaixo:** os menus, dois de cada lado, e o **CTA no círculo central** (no SESI Saúde, "Agendar" → `agendamento.html`).
- **Cada aba é uma página lateral**, como no Instagram:
  - Cada bloco da home diz em `data-pagina` a que aba pertence, e só os blocos da aba atual aparecem.
  - A página nova **entra de lado**: da direita se a aba fica à direita, da esquerda se fica à esquerda.
  - **Deslizar o dedo** para o lado leva à aba vizinha. O gesto não vale quando começa em algo que já rola para o lado, como o banner ou a galeria.
  - Cada página **guarda a posição da rolagem**, e **tocar na aba atual volta ao topo**.
  - O endereço acompanha a aba (`#saude`, `#esportes`…).
- **Conteúdo das páginas:**
  - **Início:** galeria de eventos (stories), banner, **Acesso rápido**, **Notícias** (as 3 últimas) e **Institucional**, nessa ordem.
  - **Cada área:** a seção daquela área (ver §4), com **todos** os serviços. Sem o botão "Ver todos", porque a página já é a da área.
- **Acesso rápido:** ícones redondos com o nome embaixo, em **grade de 4 colunas, todos visíveis**.
- **A faixa de atalhos do desktop não aparece no celular.**
- **Institucional no celular:** o topbar some no celular, então os links dele (LGPD, Transparência, Prestação de Contas TCU, Sustentabilidade, Portal ESG…) ficam numa lista no fim do Início. Essa lista deve repetir o topbar.
- **Primeira tela do Início:** a intenção é que o **título "Notícias" apareça** (ou quase), avisando que há mais conteúdo abaixo. Para isso:
  - o respiro antes dos títulos das seções é **mínimo, mas existe** (~1rem). Zero fica grudado;
  - o banner é mais baixo no celular e não tem a linha pequena acima do título (que repetia o selo).

## 4. Seções das áreas (hero + serviços)

Substituem os carrosséis de serviços da home.

- **Uma seção por área, no formato das Notícias:** o título da seção e um botão "Ver todos…" ao lado.
- **Hero com pessoa recortada, sem card de foto:**
  - A foto é um **PNG/WebP com fundo transparente**. A pessoa fica sobre um **painel em tom suave da área** e **sai pela borda de cima** do painel.
  - À esquerda do painel ficam, nesta ordem: o **selo** da área, o **título**, uma **frase curta** e o **botão principal**, todos justos à imagem.
  - **Tons por área:** cada área tem seu tom suave (variáveis `--tom-*` em `.secao-area.area-X`, no fim do `site.css` de cada site).
- **Enquanto não há foto recortada**, o hero usa uma foto comum à direita do painel (`.area-hero-foto`). É um provisório: o alvo é sempre a pessoa recortada.
- **Número ímpar de serviços no desktop:** o último card ocupa a linha toda.
- **Serviços ao lado do hero:** cards brancos com **ícone e título na mesma linha** e a seta à direita. A descrição vai embaixo, em até 2 linhas, e os títulos ficam alinhados entre os cards.
- **Zigue-zague no desktop:** a 1ª seção tem o hero à esquerda, a 2ª à direita e a 3ª à esquerda de novo. No celular o hero vem sempre antes dos serviços.
- **Os botões nunca quebram linha:** rótulos curtos ("Agendar consulta", "Fazer matrícula", "Solicitar atendimento") e `white-space: nowrap`.

## 5. Notícias

- **Posts no estilo Instagram** nas duas versões: avatar, título no cabeçalho, categoria embaixo do título, foto, legenda (data em negrito + resumo) e "Ler notícia completa".
- **Desktop:** um destaque e 4 menores, compactos (foto 2:1, título em 2 linhas, legenda em 1).
- **Celular:** só as **3 últimas** notícias, com **"Ver todas as notícias"** levando à **página de notícias** (`noticias.html`).
  - A página de notícias mostra **todas**, da mais nova para a mais antiga, com os posts **inteiros**: 3 por linha no desktop, uma embaixo da outra no celular.
- **Tablet (576–991px):** o post ocupa a **largura toda** e a foto deita em **16:9**. Assim ele fica mais largo sem ficar mais alto. Um post estreito no meio deixava margens enormes.

## 6. Elementos flutuantes (desktop)

- **Galeria de eventos (barra presa à base):**
  - Começa aberta e **se recolhe ao rolar para baixo**.
  - **Não reabre sozinha** ao voltar ao topo: recolhida, só abre pelo botão.
  - Aberta à mão, só volta a se recolher depois de um bom trecho de rolagem.
- **Galeria recolhida + WhatsApp:** os dois **empilham no canto direito**, na margem vazia ao lado do conteúdo, e não por cima dele.
  - O WhatsApp fica **em cima**, com a **mesma largura da galeria recolhida** e o rótulo "WhatsApp".
  - A galeria fica **embaixo**, no mesmo canto de onde abre.
  - A troca é animada.

## 7. Componentes e detalhes

- **Ícone ao lado do título** em todo card ou bloco com ícone. A descrição vai embaixo, na largura toda.
- **`<details>` com abertura suave** (`assets/js/details-suave.js`): anima a altura e o conteúdo, e mantém a exclusividade de grupos (`name`). Vale para as UCs dos cursos, o FAQ e afins.
- **Topbar:** "Prestação de Contas TCU" vem logo depois de "Transparência". No canto esquerdo ficam as casas: no SENAI, a logo do SESI abre a escolha entre os dois sites do SESI; nos sites do SESI, a logo do SENAI, um divisor e a mesma escolha do SESI, com o site atual marcado.
- **Imagens:** fotos recortadas em **WebP com transparência**, cortadas no contorno da pessoa. Os originais PNG ficam fora do repositório.

---

## O que já foi testado e rejeitado

| Tentativa | Por quê |
|---|---|
| Uma página por menu no desktop | Repetia no corpo o que a faixa de atalhos já mostra |
| Menu ativo que desce | Parecia "afundar"; o ativo deve se elevar |
| Faixa de atalhos fixa acima da barra de abas (celular) | Não agradou; substituída pelas páginas laterais |
| Acesso rápido em uma linha com rolagem lateral e fade | O scroll lateral não fica claro para todo usuário |
| Grade de atalhos com botão "Mais" | Esconde opções; tudo deve ficar à vista |
| Hero com a foto dentro de um card | A pessoa deve "sair" do painel, usando a transparência |
| Carrosséis de serviços na home | Trocados pelas seções de área (hero + serviços) |
| Galeria que reabre ao voltar ao topo | Incomodava; recolhida só abre pelo botão |
| Destaques externos como cards ou botões flutuantes (SENAI) | Viraram atalhos da faixa de "Para Empresas" |
| Switch "Para você / Para empresa" | Substituído pelo menu "Para Empresas" |
| Botão flutuante de opções (folha do nível 2) | Saiu: no celular as páginas laterais já mostram tudo |

---

## Menus de cada site

Cada site tem 4 menus, que no celular são as 4 abas laterais, com o CTA no meio da barra de abas.

| Site | Menus | CTA |
|---|---|---|
| SESI Saúde | Início, Saúde, Esportes, Para Empresas | Agende seu atendimento → `agendamento.html` |
| SENAI | Início, Educação, Programas, Para Empresas | Cursos Disponíveis → catálogo com inscrições abertas |
| SESI Educação | Início, Educação, Cultura, Eventos | Matrícula → `matricula.html` |

- **SENAI, "Para Empresas":** a faixa tem Hub de Inovação e Observatório da Indústria (sites externos), Educação Corporativa, Soluções para a Indústria e Eventos.
- O catálogo de cursos do SENAI (`senai/cursos/`) usa os mesmos menus, com "Educação" ativo.

---

## Onde está no código

- `sesi-saude/site.css`: o que difere do SESI Educação fica no fim, a partir de **"SESI Saúde — o que muda em relação ao SESI Educação"**. São blocos comentados: menu ativo, breadcrumb de altura fixa, páginas laterais, agendamento, as três áreas, notícias no celular, página de notícias, notícias no tablet.
- `sesi-saude/site.js`: `trocarPagina()` e o deslizar com o dedo (páginas laterais); a montagem dos posts de notícias fica antes da parada do script, para valer também em `noticias.html`.
- `sesi-saude/stories.js`: galeria que se recolhe, empilhamento com o WhatsApp (`.empilhada`) e a regra de não reabrir no topo.
- `sesi-saude/index.html`: os blocos com `data-pagina`, as seções `.secao-area` e a grade `.atalhos-inicio`.
- Páginas: `sesi-saude/agendamento.html`, `sesi-saude/noticias.html`.
- **SENAI e SESI Educação** usam o mesmo `site.css`, `site.js` e `stories.js` do SESI Saúde. O que é de cada site fica no fim do `site.css` (tons das áreas; no SENAI, também o menu de escolha do SESI no topbar) e no topo do `site.js` (`MENUS`, `AVATAR`). Uma mudança no padrão deve ser copiada para os três.
