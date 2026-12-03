# 🃏 Poker Plain

Planning poker para estimar em story points as histórias da sprint, em tempo real, com o estado compartilhado entre todos os participantes da sala.

- Aplicação estática publicada no **GitHub Pages**
- Estado em tempo real no **Firebase Realtime Database**, com login anônimo
- Papéis: **Dev**, **QA** e **Scrum Master**; cada participante informa o nome

## Como funciona

| Quem | O que pode fazer |
|---|---|
| **Scrum Master** | Facilita: adiciona, ordena e exclui histórias, escolhe a história em votação, revela os votos, abre nova votação, registra a estimativa final e remove participantes. Não vota, a menos que a opção *"Scrum Master também vota"* esteja ligada. |
| **Dev / QA** | Votam juntos na mesma escala. |
| **Sem SM na sala** | Qualquer participante online ganha os controles de facilitação, para a sessão não travar. |

- **Escala:** Fibonacci modificada `0, ½, 1, 2, 3, 5, 8, 13, 20, 40, ?, ☕`.
- **Antes de revelar**, cada um aparece como *votou* ou *pensando…*, sem o valor. O voto pode mudar até a revelação. O botão "Revelar" pulsa quando todos votaram.
- **Depois de revelar**, a tela mostra a distribuição, a média e a mediana (`?` e `☕` ficam de fora), um aviso de **consenso** e um aviso de **divergência alta** quando o maior e o menor voto estão a mais de 2 posições na escala, com o nome de quem votou cada um. A estimativa final vem pré-selecionada com a carta mais próxima da mediana.
- **Histórias** podem ser adicionadas uma a uma (chave, título, link, descrição) ou coladas em lote, uma por linha. Uma linha como `PROJ-123 Título` vira a chave `PROJ-123`.
- **Exportação:** CSV (abre no Excel com acentos) ou Markdown para colar no Slack ou Teams. Só a estimativa final de cada história é guardada, sem os votos individuais.
- **Identidade:** nome e papel ficam no navegador. Dar F5 ou perder a conexão não cria um participante duplicado. Quem fecha a aba sai da lista automaticamente.
- **Sala:** código curto, como `K7P-Q2X`. Compartilhe o link (`…/#/sala/K7P-Q2X`) ou o código.

## Configuração do Firebase (uma vez)

1. Crie um projeto em <https://console.firebase.google.com> (o plano gratuito Spark é suficiente).
2. **Authentication → Método de login →** ative **Anônimo**.
3. **Realtime Database → Criar banco de dados** (em qualquer região, no modo bloqueado).
4. **Realtime Database → Regras:** cole o conteúdo de [`database.rules.json`](database.rules.json) e clique em **Publicar**.
   Ou, com a CLI: `npx firebase deploy --only database --project <seu-projeto>`.
5. **Configurações do projeto → Seus apps →** adicione um **App da Web** e copie o objeto `firebaseConfig` para [`src/firebase-config.ts`](src/firebase-config.ts), substituindo os `COLE_AQUI`.
   Esses valores não são segredos: a proteção vem das regras do banco.
6. **Authentication → Configurações → Domínios autorizados:** adicione o domínio onde o app roda, como `<seu-usuario>.github.io` ou o seu domínio próprio (por exemplo, `marksduarte.dev`).

Enquanto a configuração não for preenchida, o app mostra uma tela explicando o que falta.

## Publicação no GitHub Pages

1. No repositório: **Settings → Pages → Build and deployment → Source:** selecione **GitHub Actions**.
2. Todo push na `main` roda os testes, gera o build e publica (veja [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)).
3. O endereço fica em `https://<seu-usuario>.github.io/<nome-do-repo>/`. Se a sua conta usa domínio próprio no GitHub Pages, ele vira `https://<seu-dominio>/<nome-do-repo>/` (este projeto: <https://marksduarte.dev/planning-poker/>).

> Se o navegador tentar baixar `/src/main.tsx` e der 404, o Pages está publicando o código-fonte direto da branch, sem o build. Corrija em **Settings → Pages → Source → GitHub Actions**.

O build usa `base: './'` e rotas por hash. Por isso funciona com qualquer nome de repositório, e dar F5 dentro de uma sala nunca dá 404.

## Desenvolvimento

```bash
npm install
npm test              # testes da lógica (estatísticas, parser, permissões, exportação)
npm run dev           # usa o projeto Firebase configurado em src/firebase-config.ts
```

### Sem projeto Firebase: emulador local (requer Java)

```bash
npm run emulators     # terminal 1: Auth + Realtime Database com as regras do repositório
npm run dev:emulator  # terminal 2: app apontando para o emulador
```

Abra a sala em várias abas anônimas (ou navegadores diferentes) para simular os participantes.

## Estrutura

```
src/
  firebase-config.ts      ← sua configuração do Firebase
  lib/
    scale.ts              escala, estatísticas, sugestão e divergência
    parse.ts              "colar lista" → histórias
    permissions.ts        quem facilita / quem vota
    export.ts             CSV, Markdown e total de pontos
    firebase.ts           leitura e escrita da sala, presença
    useRoomState.ts       estado derivado da sala
  components/             Home, Room, Board, StoriesPanel, ProfileForm
database.rules.json       regras de segurança do Realtime Database
```

### Modelo de dados

```
rooms/{ID}
  meta:         { createdAt, smVotes }
  participants: { [uid]: { name, role: dev|qa|sm, joinedAt } }
  presence:     { [uid]: { [conexão]: true } }   ← removido no onDisconnect
  stories:      { [id]: { key?, title, link?, description?, order, status, estimate? } }
  current:      { storyId?, revealed }
  votes:        { [uid]: carta }                 ← limpo a cada nova votação
```

## Limitações conhecidas

- Os papéis e permissões de facilitação são aplicados na interface. As regras do banco garantem que só participantes da sala escrevem nela, que cada um grava apenas o próprio voto e que ninguém muda o voto depois da revelação. Elas **não** impedem um participante técnico de, pelo console, revelar ou editar histórias.
- Antes da revelação os votos ficam escondidos na tela, mas estão presentes nos dados enviados ao navegador.
- Salas antigas não são apagadas automaticamente (isso exigiria Cloud Functions, que pedem o plano pago). Apague-as pelo console do Firebase quando quiser.
