import { playlistKey, fetchPlaylist } from '../utils/playlistSearch';
import { coverKey } from '../utils/coverKey';
import React, { useCallback, useMemo, useState } from "react";
import { useDispatch, useSelector, useStore } from "react-redux";


import { RootState } from "../state/store";
import { FavSong, PlayList, SongMeta, addToPlaylistHashMap, setImageCoverHash, setIsLoadingGlobal, upsertFavorite, upsertMyLibrary, upsertMyPlaylists, upsertQueried, upsertRecent } from "../state/features/globalSlice";
import { loadSongDescriptor, normalizeSongResource, SongResource } from '../utils/songResources';
import { queueFetchAvatars } from "../wrappers/GlobalWrapper";

export const useFetchSongs = () => {
  const dispatch = useDispatch();
  const store = useStore<RootState>();
  const accountAddress = useSelector((state: RootState) => state.auth.user?.address);

  const [userAvatar, setUserAvatar] = useState<string>("");
  const username = useSelector((state: RootState) => state.auth?.user?.name);
  const songListLibrary = useSelector((state: RootState) => state.global.songListLibrary);
  const songHash = useSelector((state: RootState) => state.global.songHash);
  const imageCoverHash = useSelector((state: RootState) => state.global.imageCoverHash);
  const songListRecent = useSelector((state: RootState) => state.global.songListRecent);
  const songListQueried = useSelector((state: RootState) => state.global.songListQueried);
  const queriedValue = useSelector((state: RootState) => state.global.queriedValue);
  const songsInStore = useSelector((state: RootState) => state.global?.favorites?.songs);
  const favoriteList = useSelector((state: RootState) => state.global.favoriteList);
  const playlistHash = useSelector((state: RootState) => state.global.playlistHash);
  const myPlaylists = useSelector((state: RootState) => state.global.myPlaylists);

  const songList = useMemo(() => {
    if (!songsInStore) return []
    return Object.keys(songsInStore).map((key) => {
      return songsInStore[key]
    })
  }, [songsInStore])
  const getImgCover = useCallback(async (id: string, name: string, retries: number = 0) => {
    try {
      let url = await qortalRequest({
        action: "GET_QDN_RESOURCE_URL",
        name: name,
        service: "THUMBNAIL",
        identifier: id
      });

      if (url === "Resource does not exist") return;

      dispatch(setImageCoverHash({ url, id, name }));
    } catch (error) {


    }
  }, [dispatch])

  const getYourLibrary = useCallback(async (name: string) => {
    try {
      const offset = songListLibrary.length
      const url = `/arbitrary/resources/search?mode=ALL&service=AUDIO&query=earbump_song_&name=${encodeURIComponent(name)}&limit=20&includemetadata=true&offset=${offset}&reverse=true&excludeblocked=true&exactmatchnames=true&includestatus=true`
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      })
      const responseData = await response.json()
      const structureData: SongMeta[] = await Promise.all(responseData.map(async (song: SongResource) => {
        const normalized = normalizeSongResource(song);
        const details = await loadSongDescriptor(normalized).catch(() => normalized);
        return { ...details, description: details.description || '', created: song.created || 0,
          updated: song.updated || song.created || 0 };
      }))
      if (store.getState().auth.user?.address !== accountAddress || store.getState().auth.user?.name !== name) return
      dispatch(upsertMyLibrary(structureData))


      for (const content of structureData) {
        if (content.name && content.id) {

          if (!imageCoverHash[coverKey(content.name, content.id)]) {
            queueFetchAvatars.push(() => getImgCover(content.id, content.name))
            // getImgCover(content.id, content.name)
          }
        }
      }
    } catch (error) {
    } finally {
    }
  }, [songListLibrary, imageCoverHash, store, accountAddress, dispatch, getImgCover]);


  const getQueriedSongs = useCallback(async () => {
    try {
      if (!queriedValue) return
      dispatch(setIsLoadingGlobal(true))
      const offset = songListQueried.length
      const identifier = `earbump_song_`
      const replaceSpacesWithUnderscore = queriedValue.toLowerCase().replace(/ /g, '_');
      const query = replaceSpacesWithUnderscore
      const url = `/arbitrary/resources/search?mode=ALL&service=AUDIO&query=${query}&identifier=${identifier}&limit=20&includemetadata=true&offset=${offset}&reverse=true&excludeblocked=true&includestatus=true`
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      })
      const responseData = await response.json()
      const structureData: SongMeta[] = await Promise.all(responseData.map(async (song: SongResource) => {
        const normalized = normalizeSongResource(song);
        const details = await loadSongDescriptor(normalized).catch(() => normalized);
        return { ...details, description: details.description || '', created: song.created || 0,
          updated: song.updated || song.created || 0 };
      }))
      dispatch(upsertQueried(structureData))


      for (const content of structureData) {
        if (content.name && content.id) {

          if (!imageCoverHash[coverKey(content.name, content.id)]) {
            queueFetchAvatars.push(() => getImgCover(content.id, content.name))
            // getImgCover(content.id, content.name)
          }
        }
      }
    } catch (error) {
    } finally {
      dispatch(setIsLoadingGlobal(false))
    }
  }, [songListQueried, imageCoverHash, queriedValue]);

  const getLikedSongs = useCallback(async () => {
    const offset = favoriteList.length
    const songs = songList.slice(offset, offset + 20)
    let songsToSet = []
    for (const song of songs) {
      try {
        const url = `/arbitrary/resources/search?mode=ALL&service=${song.service}&identifier=${song.identifier}&limit=1&includemetadata=true&offset=${0}&name=${song.name}&includestatus=true`
        const response = await fetch(url, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json'
          }
        })
        const responseData = await response.json()
        if (responseData.length === 0) continue
        const data = responseData[0]

        const normalized = normalizeSongResource(data);
        const object = await loadSongDescriptor(normalized).catch(() => normalized);
        songsToSet.push(object)



        if (!imageCoverHash[coverKey(object.name, object.id)]) {
          queueFetchAvatars.push(() => getImgCover(object.id, object.name))
          // getImgCover(object.id, object.name)
        }

      } catch (error) {
      } finally {
      }
    }
    if (store.getState().auth.user?.address === accountAddress) {
      dispatch(upsertFavorite(songsToSet.filter((song) => !!store.getState().global.favorites?.songs[song.id])))
    }

  }, [imageCoverHash, songList, favoriteList, accountAddress, dispatch, store, getImgCover]);


  const getRecentSongs = useCallback(async (offsetParam?: number, limitParam?: number) => {
    try {
      const offset = offsetParam ?? songListRecent.length
      const limit = limitParam ?? 20
      const url = `/arbitrary/resources/search?mode=ALL&service=AUDIO&query=earbump_song_&limit=${limit}&includemetadata=true&offset=${offset}&reverse=true&excludeblocked=true&includestatus=true`
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      })
      const responseData = await response.json()
      const structureData: SongMeta[] = await Promise.all(responseData.map(async (song: SongResource) => {
        const normalized = normalizeSongResource(song);
        const details = await loadSongDescriptor(normalized).catch(() => normalized);
        return { ...details, description: details.description || '', created: song.created || 0,
          updated: song.updated || song.created || 0 };
      }))
      dispatch(upsertRecent(structureData))
      for (const content of structureData) {
        if (content.name && content.id) {

          if (!imageCoverHash[coverKey(content.name, content.id)]) {
            queueFetchAvatars.push(() => getImgCover(content.id, content.name))
            // getImgCover(content.id, content.name)
          }
        }
      }
    } catch (error) {
    } finally {
    }
  }, [songListRecent, imageCoverHash]);


  const checkAndUpdatePlaylist = React.useCallback(
    (playlist: PlayList) => {

      const existingPlaylist = playlistHash[playlistKey(playlist)]
      if (!existingPlaylist) {
        return true
      } else if (
        playlist?.updated &&
        existingPlaylist?.updated &&
        (playlist.updated > existingPlaylist.updated)
      ) {
        return true
      } else {
        return false
      }
    },
    [playlistHash]
  )

  const getMyPlaylists = useCallback(async () => {
    try {
      if (!username) return
      const offset = myPlaylists.length
      const url = `/arbitrary/resources/search?mode=ALL&service=PLAYLIST&query=earbump_playlist_&limit=20&includemetadata=true&offset=${offset}&reverse=true&excludeblocked=true&includestatus=false&name=${encodeURIComponent(username)}&exactmatchnames=true`
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      })
      const responseData = await response.json()
      const structureData = responseData.map((playlist: any): PlayList => {
        return {
          title: playlist?.metadata?.title,
          category: playlist?.metadata?.category,
          categoryName: playlist?.metadata?.categoryName,
          tags: playlist?.metadata?.tags || [],
          description: playlist?.metadata?.description,
          created: playlist?.created,
          updated: playlist?.updated,
          user: playlist.name,
          image: '',
          songs: [],
          id: playlist.identifier
        }
      })
      if (store.getState().auth.user?.address !== accountAddress || store.getState().auth.user?.name !== username) return
      dispatch(upsertMyPlaylists(structureData))

      for (const content of structureData) {
        if (content.user && content.id) {
          const res = checkAndUpdatePlaylist(content)
          if (res) {
            void fetchPlaylist(content.user, content.id, content)
              .then(item => dispatch(addToPlaylistHashMap(item)))
              .catch(() => undefined)

          }
        }
      }

    } catch (error) {
    } finally {
    }
  }, [myPlaylists, checkAndUpdatePlaylist, dispatch, username, accountAddress, store]);

  return {
    getRecentSongs,
    getYourLibrary,
    getQueriedSongs,
    getLikedSongs,
    getMyPlaylists,
  }
}
