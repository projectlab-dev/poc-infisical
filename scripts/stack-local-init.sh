#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

DATA_DIR="$REPO_ROOT/data"
SECRETS_DIR="$REPO_ROOT/secrets"

POSTGRES_DIR="$DATA_DIR/postgres"
REDIS_DIR="$DATA_DIR/redis"

create_dir() {
  local path="$1"
  mkdir -p "$path"
  echo "[ok] Diretorio pronto: ${path#$REPO_ROOT/}"
}

random_hex_16() {
  if command -v openssl >/dev/null 2>&1; then
    openssl rand -hex 16
    return
  fi

  od -An -N16 -tx1 /dev/urandom | tr -d ' \n'
}

random_base64_32() {
  if command -v openssl >/dev/null 2>&1; then
    openssl rand -base64 32
    return
  fi

  head -c 32 /dev/urandom | base64 | tr -d '\n'
}

write_secret_if_missing() {
  local file="$1"
  local value="$2"
  local relative="${file#$REPO_ROOT/}"

  if [ -s "$file" ]; then
    echo "[skip] Secret ja existe: $relative"
    return
  fi

  printf "%s" "$value" > "$file"
  echo "[ok] Secret criado: $relative"
}

create_dir "$POSTGRES_DIR"
create_dir "$REDIS_DIR"
create_dir "$SECRETS_DIR"

write_secret_if_missing "$SECRETS_DIR/ENCRYPTION_KEY.txt" "$(random_hex_16)"
write_secret_if_missing "$SECRETS_DIR/AUTH_SECRET.txt" "$(random_base64_32)"
write_secret_if_missing "$SECRETS_DIR/POSTGRES_DB.txt" "infisical"
write_secret_if_missing "$SECRETS_DIR/POSTGRES_USERNAME.txt" "infisical"
write_secret_if_missing "$SECRETS_DIR/POSTGRES_PASSWORD.txt" "infisical"
write_secret_if_missing "$SECRETS_DIR/REDIS_PASSWORD.txt" "redis"

write_secret_if_missing "$SECRETS_DIR/CLIENT_ID.txt" "CHANGE_ME_INFISICAL_CLIENT_ID"
write_secret_if_missing "$SECRETS_DIR/CLIENT_SECRET.txt" "CHANGE_ME_INFISICAL_CLIENT_SECRET"
write_secret_if_missing "$SECRETS_DIR/PROJECT_ID.txt" "CHANGE_ME_INFISICAL_PROJECT_ID"

echo
echo "[ok] Inicializacao local concluida."
echo "     Proximo passo: docker compose up -d"
echo "     Depois configure o Infisical e atualize CLIENT_ID.txt, CLIENT_SECRET.txt e PROJECT_ID.txt."
