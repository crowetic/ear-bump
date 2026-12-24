# Publishing an album

Open **Library → Publish album** with a named Qortal account. This path publishes
public music. Use audio and artwork you have permission to share. Private
collections remain unavailable. Batch changes require a secure browser context
with Web Crypto and Web Locks so two tabs cannot submit the same release.

1. Use a saved album draft or enter the artist, album, genre, release date,
   disc number and credits. Prepare each disc separately.
2. Select audio files together. Ear-Bump sorts each selection by filename
   with numbers in natural order. Check the suggested titles, adjust the order,
   mark explicit tracks and choose one cover. Track numbers follow the list.
3. Choose **Save and review**. The release record contains names, metadata,
   cover art, file fingerprints and identifiers. It stays in the current
   browser for this account and publisher. Keep the original audio files.
   Edits after a preview must be saved again before leaving.
4. Check the publisher and resource count. A disc of ten tracks uses thirty
   resources. The estimate uses the connected node’s current ARBITRARY unit
   fee. Confirm the final amount in Hub. Authorize the public batch only when
   ready. Keep the app open while Hub processes it.

## Recovery

A release locks its order and metadata once submission begins. Reopen the same
page with the same browser, account and publisher. Check Hub activity and allow
time for indexing. Choose **Check QDN** to look up outstanding resources.
Submitted means Hub reported success or a matching resource was found on QDN.
If Hub lists individual failures without receipts for the rest, those other
resources stay unconfirmed until the QDN check finds them. A matching locator
does not guarantee network-wide availability or prove byte equality.

If audio remains unconfirmed, select the original files again. The app matches
file contents locally, even after renaming. A missing thumbnail or document
alone needs no audio. Review the remaining items and approve a retry only after
checking the earlier request. The app checks the index again before retrying.
An empty index does not rule out a pending publication. Retrying can cost fees.

**Clear record** deletes the local recovery record only. It cannot cancel a
pending request, reverse transactions or remove published content. Starting
over assigns new identifiers and can create duplicate tracks.

## Release checks

Use a simulated Hub for routine development. With separate authorization on a
test node, verify two original short tracks and one shared cover, inspect all
six resource locators, compare disc order and credits after reloading, then
check account isolation, cancellation, a partial result and a delayed index.
Verify that retries retain the same identifiers and exclude confirmed resources.
