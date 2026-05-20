#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
APP_DIR="$REPO_ROOT/app-test"

IMAGE_TAG="${IMAGE_TAG:-poc-doppler/secret-app-test:latest}"
DOCKERFILE="${DOCKERFILE:-$APP_DIR/dockerfile}"
PULL="${PULL:-true}"
NO_CACHE="${NO_CACHE:-false}"

if [ ! -f "$DOCKERFILE" ]; then
  echo "[erro] Dockerfile nao encontrado: $DOCKERFILE" >&2
  exit 1
fi

if [ ! -f "$APP_DIR/package.json" ]; then
  echo "[erro] Diretorio da aplicacao invalido: $APP_DIR" >&2
  exit 1
fi

BUILD_ARGS=(
  "build"
  "--rm"
  "-f" "$DOCKERFILE"
  "-t" "$IMAGE_TAG"
)

if [ "$PULL" = "true" ]; then
  BUILD_ARGS+=("--pull")
fi

if [ "$NO_CACHE" = "true" ]; then
  BUILD_ARGS+=("--no-cache")
fi

BUILD_ARGS+=("$APP_DIR")

echo "[app-test] Gerando imagem: $IMAGE_TAG"
echo "[app-test] Contexto: $APP_DIR"
echo "[app-test] Dockerfile: $DOCKERFILE"

docker "${BUILD_ARGS[@]}"

echo "[ok] Imagem criada: $IMAGE_TAG"
