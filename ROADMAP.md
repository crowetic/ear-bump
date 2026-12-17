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

## Later milestones

| Target | Listener or creator outcome | Release gate |
| --- | --- | --- |
| Upcoming · Now playing | Expand the mobile mini-player, browse with bottom navigation, view artwork and seek from a full-screen player. | Keyboard, screen reader, reduced motion, narrow screens and Q-App base paths work. |
| 0.5 · Library | Find music by mood, year or tempo, save smart playlists and review missing metadata. | Preserve publisher metadata and QDN identities. Show unknown values and provenance. |
| 0.6 · Artists | Follow creators and publish multi-track releases with drafts, artwork and credits. | Distinguish artist attribution from uploader identity. Recover interrupted uploads. |
| 0.7 · Support | Support a verified recipient directly with QORT. | Review recipient binding, fees, explicit confirmation, cancellation and duplicate payments. |
| 0.8 · Community | Share links, collaborate on playlists and prototype synchronized listening. | Test permissions, moderation, privacy and drift between nodes. |
| 0.9 · Backstage | Explore artist groups and encrypted subscriber releases. | Keep Coming Soon until all [private collection gates](docs/private-collections.md) pass independent review. |
| 1.0 · Release | Listen reliably across supported Qortal hosts. | Complete compatibility, accessibility, performance, recovery and [publication checks](docs/catalog-maintenance.md). |

For every milestone, run the checks in [AGENTS.md](AGENTS.md), reduce existing lint debt and keep Git delivery separate from QDN publication.
