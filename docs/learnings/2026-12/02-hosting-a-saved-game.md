## 2026-12-02: Hosting a saved game is a new game

- Hosting a save file online reused the file's game id and joined flags. Guests' frames for the old game matched it. The turn timer counted seats as joined that had not joined, and recordings carried the file's id.
- `open_guest_seats` now forks the history (new game id, the file as parent), drops pending recordings for the file's id, and marks every opened seat not joined. The game waits for each guest as a new game does.
