import { coverKey } from '../../utils/coverKey';
import React, { useMemo, useRef, useState } from 'react'
import PlaylistHeader from '../../components/PlaylistHeader'
import MediaSkeleton from '../../components/MediaSkeleton'
import EmptyState from '../../components/EmptyState'
import SearchContent from '../../components/SearchContent'
import { useFetchSongs } from '../../hooks/fetchSongs'
import { useDispatch, useSelector } from 'react-redux'
import { RootState } from '../../state/store'
import { useParams } from 'react-router-dom'
import { addToPlaylistHashMap, setImageCoverHash, setIsLoadingGlobal, setNewPlayList } from '../../state/features/globalSlice'
import useOnPlay from '../../hooks/useOnPlay'
import { queueFetchAvatars } from '../../wrappers/GlobalWrapper'
import useFavorites from '../../hooks/useFavorites'

export const Playlist = () => {
  const username = useSelector((state: RootState) => state.auth?.user?.name);

  const { playlistId, name } = useParams()
  const isfavoriting = useRef(false)
  const { togglePlaylist } = useFavorites()
  const storageReady = useSelector((state: RootState) => state.global.accountStorageReady)
  const {    getPlaylists
  } = useFetchSongs()
  const songListQueried = useSelector((state: RootState) => state.global.songListQueried);
  const playlists = useSelector((state: RootState) => state.global.playlists);
  const favoritesPlaylist= useSelector((state: RootState) => state.global.favoritesPlaylist);
  const dispatch = useDispatch()
  const playlistHash = useSelector((state: RootState) => state.global.playlistHash);
  const imageCoverHash = useSelector((state: RootState) => state.global.imageCoverHash);

  const [loading, setLoading] = useState(true)
  const [playListData, setPlaylistData] = useState<any>(null)
  console.log({playlists, playlistId})

  const getPlaylistData = React.useCallback(async (name: string, id: string) => {
    try {
      if (!name || !playlistId) return
      dispatch(setIsLoadingGlobal(true))

      const url = `/arbitrary/resources/search?mode=ALL&service=PLAYLIST&query=earbump_playlist_&limit=1&includemetadata=true&reverse=true&excludeblocked=true&name=${name}&exactmatchnames=true&offset=0&identifier=${playlistId}`
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      })
      const responseDataSearch = await response.json()

      // const responseDataSearch = await qortalRequest({
      //   action: "SEARCH_QDN_RESOURCES",
      //   mode: "ALL",
      //   service: "DOCUMENT",
      //   query: "bteon_vid_",
      //   limit: 1,
      //   offset: 0,
      //   includeMetadata: true,
      //   reverse: true,
      //   excludeBlocked: true,
      //   exactMatchNames: true,
      //   name: name,
      //   identifier: id
      // })
      if (responseDataSearch?.length > 0) {
        let resourceData = responseDataSearch[0]
        resourceData = {
          title: resourceData?.metadata?.title,
          category: resourceData?.metadata?.category,
          categoryName: resourceData?.metadata?.categoryName,
          tags: resourceData?.metadata?.tags || [],
          description: resourceData?.metadata?.description,
          created: resourceData?.created,
          updated: resourceData?.updated,
          user: resourceData.name,
          videoImage: '',
          id: resourceData.identifier
        }
      
        const responseData = await qortalRequest({
          action: 'FETCH_QDN_RESOURCE',
          name: name,
          service: 'PLAYLIST',
          identifier: playlistId
        })
   
        if (responseData && !responseData.error) {
          const combinedData = {
            ...resourceData,
            ...responseData
          }
       
          setPlaylistData(combinedData)
          dispatch(addToPlaylistHashMap(combinedData))
        }
      }

    } catch (error) {
    } finally {
      dispatch(setIsLoadingGlobal(false))
      setLoading(false)
    }
  }, [])
  

  React.useEffect(() => {
    if (name && playlistId) {
      const existingVideo = playlistHash[playlistId]

      if (existingVideo) {
        setPlaylistData(existingVideo)
        setLoading(false)
      } else {
        getPlaylistData(name, playlistId)
      }


    }

  }, [playlistId, name, playlistHash])

  const getImgCover = async (id: string, name: string, retries: number = 0) => {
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
  }

  const isLiked = useMemo(()=> {

    let isLiked = false
    if(!playlistId || !favoritesPlaylist) {
      isLiked = false
      return isLiked
    }
    if(favoritesPlaylist?.find(play=> play.id === playlistId)) return true

    return isLiked
   
  }, [playlistId , favoritesPlaylist])
 
 

  console.log({playListData})

  const songs = useMemo(()=> {
   
    const transformSongs = (playListData?.songs || []).map((song: any)=> {
      if (!imageCoverHash[coverKey(song?.name, song?.identifier)]) {
        queueFetchAvatars.push(() => getImgCover(song?.identifier, song?.name))
      }
      return {
        ...song,
        id: song?.identifier || song?.id
      }
    })
    return transformSongs
  }, [playListData?.songs, imageCoverHash])

  const onClickPlaylist = ()=> {
 
      dispatch(setNewPlayList(playListData))
    
   

   
  }
  const onPlay = useOnPlay(songs)
  const onClickPlayPlaylist = () => {
    if (songs.length === 0) return
    onPlay(songs[0].id)
  }

  const handleLike = async () => {
    if (isfavoriting.current || !playListData || !storageReady) return
    isfavoriting.current = true
    try {
      await togglePlaylist(playListData)
    } catch (error) {
      console.error(error)
    } finally {
      isfavoriting.current = false
    }
  }

  return (
    <div className="h-full w-full overflow-y-auto rounded-xl bg-neutral-900 pb-6">
      <PlaylistHeader playlist={playListData} isLiked={isLiked} storageReady={storageReady}
        canEdit={Boolean(username && username === playListData?.user)} onPlay={onClickPlayPlaylist} onLike={handleLike} onEdit={onClickPlaylist} />
      {playListData ? <SearchContent songs={songs} /> : loading ? (
        <div className="mt-4 px-6"><MediaSkeleton layout="list" count={6} /></div>
      ) : <EmptyState title="Playlist unavailable" description="This playlist could not be loaded from QDN. Try browsing another collection." href="/playlists" action="Browse Playlists" />}
    </div>
  );
};
