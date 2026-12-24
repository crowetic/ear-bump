# Ear-Bump roadmap

Our first goal is an uninterrupted listening session on Qortal. Then make it easy to discover independent music and support the people who made it. Version numbers below are targets. The [changelog](CHANGELOG.md) records releases.

## 0.2 · Reliable playback

| Step | Acceptance check | Progress |
| --- | --- | --- |
| Queue | Play next, append, move, remove and clear without editing the source playlist. Previous follows the displayed shuffle order. | Implemented with buttons |
| Retrieval | Stop polling on track change, bound retries, offer retry and skip, and ask the node to prepare up to two upcoming songs during playback. | Implemented, live node checks pending |
| Resume | Return to a saved queue and position on the same device by explicit choice. Keep accounts separate. | Implemented for signed-in listeners |
| Transport | Expose Media Session controls and verify mobile background behavior and seeking across hosts. | Browser integration implemented, hardware checks pending |
| Transitions | Measure actual delays before evaluating gapless playback, optional crossfade and network-aware buffering. | Planned |

Before releasing, test on a real node with ready, remote, stalled and unavailable audio. Compare time to first sound and silence between tracks with preparation on and off. Check that rapid skips, offline recovery, account changes and a full queue of unavailable tracks cannot leave polling loops or start unwanted playback. Record device, host version and aggregate timings locally. Never collect listening histories for benchmarking.

## 0.4 · Discovery and node storage

- Search indexes Ear-Bump playlist metadata independently of the song catalog.
  Home has Back and Next controls for a shuffled set of suggestions.
- Playlist pre-download prepares distinct audio resources on the connected node.
  Verify readiness, cancellation, retries and retention under real node policies.
- Publisher follows estimate all-service QDN data before confirmation. Verify
  permissions, existing follows, very large publishers and partial size reports
  on a test node before publication. Artist-profile subscriptions remain separate.

## 0.4.1 · Radio

- Home builds a local queue of up to 25 catalog tracks. Choose a song, genre,
  likes, recent plays or the full catalog. Preview and remix before playing.
- Close matches keep sparse genres small. Increase discovery to widen the pool.
  Recent plays receive lower priority and a selected starting song plays first.
  The optional readiness preference uses catalog status, which can change.
- Clear listening history per account from Recently Played. No separate Radio
  history is stored. Verify recommendations and readiness on a live node.

## 0.5 · Now Playing and smart playlists

- Expand the mini-player on desktop or mobile for artwork, queue controls,
  seeking and retrieval status. Mobile navigation stays below the mini-player.
- Search and Playlists link to local smart playlists. Saved filters match the
  current catalog by genre, mood, release year and tempo. Unknown fields and
  metadata sources are visible. Rules stay on this device per account.
- Verify on real mobile hosts with a screen reader and hardware media controls.
  Follow up on queue identity for tracks that share identifiers across publishers.

## 0.6 · Artist discovery and release preparation

- Artist pages and album search group releases by artist credit and title.
  Follows use the credited name across publishers and are scoped to the local
  account. The Home feed orders tracks by QDN upload time.
- Library supports one reusable album draft per account with common metadata,
  credits and cover art. Each track still goes through individual review.
- Verify public track metadata and cover recovery on real Hub installations.
  Test compilations, shared artist names and different editions of one album.

## 0.7 · Multi-track publishing

- Library stages a disc at a time with shared artwork and release metadata,
  natural filename ordering, manual ordering and per-track review.
- Save and review creates the local recovery record. Each resource keeps its
  identifier across retries. Confirmations and QDN search results narrow the
  next request. An absent search result can still mean indexing is pending.
- Verify fees, denial, partial failure and indexing delays with a test publisher
  on a live Hub before release. See [publishing checks](docs/album-publishing.md).

## Later milestones

| Target | Listener or creator outcome | Release gate |
| --- | --- | --- |
| Upcoming · Support | Support a verified recipient directly with QORT. | Review recipient binding, fees, explicit confirmation, cancellation and duplicate payments. |
| 0.8 · Community | Share links, collaborate on playlists and prototype synchronized listening. | Test permissions, moderation, privacy and drift between nodes. |
| 0.9 · Backstage | Explore artist groups and encrypted subscriber releases. | Keep Coming Soon until all [private collection gates](docs/private-collections.md) pass independent review. |
| 1.0 · Release | Listen reliably across supported Qortal hosts. | Complete compatibility, accessibility, performance, recovery and [publication checks](docs/catalog-maintenance.md). |

For every milestone, run the checks in [AGENTS.md](AGENTS.md), reduce existing lint debt and keep Git delivery separate from QDN publication.
