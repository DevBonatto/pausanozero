# Pausa no Zero

Site do desafio e das cartas colecionáveis do [@pausanozero](https://instagram.com/pausanozero).

- `index.html` e `js/`: o site (estático, publicado pelo GitHub Pages).
- `js/game.js`, `js/audio.js`, `js/eps.js`: o mesmo motor e as mesmas cartas do estúdio dos vídeos.
- `js/api.js`: conversa com o servidor (Supabase). As regras que valem carta (3 tentativas por dia, tiragem, número da cópia, holo, XP) ficam no servidor.
- `js/config.js`: o endereço do servidor e a chave **pública** (publishable). A chave secreta nunca entra aqui.
- `supabase/schema.sql`: o banco. Rode no SQL Editor do Supabase. Pode rodar de novo, porque não apaga dados.
- `cards/`: as imagens das cartas.

Mudar o dia em que a coleção começa (SQL Editor):

```sql
select set_collection_start('ban', '2026-12-01 12:00:00-03');
```
