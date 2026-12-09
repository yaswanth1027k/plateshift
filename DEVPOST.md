# PlateShift
Track 1 · The Voice AI Agent

One call turns surplus food into a pickup plan. Tell PlateShift what is left, correct the count mid-sentence, and confirm a split across pantries with room.

## Inspiration
At closing time, a kitchen worker has 38 bread rolls and half an hour. A list of pantry numbers still leaves them making calls, keeping count and hoping someone can arrive in time.

## What it does
PlateShift turns that phone call into a pickup manifest. In our simulated network, Orchard can take 12 rolls and Harbor can take 20. Union has plenty of space but needs 35 minutes. The caller hears that six rolls remain unclaimed. Interrupt with “Actually, make that 26” and the split changes to 12 and 14. Say “confirm” and a five-minute reservation appears on the dispatch board with a spoken pickup code.

## How we built it
Twilio Programmable Voice answers the call. ConversationRelay handles speech and playback over a WebSocket. Gemini extracts the item, count and time window. Node.js computes the split and SQLite checks available space again when the caller confirms.

## The hardest part
Two kitchens can hear the same offer. If the first kitchen takes the space, PlateShift gives the second a revised proposal and asks again. An interrupted model request also loses permission to update the draft.

## Testing and next steps
Six automated tests cover the core workflow, including a simulated relay session. The pantry names, capacity and travel times are fixtures. A field pilot would need verified partner availability and private handoff codes.

[Source and architecture](https://github.com/yaswanth1027k/plateshift)
