# OpsPilot Postman API Testing Guide

This directory contains ready-to-import Postman v2.1 files for testing the OpsPilot REST API.

## Files

- `OpsPilot.postman_collection.json` — Complete collection with 6 folders and built-in `pm.test` assertions:
  1. **01 - Core & Module Health**: Health, OpenAPI schema, and all 7 module `/status/` endpoints.
  2. **02 - Authentication & User Management**: Register (`ADMIN`, `OPERATOR`, `VIEWER`), JWT login, token refresh, `/overview/`, `/me/` profile read/update, and `/users/` listing.
  3. **03 - Infrastructure Inventory**: Create (`LINUX_SERVER`, `PROXMOX_VM`, `DOCKER_CONTAINER`, `AWS_EC2`), list, filter (`type`, `status`, `search`), `/summary/`, detail, `PATCH`, `/ping/`, and `DELETE`.
  4. **04 - Monitoring & Prometheus Metrics**: Live Node Exporter metrics, historical time-series (`15m`/`1h`/`6h`/`24h`), cAdvisor Docker container stats, Prometheus targets, manual snapshot collection, and stored snapshots.
  5. **05 - Alerts & Incident Management**: Threshold rules CRUD, rule evaluation, alert summary, acknowledge, resolve, and incident tracking.
  6. **06 - RBAC & Security Verification**: Automated checks for `401 Unauthorized` (unauthenticated) and `403 Forbidden` (role enforcement), plus test resource cleanup.
- `OpsPilot.local.postman_environment.json` — Local environment variables (`base_url = http://localhost:8000`, test user credentials, and auto-populated tokens/resource IDs).

## How to Import & Run in Postman

1. Open **Postman** and click **Import** (top left).
2. Drag and drop both files from `docs/postman/`:
   - `OpsPilot.postman_collection.json`
   - `OpsPilot.local.postman_environment.json`
3. In the top-right environment selector, switch from *No Environment* to **OpsPilot Local**.
4. Ensure your OpsPilot Docker stack is running (`docker-compose up -d`).
5. **Option A — Automated Full Test Suite:**
   - Click the three dots (`...`) next to **OpsPilot API v1** → **Run collection** → **Run OpsPilot API v1**.
   - All requests run sequentially, automatically saving JWT tokens and resource UUIDs into environment variables and verifying every test assertion.
6. **Option B — Manual Request Testing:**
   - Run **02 - Authentication & User Management → Register Admin User** (once), then **Login as Admin (Obtain JWT)**.
   - The `access_token` is automatically saved to your environment, so all subsequent requests in **03 - Infrastructure Inventory** authenticate automatically.
