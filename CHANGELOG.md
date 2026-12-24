# Changelog

Updates, improvements and fixes for Ear-Bump.

## [Unreleased]

- Finish encrypted private-collection publishing, verified subscriber entitlements
  and protected playback before enabling subscriptions.
- Continue reviewing legacy recordings whose identity or genre cannot be verified.

## [0.7.0] - 2026-12-23

- Select Publish album in Library or the desktop sidebar. Choose multiple
  audio files, edit titles, reorder tracks and flag explicit songs. Reuse an
  album draft, choose shared artwork or use the first track’s embedded cover.
- Save and review the track list, publisher, resource count and estimated QDN
  fees before sending one public batch to Hub. Each track has its own audio,
  metadata and thumbnail under the same identifier.
- Resume one saved release per account and publisher on this device. Reattach
  original audio when needed. Check QDN and review unconfirmed resources
  before retrying. Indexing can lag and retries can cost additional fees.
  Clearing a local release cannot cancel or reverse publication. Batch publishing
  needs a secure browser context with Web Locks and Web Crypto.

## [0.6.0] - 2026-12-23

- Browse artist discographies and follow artist credits on this device. Open
  My artist feed from Home for the newest QDN uploads across publishers.
  Shared artist names can match more than one performer. Artist follows leave
  your node’s publisher mirroring settings unchanged.
- Albums with the same title are separated by artist credit. Older album links
  offer a choice when several credits match. Artists and albums load the catalog
  on direct visits. The queue still plays one track per identifier.
- Open Add song from Library on mobile or desktop. Save one reusable album
  draft per account with shared artwork, credits and release details. Add track
  and disc numbers and review credits on the album page. Select audio and
  approve each public track separately. Audio files are never saved in drafts.
- Switching accounts clears the previous Library list. If Hub times out during
  publication, check its status before trying again to avoid duplicate uploads.

## [0.5.0] - 2026-12-23

- Tap the mini-player artwork or title to expand Now Playing without restarting
  audio. View artwork, seek on supported streams, control playback, manage the
  queue and retry unavailable audio. Escape closes the queue before the player.
- Browse Home, Search, Liked, Playlists and Library from the mobile bottom bar.
- Open Smart playlists from Search or Playlists. Combine genre, mood, release
  year and tempo filters, including unknown values. Review publisher and legacy
  metadata separately. Save named rules per account on this device.
- Matches reflect available catalog data. Tracks with overlapping identifiers
  remain visible by publisher, but the queue can hold one per identifier.

## [0.4.2] - 2026-12-18

- The top bar now shows Ear-Bump on every screen. Select the name to return
  Home or the version at the top left to see the changelog.

## [0.4.1] - 2026-12-17

- Open Radio on Home to preview and remix up to 25 songs from the catalog,
  a song, a genre, likes or recent plays. Adjust discovery and prefer audio
  reported ready on the connected node. Recommendations stay on the device.
- Clear the current account’s local listening history from Recently Played.
  Likes and the playback queue stay intact.

## [0.4.0] - 2026-12-17

- Choose a genre from a grouped list when uploading a song. Existing tags stay intact.
- Browse playlists in Search before typing, then filter by title, description,
  publisher, identifier or tag. Back and Next on Home cycle through shuffled suggestions.
- Open playlist links directly by publisher and identifier, including publisher
  names with spaces, without waiting for a matching search result.
- Pre-download a playlist to the connected node while Ear-Bump stays open.
  Check track readiness, stop pending requests or retry failed tracks. Node
  storage policies still apply.
- Preview a publisher’s current QDN footprint before following them on your
  node. The follow applies across services and includes future publications.

## [0.3.0] - 2026-12-17

- Preview embedded cover art while adding a song. Choose a different image to
  override it, or supply one if the file has no usable artwork.
- When a published thumbnail fails, look for artwork in the playing audio and
  reuse it across the app for this session. Large or inaccessible tags may
  still show the default cover.

## [0.2.1] - 2026-12-17

- Edit the playback queue without changing saved playlists. Shuffle follows a stable order.
- Use play, pause, next and previous through Media Session on supported hosts.
- Prepare up to two upcoming songs on QDN during playback. Turn preparation off in the queue. Retry or skip unavailable tracks.
- Resume a saved queue from Home on the same device when signed in. Recovery depends on browser storage and audio seeking support.

## [0.1.0] - 2026-11-21

- Add a complete, reproducible old-song inventory and resumable genre lookup pipeline,
  including per-song evidence and explicit coverage reports.
- Browse genres across the full catalog. Preserve publisher genres and use a bundled
  reviewed legacy snapshot when QDN or browser storage is unavailable.
- Require artist, title and genre for new uploads and retain full structured song
  metadata alongside the audio.
- Add Private Collections planning, access-policy scaffolding and a Coming Soon
  preview for artist groups and subscriber releases.
- Display a clickable app version at the top left and provide this changelog view.
- Include the previously completed playback, queue, likes, artist/album search and
  listening-history foundations in the published source history.

## [0.0.0] - Earlier development

- Initial Ear-Bump app and subsequent development before versioned release notes.
