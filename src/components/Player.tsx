

import PlayerContent from "./PlayerContent";
import { useSelector } from "react-redux";
import { RootState } from "../state/store";
import { PlayerContentShow } from "./PlayerContentShow";
import { useContext, useEffect, useMemo, useRef } from "react";
import { MyContext } from "../wrappers/DownloadWrapper";

const Player = () => {
  const { downloadVideo } = useContext(MyContext)

  const hasRedownloaded = useRef(false)
  const currentSong = useSelector(
    (state: RootState) => state.global.currentSong
  )
  const downloads = useSelector(
    (state: RootState) => state.global.downloads
  )

  useEffect(()=> {
    if(currentSong){
      hasRedownloaded.current = false
    }
  }, [currentSong])

  
  const status = useMemo(()=> {
    let statusVar = ""
    let song = null
    if (currentSong && downloads[currentSong]) {
      song = downloads[currentSong]
    }
    if(song){
      statusVar = song?.status?.status || ""
    }
    return statusVar

  }, [downloads, currentSong])
  const songItem = useMemo(()=> {
    let song = null
    if (currentSong && downloads[currentSong]) {
      song = downloads[currentSong]

    }
   
    return song

  }, [downloads, currentSong])

  

  let song: any = null

  if (currentSong && downloads[currentSong]) {
    song = downloads[currentSong]
  }
  let songUrl = null

  if (song && song?.status?.status === 'READY' &&
    !!song.url) {
    songUrl = song.url
  }

  const refetch = async ({name, service, identifier}: any)=> {
    try {
      await qortalRequest({
        action: 'GET_QDN_RESOURCE_PROPERTIES',
        name,
        service,
        identifier
      })
    } catch (error) {
      
    }
   
  }

  useEffect(() => {
    if (
      songItem && status === 'DOWNLOADED' &&
        hasRedownloaded?.current === false
    ) {
     
   
        refetch({
          name: songItem.name,
          service: 'AUDIO',
          identifier: songItem.id
        })

   
      hasRedownloaded.current = true
    }
  }, [status, songItem])

  if (!song) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 h-[80px] w-full border-t border-neutral-700/50 bg-neutral-900/80 px-2 py-2 backdrop-blur-md motion-safe:animate-slide-up sm:px-4">
      {songUrl ? <PlayerContent key={song.id} song={song} songUrl={songUrl} /> : (
        <PlayerContentShow song={song} percentLoaded={`${song?.status?.percentLoaded || 0}%`} />
      )}
    </div>
  );
};

export default Player;
