# PlateShift · [MIT License](LICENSE)

A kitchen has 38 bread rolls and 30 minutes. Orchard can take 12 and Harbor 20. Union has space but arrives too late. PlateShift tells the caller exactly which six portions remain unclaimed. Change the count to 26 and the plan becomes 12 + 14. Say “confirm” to create a five-minute demo reservation.

## Run
Use Node.js 24. Run npm install, npm test and npm start. Visit http://localhost:8080 for the dispatch board. Local tests use synthetic speech and no paid APIs.

## Connect a number
Deploy the Dockerfile as one always-on instance with WebSocket support and HTTPS on port 8080. Set PUBLIC_URL to the external https origin without a trailing slash. Supply TWILIO_AUTH_TOKEN and GEMINI_API_KEY through the host secret manager. GEMINI_MODEL defaults to gemini-2.5-flash. Set DATABASE to a writable SQLite path if needed. Use persistent storage to survive redeploys. Keep the same instance for the webhook and WebSocket.

Configure an inbound Twilio Voice number to HTTP POST to PUBLIC_URL/voice, replacing PUBLIC_URL with the origin. Complete ConversationRelay onboarding in the Twilio console. Call from an independent phone and check the board before sharing the number. A 403 indicates a signature mismatch. Check the exact public URL and account token. A 503 means configuration is incomplete.

## Architecture
```mermaid
flowchart TD
 A[Kitchen phone] --> B[Twilio Voice]
 B -->|Signed POST| C[Node webhook]
 C -->|TwiML and temporary URL| B
 B <-->|ConversationRelay WebSocket| D[Call session]
 D <-->|Donation fields| E[Gemini]
 D -->|Recheck on confirmation| F[SQLite capacity ledger]
 F --> G[Pickup board]
```

Twilio handles speech recognition and playback. Each socket ticket expires in 45 seconds and binds to one call. Interruptions cancel pending inference. The model extracts fields. Only the application computes allocations and accepts explicit confirmation. A transaction checks availability again. Only one reservation per call is allowed. The board refreshes every two seconds.

## Scope and privacy
All pantries, travel times and capacities are simulated. Codes are public demo references. No drivers are contacted. This demo assumes independent pantry pickups from one fixed kitchen. It does not assess food safety. Speech text goes to Gemini. The app stores call IDs with reservations until expiry cleanup, without phone numbers or audio. Limit calls to three minutes or 20 turns. Monitor usage and disable the webhook after judging. Before real use add authenticated partners, private manifests, verified availability, food handling procedures and a shared transactional database.

## Demo shot list (about 95 seconds)
- 0–12s. Start on speakerphone with the board visible. “I have 38 bread rolls and 30 minutes.”
- 12–35s. Let the agent explain the split and six remaining. Interrupt the confirmation question with “Actually, make it 26 bread rolls.”
- 35–55s. Listen for 12 and 14. Say “confirm.” Match the spoken code to the new row.
- 55–75s. Point out the unchanged Union capacity. Its 35-minute arrival misses the window.
- 75–95s. Show the architecture. Explain how Twilio handles speech, Gemini extracts changes, and SQLite checks capacity before committing. Disclose simulated pantries. Record with an empty board and omit private console screens.
