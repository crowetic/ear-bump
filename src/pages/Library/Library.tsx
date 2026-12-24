import { Link } from 'react-router-dom';
import { useState, useRef, useEffect, useCallback } from 'react'
import Header from '../../components/Header'
import { toast } from "react-hot-toast";
import {IoMdCloudUpload} from "react-icons/io"

import SearchContent from '../../components/SearchContent'
import LazyLoad from '../../components/common/LazyLoad'
import { useFetchSongs } from '../../hooks/fetchSongs'
import { useSelector } from 'react-redux'
import { RootState } from '../../state/store'
import useUploadModal from '../../hooks/useUploadModal'
import { MyPlaylists } from '../Playlists/MyPlaylists'
export const Library = () => {
  const initialFetch = useRef<string>()
  const address = useSelector((state: RootState) => state.auth.user?.address);
  const username = useSelector((state: RootState) => state?.auth?.user?.name);
  const songListLibrary = useSelector((state: RootState) => state?.global.songListLibrary);
  const [mode, setMode] = useState<string>('songs')

  const {getYourLibrary} = useFetchSongs()
  const uploadModal = useUploadModal();


  const onClick = () => {
    if (!username) {
      toast.error('Please authenticate')
      return
    }

    return uploadModal.onOpen();
  }

  const fetchMyLibrary = useCallback(async()=> {
    try {
      if(!username) return
      await getYourLibrary(username)

    } catch {
      toast.error('Could not load your library.');
    }
  }, [username, getYourLibrary])

  useEffect(()=> {
    if(username && address && initialFetch.current !== address){
      initialFetch.current = address
      fetchMyLibrary()
    }

  }, [username, address, fetchMyLibrary])
  return (
 
    <div 
    className="
      bg-neutral-900 
      rounded-lg 
      h-full 
      w-full 
      overflow-hidden 
      overflow-y-auto
    "
  >
    <Header>
    <Link to="/library/publish" className="mb-3 mr-3 inline-block rounded-full bg-emerald-400 px-4 py-2 text-sm font-semibold text-black">Publish album</Link>
    <button type="button" className="rounded-full border border-emerald-400 px-4 py-2 text-sm text-emerald-200" onClick={onClick}>Add song or use album draft</button>
    <div className="mt-5 mb-5">
         <button
                  className={ `${mode === 'songs' ? 'bg-emerald-500 text-white hover:bg-emerald-400 active:bg-emerald-600' : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'} px-4 py-2 rounded-full mr-3` }
                   onClick={() => { setMode('songs') }}
                 >
                   My Songs
                 </button>
                 <button
                   className={ `${mode === 'playlists' ? 'bg-emerald-500 text-white hover:bg-emerald-400 active:bg-emerald-600' : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'} px-4 py-2 rounded-full` }
                   onClick={() => { setMode('playlists') }}
                 >
                   My Playlists
                 </button>
           </div>
      {mode === 'playlists' && (
       <MyPlaylists key={address} />
      )}
      {mode === 'songs' && (
        <>
          <div className="mt-5">
        <div 
          className="
            flex 
            flex-col 
            md:flex-row 
            items-center 
            gap-x-5
          "
        >
          <div className="relative h-10 w-10">
            <IoMdCloudUpload style={{
              height: '35px',
              width: 'auto'
            }} />
          </div>
          <div className="flex flex-col gap-y-2 mt-4 md:mt-0">
           
            <h1 
              className="
                text-white 
                text-xl tracking-tight
                font-bold
              "
            >
              Your library
            </h1>
          </div>
        </div>
      </div>
        
        <SearchContent songs={songListLibrary} />
    <LazyLoad onLoadMore={fetchMyLibrary}></LazyLoad>
        </>
      
      )}
      
    </Header>
    
  </div>
  
  )
}
