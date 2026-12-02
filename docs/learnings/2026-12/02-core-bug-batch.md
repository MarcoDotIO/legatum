## 2026-12-02: Order checks must follow the order the turn resolves in

- Before rules 87, order validation gave unit upgrades their supply before Siege purchases, but the turn resolved them in list order. A Siege listed first passed validation and then took the Iron an upgrade had been promised. When a check projects state, it must spend in the same order as `resolve_turn`.
- Kill XP for a city attack must follow each hit through the Walls bar first (`combat::city_hit`). Adding up raw damage gave every attacker the kill bonus when the Walls kept the city standing.
- "One more turn" after a victory must clear the VP holds. Victory checks stop running then, so the winning hold never updated again and marked the winner as about to win for the rest of the game (coalitions, the Alliance upkeep waiver).
