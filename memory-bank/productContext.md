# Product Context — Task Bar Monsters

## Por que existe

Jogos idle de "companhia" (TBH) provaram que há público para combate automático em
janela mínima durante o trabalho. TBM adiciona um diferencial: **monstros com genes
negociáveis** no Steam Market — quem compra um contrato re-treina do zero; quem farma
mantém vantagem em Covil + gear + conhecimento.

## Problemas que resolve

- Entretenimento passivo sem roubar atenção (janela taskbar, sem som por padrão).
- Progressão justa: poder vem de conta (não vendável) + treino (reseta no export) + genes.
- Loop infinito: prestígio (Ascensão) evita o "fim" após a campanha.

## Como deve funcionar (UX)

- **Zero fricção**: abrir o app → combate continua de onde parou + relatório offline.
- Painéis em overlay (Portal, Formação, Lab, Covil, Inventário, Monstros, Trade, Mailbox).
- Feedback unificado por **toasts** (sem `alert()`); nomes amigáveis em pt-BR; cores de
  raridade consistentes (common cinza → celestial ciano).
- Juice de combate visível mas discreto: floaters de dano/crit/loot, hit flash,
  banners de wave/stage clear, aura pulsante em bosses.
- Números formatados pt-BR (1.234.567).

## Tom visual

Paleta **Tokyo Night** (CSS variables em `apps/desktop/src/styles.css`), tipografia
mínima 10px, unidades como formas CSS coloridas por elemento (sprites virão depois).
