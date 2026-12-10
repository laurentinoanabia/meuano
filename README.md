# 🌸 Meu Ano 2027

Site de organização pessoal para 2027: todas as áreas da vida, metas, objetivos, hábitos, feitos e muito mais.
Tem tema **lilás** ou **rosa bebê**, modo claro e escuro, e funciona no computador e no celular.

## O que tem

| Página | O que faz |
|---|---|
| 🏠 **Início** | Saudação, palavra do ano, progresso do ano, próximos compromissos, foco do dia, hábitos de hoje, roda da vida, metas em andamento, objetivos do trimestre e últimos feitos |
| 📅 **Agenda** | Provas, reposições, apresentações, trabalhos e eventos organizados por dia, com horário, local, anotações, contagem regressiva e check de feito |
| 🎓 **Faculdade** | Períodos e disciplinas com professor, sala e cor; grade de horários da semana; provas e trabalhos com peso e nota (aparecem também na Agenda); média parcial e quanto falta para passar direto; faltas com limite de 25%; prova final; metas do período; histórico com CRA estimado. Regras de aprovação da UFPB já configuradas e editáveis. Aceita horários no código do SIGAA (35M45) e atualiza notas e faltas colando o “Relatório de notas” do SIGAA (botão 📥 SIGAA) |
| 📈 **Sala de Ações** | Projeto de extensão (Setor Básico): carteira das 20 empresas com preço de entrada, preço atual e retorno no ano, status do boletim executivo, retorno por subsetor, rotina semanal do líder, temporada de resultados, eventos (vão para a Agenda), notícias e indicadores de bolso |
| 🌸 **Áreas da vida** | 8 áreas (Saúde e corpo, Mente e emocional, Carreira e trabalho, Finanças, Relacionamentos e família, Aprendizado, Lazer e experiências, Espiritualidade e propósito). Cada uma tem visão, nota mensal de 1 a 10, metas, hábitos, sonhos e feitos |
| 🎯 **Metas e objetivos** | Metas anuais medidas por número, por etapas ou como feito/não feito, mais objetivos por trimestre (T1 a T4) |
| 🔁 **Hábitos** | Grade mensal estilo “não quebre a corrente”, com sequências 🔥, meta semanal e resumo do ano |
| 🏆 **Mural de feitos** | Linha do tempo de conquistas, com foto opcional |
| 📝 **Revisões** | Semanal (define o foco da semana), mensal (atualiza as notas da roda da vida) e trimestral |
| 🎞️ **Retrospectiva** | Resumo automático do ano, pronto para imprimir ou salvar em PDF |
| 💸 **Finanças** | Receitas e despesas por mês, limites por categoria, visão do ano e caixinhas de economia |
| 📖 **Livros, filmes e viagens** | Listas em colunas (quero / em andamento / concluído), com desafio de leitura |
| 🌈 **Lista da vida** | Sonhos e experiências para realizar um dia |
| 📔 **Diário** | Registros com humor e gratidão, e um mapa de humor do ano inteiro |
| ⚙️ **Configurações** | Nome, palavra e visão do ano, tema, áreas, backup e importação |

## 🍑 Meu Treino (app de academia)

Um app separado, na pasta `treino/`, que também se instala no celular e funciona offline.

| Aba | O que faz |
|---|---|
| 🏠 **Hoje** | Treino do dia, semana de treinos, calorias, proteína, água, sono e atividades |
| 🏋️‍♀️ **Treinar** | Ficha com 5 treinos (2 superiores, 3 inferiores, glúteo em todos os de inferiores). Durante o treino: peso e repetições por série, o que você fez da última vez, aviso ⬆️ para subir a carga e cronômetro de descanso |
| 📔 **Diário** | Comida (calorias e macros por refeição, metas, água), sono (horários, qualidade, gráfico de 14 noites) e atividades extras |
| 📈 **Evolução** | Relatório do mês: treinos e frequência, volume, tempo ativo, sono, calorias e proteína médias, curva de carga por exercício, recordes, calendário, volume por semana, peso e medidas |
| ☰ **Mais** | Histórico de treinos, orientações, metas, tema e backup |

- **Com a pasta do projeto ou publicado:** abra `treino/index.html` (no GitHub Pages: `https://<seu-usuario>.github.io/meuano/treino/`).
- **Arquivo único:** `meutreino.html`. Depois de mudar algo em `treino/`, rode `python3 ferramentas/gerar-treino-arquivo-unico.py` (com `--fragmento SAIDA` para gerar a versão de artefato).
- Os dados ficam em `localStorage` (chave `meutreino:dados`); aberto como artefato do Claude, também ficam guardados na conta. Publicado no mesmo endereço, o app usa as mesmas cores do Meu Ano 2027.

## Como usar

Não precisa instalar nada: é HTML, CSS e JavaScript puro.

- **Mais fácil:** baixe o arquivo `meuano-2027.html` (tudo em um arquivo só) e abra no navegador, no computador ou no celular.
- **No computador, com a pasta do projeto:** abra o arquivo `index.html` no navegador.
- **Publicado na internet (GitHub Pages):** no GitHub, vá em *Settings → Pages*, escolha a branch e a pasta `/ (root)` e salve. O site fica em `https://<seu-usuario>.github.io/meuano/`.
- **Como app no celular:** abra `https://laurentinoanabia.github.io/meuano/` e instale. No iPhone (Safari), toque em Compartilhar e depois em “Adicionar à Tela de Início”. No Android (Chrome), toque no menu ⋮ e depois em “Instalar app”. O app abre em tela cheia, tem ícone próprio, funciona offline e tem um atalho direto para a Agenda.

## Seus dados

Tudo fica salvo **apenas no navegador** (localStorage), então nada vai para nenhum servidor.

- Use **Configurações → Exportar backup** com frequência. Se o arquivo não baixar, o backup aparece como texto para copiar. O site lembra você quando passar de 30 dias sem backup.
- Para levar os dados para outro aparelho, exporte em um e use **Importar backup** no outro (escolhendo o arquivo ou colando o texto).
- Limpar os dados do navegador apaga as informações, por isso o backup é importante.

## Estrutura

```
index.html            página única
css/styles.css        estilos e temas (lilás / rosa, claro / escuro)
js/core.js            dados, armazenamento e regras
js/ui.js              modais, formulários e gráficos
js/views.js           início, áreas, metas, hábitos, feitos, revisões e retrospectiva
js/views-extras.js    finanças, listas, lista da vida, diário e configurações
js/faculdade.js       faculdade: disciplinas, horários, avaliações, notas, faltas, CRA e importação do SIGAA
js/acoes.js           Sala de Ações: carteira do Setor Básico, boletins, rotina, notícias e estudos
js/app.js             navegação, ações e formulários
sw.js                 funcionamento offline
manifest.webmanifest  instalação como app (nome, ícones, atalhos)
apple-touch-icon.png, icon-192.png, icon-512.png   ícones do app
meuano-2027.html      versão em arquivo único (gerada)
ferramentas/gerar-arquivo-unico.py   gera o meuano-2027.html
```

Depois de mudar qualquer arquivo, rode `python3 ferramentas/gerar-arquivo-unico.py` para atualizar o `meuano-2027.html`.
