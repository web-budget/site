# site

Site público do [webBudget](https://webbudget.com.br), em HTML e CSS puros, sem etapa de build.

## Estrutura

Tudo o que vai ao ar fica em `public/`:

- `index.html` e as demais páginas;
- `styles.css`: tokens do Caderno verde (claro e escuro), fontes e estilos base;
- `theme.js`: botão de tema, com a escolha salva em `localStorage` (chave `webbudget.site.theme`);
- `consent.js`: aviso de cookies e carga do Google Analytics 4 só depois do consentimento, com a escolha salva em `localStorage` (chave `webbudget.site.consent`) e os eventos `video_play`, do vídeo da página inicial, e `demo_click`, dos links da demonstração;
- `home.js`: botão "Copiar e-mail" da página inicial;
- `galeria.js`: galeria de telas em abas e tela ampliada da página inicial;
- `assets/og-image.png`: imagem de compartilhamento (1200×630), gerada de `tools/og-image.html`;
- `assets/fonts/`: IBM Plex Sans e IBM Plex Mono em `woff2`, com a licença OFL;
- `img/telas/`: capturas da demonstração em WebP, nos temas claro e escuro;
- `media/`: o vídeo de apresentação da v4 (`webbudget-v4.mp4`) e a capa dele;
- `favicon.svg` e `apple-touch-icon.png`: a marca do webBudget.

O site só usa o Google Analytics 4 depois do consentimento de quem visita: o `consent.js` mostra o aviso, guarda a resposta e só então carrega o `gtag.js` do Google, com o ID de medição numa constante do próprio script. Fontes, marca e os demais scripts saem do próprio domínio. O que o site coleta e por quanto tempo está na Política de Privacidade (`privacidade.html`).

## Abrir localmente

Qualquer servidor estático servindo a pasta `public/` serve. Por exemplo:

```sh
python -m http.server 8000 --directory public
```

Depois é só abrir http://localhost:8000.

## Deploy

O workflow [`pages.yml`](.github/workflows/pages.yml) publica a pasta `public/` no GitHub Pages a cada push na `main`, uma vez por dia (para acompanhar uma release nova sem commit) e manualmente por `workflow_dispatch`. Em outras branches ele não roda.

Antes do upload, o workflow lê a última release normal do monorepo (`releases/latest`, que ignora as prereleases) e preenche nos HTML os elementos marcados com `data-release`: `version` (a tag), `date` (o dia da publicação, no fuso de São Paulo) e `notes` (o `href` das notas da release). O texto que fica no código é só o que aparece numa cópia local; ninguém edita a versão à mão. A busca acontece no deploy, nunca no navegador do visitante.

O domínio webbudget.com.br e o HTTPS obrigatório estão configurados nas configurações do Pages do repositório.

## Tokens e marca

Os tokens de cor, raio e tipografia vêm do `client/src/assets/theme.css` do monorepo do webBudget, com os mesmos nomes, e a marca vem de `client/src/assets/brand/mark.svg`. Mudanças no visual do app devem ser refletidas aqui.

## Licença

O código do site segue a licença do repositório ([LICENSE](LICENSE)). As fontes IBM Plex seguem a SIL Open Font License 1.1 (`public/assets/fonts/OFL.txt`).

## Imagem de compartilhamento

`public/assets/og-image.png` é gerada de `tools/og-image.html`, que usa os tokens e as fontes de `public/`. Para regerar, com o Chrome instalado:

```sh
chrome --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 --virtual-time-budget=3000 --screenshot=public/assets/og-image.png tools/og-image.html
```

## Capturas das telas

As imagens de `public/img/telas/` saem da demonstração em https://demo.webbudget.com.br, nos temas claro e escuro, pelo `tools/capturas.mjs`. Para regerar, com o Chrome instalado e o `ffmpeg` no `PATH`, rode `cd tools && npm install && node capturas.mjs` (o caminho do Chrome pode vir em `CHROME_PATH`).
