# Eldervale v0.5

## Render deployment
Upload the extracted files to a GitHub repository, then create a Render Blueprint from that repository. Review the paid web service and database plans before confirming. Use one web instance only: world state is held in memory and saved as a PostgreSQL JSON snapshot every five seconds. Health endpoint: /healthz. Existing local world.json is used as initial data if no database snapshot exists; keep it private and migrate through a secure server-side process, never commit it.

## Local
Node 22+, npm install, npm start. Open http://localhost:3000. Without DATABASE_URL, saves use world.json.

## Changes
Five new basic skills, higher equipment tiers, resource depletion, reconnect attempts, database snapshots and graceful shutdown. A crash can lose recent progress. This is a prototype; not production hardened. Browser, database and multiplayer integration not tested.
