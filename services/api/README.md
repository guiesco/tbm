# Task Bar Monsters API

API mínima para auth Steam, sync de save, mailbox e validação de `geneSeed`.

## Endpoints

| Método | Path                  | Descrição                             |
| ------ | --------------------- | ------------------------------------- |
| `POST` | `/auth/steam`         | Troca ticket Steam por JWT sessão     |
| `GET`  | `/save`               | Retorna snapshot + hash esperado      |
| `PUT`  | `/save`               | Upload save; valida hash e progressão |
| `GET`  | `/mailbox`            | Lista entregas Steam pendentes        |
| `POST` | `/mailbox/claim`      | Claim item por `steamItemId`          |
| `POST` | `/contracts/export`   | Valida genes e registra export        |
| `POST` | `/contracts/activate` | Ativa contrato comprado; bind 24h     |
| `GET`  | `/health`             | Liveness                              |

## Auth Steam

```
POST /auth/steam
{ "ticket": "<Steam session ticket>" }

→ { "accessToken": "...", "steamId": "7656119...", "expiresIn": 3600 }
```

Backend chama `ISteamUserAuth/AuthenticateUserTicket` via Steam Web API (`publisher key`).

## Save sync

Save blob criptografado no cliente; servidor guarda:

```json
{
  "steamId": "...",
  "saveHash": "sha256...",
  "covilNodeCount": 12,
  "maxMonsterLevel": 45,
  "clearedStageCount": 28,
  "updatedAt": "ISO8601"
}
```

`PUT /save` rejeita saltos impossíveis (ex.: 0→197 covil nodes em 1 min).

## Mailbox

Polling ou webhook Steam Economy:

```
GET /mailbox?steamId=...
→ { "items": [{ "steamItemId", "itemdefId", "gamePayload", "deliveredAt" }] }
```

Cliente in-game faz refresh ~10s (paridade TBH).

## Export Contrato (genes-only)

```
POST /contracts/export
Authorization: Bearer ...
{
  "monsterInstanceId": "uuid",
  "geneSeed": "a1b2...",
  "speciesId": "bulwark",
  "rarity": "immortal",
  "innatePassives": ["thick_hide"],
  "traitRolls": { "attack": { "tier": 4, "value": 0.12 } },
  "exportGeneration": 2
}
```

Validações:

1. `geneSeed` existe em `drop_registry` ou `fusion_outputs`
2. `rarity >= immortal`
3. Conta não flaggada
4. Cooldown 24h desde `lastDeployedAt` respeitado no payload cliente

Resposta:

```json
{
  "ok": true,
  "contract": { "...MonsterContract" },
  "steamGrant": { "itemdefId": 106012, "dynamicAttributes": { ... } }
}
```

## geneSeed registry

Tabela `drop_registry(gene_seed, source, steam_id, created_at)` populada quando drop RNG rola no cliente e servidor confirma via `POST /drops/confirm` (opcional fase B).

## Executar local

```bash
cd services/api
npm install
cp .env.example .env
npm run dev
```

Porta padrão: `3888`.
