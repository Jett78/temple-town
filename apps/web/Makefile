# Load environment variables from .env file (if it exists)
# Environment variables take precedence over .env file values
# Select environment file based on target
ENV_FILE ?= .env

# Determine environment file based on requested goals (robust for multiple goals)
ifneq (,$(filter deploy-staging migrate-staging,$(MAKECMDGOALS)))
	ENV_FILE := .env.staging
endif
ifneq (,$(filter push-prod migrate-prod,$(MAKECMDGOALS)))
	# Prevent mixing staging and prod in one invocation
ifneq (,$(filter deploy-staging migrate-staging,$(MAKECMDGOALS)))
$(error Cannot combine staging and production targets in a single make invocation)
endif
	ENV_FILE := .env.prod
endif

# Load the selected env file if it exists
ifneq (,$(wildcard ./$(ENV_FILE)))
	include $(ENV_FILE)
	export
endif

# --- Configuration Variables ---

# Separate image names for staging and production
STAGING_IMAGE_NAME := templetown-frontend-staging
PROD_IMAGE_NAME := templetown-frontend-prod


STAGING_IMAGE_REPO := $(REGISTRY_HOST)/$(STAGING_IMAGE_NAME)
PROD_IMAGE_REPO := $(REGISTRY_HOST)/$(PROD_IMAGE_NAME)

# Pull tags used by Dokploy services
STAGING_PULL_TAG := staging
PROD_PULL_TAG := production

# Git and Version
GIT_SHA ?= $(shell git rev-parse --short HEAD)
VERSION ?= $(shell cat VERSION 2>/dev/null || echo "0.0.0")

# Cache control: set NO_CACHE=true to rebuild without cache
NO_CACHE ?= false
CACHE_FLAG := $(if $(filter true,$(NO_CACHE)),--no-cache,)

.PHONY: version login buildx_setup clean deploy-staging push-prod bump-version migrate-staging migrate-prod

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
	docker buildx use mybuilder 2>/dev/null || docker buildx create --name mybuilder --use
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

# -----------------------------------------------
# 🧪 STAGING DEPLOYMENT
# -----------------------------------------------

.PHONY: deploy-staging
deploy-staging: login buildx_setup
	@if [ -z "$$DOKPLOY_API_TOKEN" ]; then \
		echo "❌ DOKPLOY_API_TOKEN is not set."; exit 1; \
	fi
	@if [ -z "$$DOKPLOY_UUID" ]; then \
		echo "❌ DOKPLOY_UUID is not set."; exit 1; \
	fi
	@if [ -z "$$DOKPLOY_BASE_URL" ]; then \
		echo "❌ DOKPLOY_BASE_URL is not set."; exit 1; \
	fi
	@echo "📦 Building and pushing staging image: $(STAGING_IMAGE_REPO):latest"
	cd ../.. && docker buildx build \
		--platform linux/amd64 \
		--provenance=false \
		--sbom=false \
		$(CACHE_FLAG) \
		-f apps/web/Dockerfile \
		--build-arg NEXT_PUBLIC_API_URL=$(NEXT_PUBLIC_API_URL) \
		--build-arg NEXT_PUBLIC_FRONTEND_URL=$(NEXT_PUBLIC_FRONTEND_URL) \
		-t $(STAGING_IMAGE_REPO):latest \
		--load .; \
	docker push $(STAGING_IMAGE_REPO):latest; \
		echo "🚀 Triggering Dokploy staging deployment..."
		curl -s -X POST \
		  -H "Authorization: Bearer $$DOKPLOY_API_TOKEN" \
		  "$(DOKPLOY_BASE_URL)/api/v1/deploy?uuid=$(DOKPLOY_UUID)&force=false" \
		  && echo "\n✅ Staging deployment triggered successfully!"

# -----------------------------------------------
# 🚀 PRODUCTION BUILD & PUSH
# -----------------------------------------------

.PHONY: push-prod
push-prod: login buildx_setup
	@echo "📦 Building and pushing production image: $(PROD_IMAGE_REPO):latest"
	cd ../.. && docker buildx build \
		--platform linux/amd64 \
		--provenance=false \
		--sbom=false \
		$(CACHE_FLAG) \
		-f apps/web/Dockerfile \
		--build-arg NEXT_PUBLIC_API_URL=$(NEXT_PUBLIC_API_URL) \
		--build-arg NEXT_PUBLIC_FRONTEND_URL=$(NEXT_PUBLIC_FRONTEND_URL) \
		-t $(PROD_IMAGE_REPO):latest \
		--load .; \
	docker push $(PROD_IMAGE_REPO):latest; \
	echo "✅ Production image pushed successfully. Deploy manually via Dokploy."

## -----------------------------------------------
