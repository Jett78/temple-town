# Load environment variables based on target
# - Local default: .env
# - Staging targets: .env.staging
# - Production targets: .env.prod
ENV_FILE := .env
ifneq (,$(filter deploy-staging migrate-staging seed-staging,$(MAKECMDGOALS)))
	ENV_FILE := .env.staging
endif
ifneq (,$(filter push-prod migrate-prod seed-prod,$(MAKECMDGOALS)))
	ENV_FILE := .env.prod
endif

ifneq (,$(wildcard ./$(ENV_FILE)))
	include $(ENV_FILE)
	export
endif

# --- Configuration Variables ---

# Separate image names for staging and production
STAGING_IMAGE_NAME := templetown-backend-staging
PROD_IMAGE_NAME := templetown-backend-prod
MIGRATOR_IMAGE_NAME := templetown-migrator

STAGING_IMAGE_REPO := $(REGISTRY_HOST)/$(STAGING_IMAGE_NAME)
PROD_IMAGE_REPO := $(REGISTRY_HOST)/$(PROD_IMAGE_NAME)
MIGRATOR_IMAGE_REPO := $(REGISTRY_HOST)/$(MIGRATOR_IMAGE_NAME)

# Pull tags used by Dokploy services
STAGING_PULL_TAG := staging
PROD_PULL_TAG := production

# Git and Version
GIT_SHA ?= $(shell git rev-parse --short HEAD)
VERSION ?= $(shell cat VERSION 2>/dev/null || echo "0.0.0")

# Cache control: set NO_CACHE=true to rebuild without cache
NO_CACHE ?= false
CACHE_FLAG := $(if $(filter true,$(NO_CACHE)),--no-cache,)

# Validate required variables (scoped to relevant targets)
ifneq (,$(filter deploy-staging,$(MAKECMDGOALS)))
ifeq ($(DOKPLOY_UUID),)
    $(error DOKPLOY_UUID is not set. Export it in your shell or set it in $(ENV_FILE))
endif
ifeq ($(DOKPLOY_BASE_URL),)
    $(error DOKPLOY_BASE_URL is not set. Export it in your shell or set it in $(ENV_FILE))
endif
endif

.PHONY: version login buildx_setup buildx_prune clean deploy-staging push-prod bump-version migrate-staging migrate-prod seed-staging seed-prod

## Show current version and commit info
version:
	@echo "📦 Current Version: $(VERSION)"
	@echo "🔖 Git SHA: $(GIT_SHA)"

## Prompt user to bump version (interactive)
bump-version:
	@echo "📝 Current version: $(VERSION)"
	@read -p "Enter new version (e.g. 1.0.1): " NEW_VERSION; \
	if [ -z "$$NEW_VERSION" ]; then \
		echo "❌ No version entered. Aborting."; exit 1; \
	fi; \
	echo "$$NEW_VERSION" > VERSION; \
	echo "✅ Updated version to $$NEW_VERSION"

## Setup buildx builder (multi-arch)
buildx_setup:
	@echo "🛠️ Setting up Docker Buildx..."
	-docker buildx stop mybuilder 2>/dev/null || true
	-docker buildx rm mybuilder 2>/dev/null || true
	docker buildx create --name mybuilder --use
	docker buildx inspect --bootstrap

## Login to Docker Registry
login:
	@echo "🔐 Logging into Docker Registry ($(REGISTRY_HOST))..."
	@if [ -z "$$REGISTRY_PASSWORD" ]; then \
		echo "❌ REGISTRY_PASSWORD not set."; exit 1; \
	fi
	echo "$$REGISTRY_PASSWORD" | docker login $(REGISTRY_HOST) -u $(REGISTRY_USER) --password-stdin

## Clean temporary images
clean:
	@echo "🧹 Cleaning up local Docker images..."
	-docker buildx stop mybuilder 2>/dev/null || true
	-docker rmi $(STAGING_IMAGE_REPO):build-$(GIT_SHA) 2>/dev/null || true
	-docker rmi $(PROD_IMAGE_REPO):build-$(GIT_SHA) 2>/dev/null || true

## Prune buildx cache to prevent layer lock contention
buildx_prune:
	@echo "🧹 Pruning buildx cache..."
	docker buildx prune -f 2>/dev/null || true

# -----------------------------------------------
# 🧪 STAGING DEPLOYMENT
# -----------------------------------------------

.PHONY: deploy-staging
deploy-staging: login buildx_setup buildx_prune
	@if [ -z "$$DOKPLOY_API_TOKEN" ]; then \
		echo "❌ DOKPLOY_API_TOKEN is not set."; exit 1; \
	fi
	@echo "📦 Building staging image locally: $(STAGING_IMAGE_REPO):latest"
	cd ../.. && docker buildx build \
		--platform linux/amd64 \
		--provenance=false \
		--sbom=false \
		$(CACHE_FLAG) \
		--target production \
		-f apps/api/Dockerfile \
		-t $(STAGING_IMAGE_REPO):latest \
		--cache-from type=local,src=/tmp/.buildx-cache-staging \
		--cache-to type=local,dest=/tmp/.buildx-cache-staging,mode=max \
		--load \
		.
	@echo "⬆️ Pushing staging image with retry: $(STAGING_IMAGE_REPO):latest"
	@for i in 1 2 3 4 5; do \
		echo "  🔄 Push attempt $$i/5..."; \
		docker push $(STAGING_IMAGE_REPO):latest && break || { \
				if [ $$i -eq 5 ]; then \
					echo "  ❌ All push attempts failed"; \
					exit 1; \
				fi; \
				echo "  ⚠️ Push attempt $$i failed, retrying in 30s..."; \
				sleep 30; \
			}; \
	done
	@echo "🚀 Triggering Dokploy staging deployment..."
	curl -s -X POST \
	  -H "Authorization: Bearer $$DOKPLOY_API_TOKEN" \
	  "$(DOKPLOY_BASE_URL)/api/v1/deploy?uuid=$(DOKPLOY_UUID)&force=false" \
	  && echo "\n✅ Staging deployment triggered successfully!"

# -----------------------------------------------
# 🚀 PRODUCTION BUILD & PUSH
# -----------------------------------------------

.PHONY: push-prod
push-prod: login buildx_setup buildx_prune
	@echo "📦 Building production image locally: $(PROD_IMAGE_REPO):latest"
	cd ../.. && docker buildx build \
		--platform linux/amd64 \
		--provenance=false \
		--sbom=false \
		$(CACHE_FLAG) \
		--target production \
		-f apps/api/Dockerfile \
		-t $(PROD_IMAGE_REPO):latest \
		--cache-from type=local,src=/tmp/.buildx-cache-prod \
		--cache-to type=local,dest=/tmp/.buildx-cache-prod,mode=max \
		--load \
		.
	@echo "⬆️ Pushing production image with retry: $(PROD_IMAGE_REPO):latest"
	@for i in 1 2 3 4 5; do \
		echo "  🔄 Push attempt $$i/5..."; \
		docker push $(PROD_IMAGE_REPO):latest && break || { \
				if [ $$i -eq 5 ]; then \
					echo "  ❌ All push attempts failed"; \
					exit 1; \
				fi; \
				echo "  ⚠️ Push attempt $$i failed, retrying in 30s..."; \
				sleep 30; \
			}; \
	done
	@echo "✅ Production image pushed successfully. Deploy manually via Dokploy."

## -----------------------------------------------
## 🗃️ DRIZZLE MIGRATIONS (Remote)
## -----------------------------------------------

## Build migrator image locally (for running migrations)
.PHONY: _build-migrator-staging _build-migrator-prod
_build-migrator-staging:
	@echo "📦 Building migrator image (staging)..."
	cd ../.. && docker build \
		--target migrator \
		-f apps/api/Dockerfile \
		-t $(MIGRATOR_IMAGE_REPO):staging \
		.

_build-migrator-prod:
	@echo "📦 Building migrator image (production)..."
	cd ../.. && docker build \
		--target migrator \
		-f apps/api/Dockerfile \
		-t $(MIGRATOR_IMAGE_REPO):production \
		.

## Run migrations against STAGING database
.PHONY: migrate-staging
migrate-staging: _build-migrator-staging
	@if [ -z "$$DATABASE_URL" ]; then \
		echo "❌ DATABASE_URL is not set in $(ENV_FILE)."; exit 1; \
	fi
	@echo "🚀 Running Drizzle migrations on staging..."
	docker run --rm \
		-e DATABASE_URL=$(DATABASE_URL) \
		$(MIGRATOR_IMAGE_REPO):staging

## Run migrations against PRODUCTION database
.PHONY: migrate-prod
migrate-prod: _build-migrator-prod
	@if [ -z "$$DATABASE_URL" ]; then \
		echo "❌ DATABASE_URL is not set in $(ENV_FILE)."; exit 1; \
	fi
	@echo "🚀 Running Drizzle migrations on production..."
	docker run --rm \
		-e DATABASE_URL=$(DATABASE_URL) \
		$(MIGRATOR_IMAGE_REPO):production

## -----------------------------------------------
## 🌱 SEEDING (Remote)
## -----------------------------------------------

## Seed STAGING database
.PHONY: seed-staging
seed-staging: _build-migrator-staging
	@if [ -z "$$DATABASE_URL" ]; then \
		echo "❌ DATABASE_URL is not set in $(ENV_FILE)."; exit 1; \
	fi
	@echo "🌱 Seeding staging database..."
	docker run --rm \
		-e DATABASE_URL=$(DATABASE_URL) \
		--entrypoint npx \
		$(MIGRATOR_IMAGE_REPO):staging \
		ts-node -r tsconfig-paths/register src/db/seed.ts

## Seed PRODUCTION database
.PHONY: seed-prod
seed-prod: _build-migrator-prod
	@if [ -z "$$DATABASE_URL" ]; then \
		echo "❌ DATABASE_URL is not set in $(ENV_FILE)."; exit 1; \
	fi
	@echo "🌱 Seeding production database..."
	docker run --rm \
		-e DATABASE_URL=$(DATABASE_URL) \
		--entrypoint npx \
		$(MIGRATOR_IMAGE_REPO):production \
		ts-node -r tsconfig-paths/register src/db/seed.ts
