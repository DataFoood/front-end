# Decisões

Registro append-only. Mais recente no topo. Cada entrada: o que, por quê e
o que foi descartado.

## 2026-12-01 — proposta de planos para a apresentação

`/planos` é público e apresenta User PRO (R$ 19,90/mês por pessoa), Restaurante
PRO (R$ 39,90/mês por estabelecimento) e Restaurante Ultra (R$ 59,90/mês por
estabelecimento). Valores e benefícios ficam em `lib/plans.ts`; `/pro` usa o
mesmo preço de referência e mantém o total da simulação em R$ 0,00.

O User PRO se concentra na conversa personalizada com contexto autorizado.
Para restaurante, a proposta do PRO é 30 campanhas/mês, até uma publicação/dia,
agendamento e métricas de 7/30 dias. O Ultra inclui o PRO, sobe para 90
campanhas/mês e até três publicações/dia e acrescenta 90 dias de histórico,
comparação, análise por campanha, resgates confirmados e CSV. Esses recursos
já existem na demonstração, mas a divisão comercial de acesso e as cotas
mensais **não são aplicadas pelo backend** nesta entrega.

Escolher campanhas limitadas evita vender envio ilimitado e preserva o limite
de frequência por cliente e seu consentimento. Uma campanha pode usar vários
canais; WhatsApp continua sendo compartilhamento manual. Não se confunde
interesse/clique com venda nem se apresenta comparação sem histórico suficiente.

`/painel?aba=planos` permite comparar e confirmar uma escolha demonstrativa,
sem POST/PATCH nem mudança no plano da conta, restaurante ou limite de envio.
A escolha fica na URL, é limpa ao trocar de restaurante e só usa unidades da
listagem do dono. Conta sem estabelecimento também vê os planos e recebe o
atalho de cadastro. A página identifica a prévia comercial antes da seleção.

Planos entram no menu e no rodapé. A navegação compacta dos usuários comuns
vai até 1024 px para acomodar o link; a administrativa mantém 1280 px.

## 2026-11-30 — pagamento simulado e descoberta de promoções

`/pro`, acessível pelo bloco do plano no perfil, apresenta Pix/cartão fictícios
e total de demonstração R$ 0,00. A emissão depende de uma flag no backend e só
acontece por clique. O cupom é emitido pelo servidor, vinculado à conta e válido
por 24 horas; o usuário pode copiar ou resgatar na própria página. A sessão só
muda depois do resgate confirmado. Não coleta dados financeiros e não publica
o cupom global da apresentação no bundle.

O chat aceita `has_promotion` e apresenta as ofertas retornadas pela API nas
prévias e nos cards. O backend compartilha a regra da vitrine pública: promoções
enviadas/parciais dentro da validade. A abertura da seleção consulta novamente
a validade, preservando o filtro da conversa.

## 2026-11-29 — cartas na home e edição administrativa do catálogo

O bloco “Deu vontade?” mantém três cartas montadas; a primeira sai para a
direita e volta atrás enquanto a próxima avança. Troca automática somente
quando visível, com a aba ativa e sem foco/hover. A preferência por movimento
reduzido é observada também quando muda com a página aberta; nessa condição,
a troca é manual, sem deslocamento animado. Clique e teclado usam o mesmo fluxo.

O admin filtra restaurantes sem foto e abre um editor por ID, reaproveitando
os formulários de informações, fotos, endereço, horários e cardápio. A exclusão
do restaurante permanece na gestão com o aviso sobre campanhas. O backend
preserva revisões administrativas nas próximas cargas. Há suporte a horários
brutos completos, unidades e telefones adicionais publicados pelas fontes.

## 2026-11-28 — gestão administrativa

`/administracao` usa a capacidade `is_staff` do perfil próprio, além da
verificação obrigatória no servidor. Não usa apenas `role=admin`. A tela
mantém aba, busca e filtro do dono na URL, reaproveita `usePaginated` e exige
`useConfirm` para remover. O aviso de encerramento informa que os restaurantes
e campanhas vinculados também saem do catálogo. Erros preservam os registros
na lista para nova tentativa. A navegação administrativa usa menu compacto
até 1280 px para acomodar o link adicional.

## 2026-11-28 — rolagem, escolha e apresentação dos dados

A home usa `ScrollOpening` para abrir as fotos conforme a rolagem, nos dois
sentidos, com proteção explícita para redução de movimento. A rolagem continua
nativa. O `template` identifica as páginas para que o conteúdo curto ocupe a
janela e mantenha o rodapé embaixo.

A ajuda sobre os gostos é um diálogo nativo com foco, Escape e bloqueio de
rolagem. O plano PRO aparece na conta e no acesso à ajuda. O chat mostra até
três prévias compactas, independentemente da preferência de modo escolha.
Os cards completos continuam carregados sob demanda na rota da conversa.

O diálogo de recomendações ocupa a janela inteira. A decisão aguarda salvar
o favorito antes de animar a saída e avança somente no fim dessa animação.
Uma falha conserva o card para nova tentativa. Setas de fotos, teclado e
gesto de escolha são independentes, e reabrir preserva o progresso.

O detalhe aproveita horários e atendimento publicados pelas fontes, mostra
créditos de imagens e expõe cardápio externo mesmo sem pratos cadastrados.
O formulário mantém cozinha, ambiente e preço, com limites de 3/2/1 opções.
Classificações operacionais antigas permanecem no backend para compatibilidade.

Validação: cenários de chat em 320/390/1440 px, cupom em 390/1440 px e home/
rodapé em 390/1440 px. Os cenários de navegador controlam respostas da API;
a gravação, os filtros e o catálogo real também são verificados no backend.

## 2026-11-23 — linguagem visual e movimento

**Motion for React com provider compartilhado.** `LazyMotion` carrega um único
conjunto de funcionalidades; `m` mantém os componentes menores. As animações
respondem à navegação e às ações, com `reducedMotion="user"` e proteção CSS
equivalente. Transições de rota usam apenas opacidade para não afetar elementos
fixos. Não foi adicionado um motor de rolagem, preservando a rolagem nativa.

**Fotos e fontes institucionais locais.** A home usa fotografias WebP e
Playfair Display/DM Sans locais. Fotos do catálogo permanecem vinculadas aos
dados da API, com ilustrações identificadas quando não há foto cadastrada.

**Momento preservado no login.** A home encaminha `?q=` à busca inteligente;
o guarda de autenticação mantém a query em `?next=` e o chat executa a busca
inicial uma vez. A galeria de restaurantes usa dialog nativo e teclado.

## 2026-10-21 — sessão em cookie, paginação padrão, caixa de frase

**Sessão em cookies HttpOnly, não em `localStorage`.** Token no
`localStorage` é lido por qualquer XSS. Agora o back grava os cookies e
tira os tokens do corpo (inclusive do refresh); o front só roda o refresh.
Proteção CSRF pelo cabeçalho `X-Requested-With` (exige preflight; o CORS só
libera o front). Descartado: BFF no Next (rota `/api` do Next guardando os
tokens) — o app é todo client-side e o deploy ficaria com mais uma peça;
e cookie não-HttpOnly com o token — não resolve o XSS.

**Refresh coordenado entre abas com Web Locks.** As abas dividem os cookies;
sem a trava, duas renovando juntas mandavam o mesmo refresh rotacionado e a
segunda derrubava a sessão. Quem pega a trava logo depois de outra aba ter
renovado não renova de novo.

**Marcador `datafood.session` no `localStorage`.** O JS não sabe se existe
cookie HttpOnly; sem o marcador, todo visitante faria `/me` + refresh à toa
ao abrir o site. Ele não carrega nada sensível.

**Conversas do chat na conta (`/api/chats/`).** No `localStorage` elas não
seguiam a pessoa e sobreviviam ao encerramento da conta. A cópia antiga é
importada uma vez (deduplicada — o efeito roda 2× no StrictMode) e apagada.

**`usePaginated` para toda lista.** Um hook só, chaveado pela consulta, com
`<LoadMore>` padrão. Avaliações saíram do detalhe do restaurante
(`has_reviewed` no lugar) e viraram lista paginada.

**Caixa de frase em vez de tudo minúsculo.** Leitura mais fácil e nomes
próprios (restaurantes, WhatsApp, LGPD) com a grafia certa. Regras em
[estilizacao.md](estilizacao.md#voz).

## 2026-10-20 — revisão geral

**`safeNext` resolve a URL em vez de checar prefixo.** `/\evil.com` passava
por "começa com `/` e não com `//`", mas o navegador trata `\` como `/` e
o login redirecionava para outro site. Agora `new URL(next, base)` e só
aceita a mesma origem. Descartado: lista de rotas permitidas — quebraria
`?next=` para qualquer página nova.

**"carregar mais" só anexa se o filtro não mudou.** A resposta da página 2
chegando depois de trocar o filtro sobrescrevia a lista nova e a tela
ficava carregando para sempre.

## 2026-10-20 — promoções por mensageiros

**WhatsApp por link, não por API.** O painel gera `wa.me/?text=…` e o dono
dispara pela própria lista de transmissão/grupo/status. A Cloud API exige
conta Meta Business, templates aprovados e cobra por conversa; e mandar
para o número de cada cliente vazaria telefones para o dono. Telegram e
e-mail, que têm envio automático grátis, saem pelo back.

**Telegram vinculado por deep link + botão "confirme aqui".** O back devolve
`t.me/<bot>?start=<token>`; mostramos como link (não `window.open` após o
`await`, que bloqueador de pop-up barra) e a pessoa volta e recarrega o
estado. Descartado: polling automático do status — o vínculo é raro e o
long polling do back já tem atraso de até 10 s.

**Descadastro só com clique.** A página `/promocoes/descadastrar` não chama a
API ao carregar: leitores de link dos provedores de e-mail abrem a URL
sozinhos e descadastrariam a pessoa.

**Aba de promoções acompanha o envio por polling (3 s) só enquanto há uma
promoção `enviando`.** O envio roda no worker; sem isso o dono veria
"enviando" até recarregar.

**`formatDate` lê `AAAA-MM-DD` no fuso local.** `new Date('2026-10-20')` é
meia-noite UTC — no Brasil aparecia o dia anterior (gráfico do painel e
validade das promoções).

## 2026-09-28 — rodada de testes finais

**Favoritos via store + `useSyncExternalStore` dentro do context.**
Favoritar re-renderizava todos os consumidores do context (todos os botões
da tela). O context passou a carregar um store estável e cada componente
assina a fatia que lê (`useIsFavorite(id)`, `useFavoritesCount()`).
Descartado: dividir em dois contexts (estado/ações) — o `FavoriteButton`
precisa do estado, então continuaria re-renderizando todos; e adotar
Zustand/Jotai — uma dependência para um único caso.

**React Compiler continua desligado.** O lint já aplica as regras do
compiler, então o código está pronto para ele. Ligar exige
`babel-plugin-react-compiler` (ou o port Rust experimental do Turbopack) e
deixa o build mais lento; com os ajustes manuais (inputs isolados, memo nos
cards, favoritos por seletor) os cenários medidos já não têm render em
cascata. Reavaliar quando o port Rust sair do experimental.

**Inputs com estado próprio** (`SearchBox`, `Composer`). Digitar
re-renderizava a lista/histórico inteiro a cada tecla.

**Cores só por token.** ~250 usos de `text-[#999]` e afins viraram tokens
no `@theme` com os mesmos valores (screenshots antes/depois idênticos pixel
a pixel). Novo valor de cor = novo token.

**Troca de senha mantém a sessão atual.** O back passou a revogar todos os
refresh tokens na troca de senha e devolver um par novo; o front guarda esse
par. Sem isso, a própria aba cairia no próximo refresh.

**Sessão resiliente.** Restauração só descarta tokens em 401/403 (API fora
do ar não desloga); logout numa aba reflete nas outras (`storage`); refresh
concorrente entre abas reaproveita o par que a outra aba acabou de gravar.

**Taxonomias com cache de módulo** (`lib/taxonomies.ts`). Dado estático do
seed; uma requisição por aba em vez de uma por visita.

**`typecheck` roda `next typegen` antes do `tsc`.** Num clone limpo o
`next-env.d.ts` (gitignored) não existe e o `tsc` falhava no import de SVG.

## 2026-09-24 — integração com a API

- Mocks removidos; todas as telas falam com a API Django.
- Tokens em `localStorage` (não cookie httpOnly): a API é outro domínio e
  usa Bearer; CSRF não se aplica. Risco aceito: XSS leria o token — mitigado
  por não renderizar HTML vindo da API e por URLs `javascript:` serem
  rejeitadas no back.
- Conversas do chat só no navegador (por usuário). O histórico no servidor
  existe apenas com consentimento LGPD e aparece no perfil.
- TypeScript 6 / ESLint 9: versões mais novas suportadas pelo
  `eslint-config-next` (ver README).
