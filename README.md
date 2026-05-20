# POC Doppler / Infisical

Este repositório sobe uma stack local do Infisical e valida, com um app Node.js de teste, o consumo de secrets via Universal Auth.

## Arquitetura

```text
[app-test]
    |
    v
[Infisical (secrets-service)]
    |          \
    v           v
[PostgreSQL] [Redis]
(secrets-db) (secrets-cache)
```

- `app-test` autentica via Universal Auth e busca secrets do Infisical.
- `secrets-service` persiste dados no PostgreSQL e usa Redis como cache.
- Os dois Compose files compartilham a rede `secrets-network`.

---

## Estrutura

- `docker-compose.yml`: stack principal de secrets.
- `docker-compose.test.yml`: app cliente que consome secrets do Infisical.
- `app-test`: aplicação TypeScript usada para validar a integração.
- `scripts/stack-local-init.sh`: inicialização local de pastas e secrets.
- `scripts/generate-app-test-image.sh`: build manual da imagem do `app-test`.

Serviços da stack principal:

- `secrets-service`: Infisical em `http://localhost:8080`.
- `secrets-database`: PostgreSQL usado pelo Infisical.
- `secrets-cache`: Redis usado pelo Infisical.
- `secrets-network`: rede Docker compartilhada pela stack principal e pelo app de teste.

---

## Pré-requisitos

- Docker Desktop ou Docker Engine com Docker Compose.
- Bash para executar os scripts em `scripts/`.
- Node.js/npm apenas se você quiser rodar ou validar o `app-test` fora do Docker.

---

## Inicialização local

Execute o script antes de subir a stack pela primeira vez:

```bash
bash scripts/stack-local-init.sh
```

O script cria:

- `data/postgres`
- `data/redis`
- `secrets`

**Gerados automaticamente pelo script:**

- `secrets/ENCRYPTION_KEY.txt`
- `secrets/AUTH_SECRET.txt`
- `secrets/POSTGRES_DB.txt`
- `secrets/POSTGRES_USERNAME.txt`
- `secrets/POSTGRES_PASSWORD.txt`
- `secrets/REDIS_PASSWORD.txt`

**Preenchidos manualmente após configurar o Infisical:**

- `secrets/CLIENT_ID.txt`
- `secrets/CLIENT_SECRET.txt`
- `secrets/PROJECT_ID.txt`

O script não sobrescreve arquivos de secret já preenchidos.

---

## Subir a stack principal

```bash
docker compose up -d
```

Verifique os serviços:

```bash
docker compose ps
docker compose logs secrets-service --tail=120
```

O Infisical deve ficar disponível em:

```text
http://localhost:8080
```

---

## Configurar o Infisical para o app-test

Depois que o Infisical estiver rodando, acesse `http://localhost:8080` e conclua o setup inicial da organização.

1. Crie um projeto para a POC.

2. Crie ou use o ambiente `prod`.

   O `app-test` roda com `NODE_ENV=production`, definido no `docker-compose.test.yml`. No código, `production` é mapeado para o ambiente Infisical `prod`. Caso queira testar com outro ambiente, ajuste o valor de `NODE_ENV` no Compose e crie o ambiente correspondente no Infisical antes de subir o `app-test`.

3. Cadastre o secret esperado pelo app:

```text
POSTGRES_PASSWORD=<valor de teste>
```

4. Crie uma Machine Identity para o projeto.

   Caminho recomendado no Infisical: Project > Access Control > Machine Identities.

5. Configure Universal Auth nessa identidade.

   Gere um Client Secret e copie:

```text
Client ID
Client Secret
```

6. Garanta que a identidade tem permissão de leitura no projeto/ambiente onde está o secret.

7. Copie os valores para os arquivos locais:

```text
secrets/CLIENT_ID.txt
secrets/CLIENT_SECRET.txt
secrets/PROJECT_ID.txt
```

O `PROJECT_ID` é o ID do projeto/workspace no Infisical. Ele é usado pelo `app-test` como `workspaceId` na chamada de busca de secrets.

---

## Rodar o app-test

Com a stack principal de pé e os três arquivos acima preenchidos:

```bash
docker compose -f docker-compose.test.yml up -d --build
```

Verifique os logs:

```bash
docker compose -f docker-compose.test.yml logs secret-app-test --tail=120
```

Sucesso esperado:

```text
Configurações e segredos validados.
Application started successfully
Environment: production
Postgres Password: <valor vindo do Infisical>
```

O container do `app-test` pode finalizar com `Exited (0)`. Isso é esperado: ele carrega as configurações, imprime o banner e termina. Ele não mantém um servidor HTTP ativo.

---

## Validação local do app-test

Dentro de `app-test`:

```bash
npm install
npm run typecheck
npm run build
```

---

## Build manual da imagem do app-test

```bash
bash scripts/generate-app-test-image.sh
```

Variáveis aceitas pelo script:

```bash
IMAGE_TAG=poc-doppler/secret-app-test:local
PULL=false
NO_CACHE=true
```

---

## Observações de segurança

- A pasta `secrets/` está no `.gitignore` e não deve ser versionada.
- Preserve `secrets/ENCRYPTION_KEY.txt`. Trocar essa chave depois de ter dados reais no Infisical pode impedir a leitura de dados criptografados.
- Os valores default do script são para desenvolvimento local.
- Substitua `CLIENT_ID.txt`, `CLIENT_SECRET.txt` e `PROJECT_ID.txt` pelos valores reais criados no Infisical antes de rodar o `app-test`.

---

## Referências oficiais

- [Infisical - Environment Variables](https://infisical.com/docs/self-hosting/configuration/envars)
- [Infisical - Machine Identities](https://infisical.com/docs/documentation/platform/identities/machine-identities)
- [Infisical - Universal Auth](https://infisical.com/docs/documentation/platform/identities/universal-auth)
- [Infisical - API Authentication](https://infisical.com/docs/api-reference/overview/authentication)