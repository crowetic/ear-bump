
import { useEffect, useState } from "react";


import { BiSearch } from "react-icons/bi";
import Input from "./Input";
import { resetQueriedList, resetQueriedListPlaylist, setIsQueryingPlaylist, setQueriedValue, setQueriedValuePlaylist } from "../state/features/globalSlice";
import { useDispatch, useSelector } from "react-redux";
import { useFetchSongs } from "../hooks/fetchSongs";
import { RootState } from "../state/store";
import { FaUndoAlt } from "react-icons/fa";

export const SearchInputPlaylist = () => {
  const dispatch = useDispatch()
  const {getPlaylistsQueried} = useFetchSongs()
  const queriedValuePlaylist = useSelector((state: RootState) => state.global.queriedValuePlaylist);
  const isQueryingPlaylist = useSelector((state: RootState) => state.global.isQueryingPlaylist);

  const handleInputKeyDown = (event: any) => {
    if (event.key === 'Enter') {
      dispatch(resetQueriedListPlaylist())
      if(!queriedValuePlaylist){
        dispatch(setIsQueryingPlaylist(false))
      } else {
        dispatch(setIsQueryingPlaylist(true))
        getPlaylistsQueried()
      }
      
    }
  }
  return (
    <div className="flex items-center gap-2">
      <div className="relative min-w-0 flex-1">
        <BiSearch size={20} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500" />
      <Input aria-label="Search playlists" className="rounded-full bg-neutral-800/80 pl-12 text-neutral-300"
      placeholder="What do you want to listen to?"
      onChange={(e) => {
        dispatch(setQueriedValuePlaylist(e.target.value))
      }}
      value={queriedValuePlaylist}
      onKeyDown={handleInputKeyDown}
    />
      </div>
    {isQueryingPlaylist && (
       <FaUndoAlt className=" ml-2 cursor-pointer" onClick={()=> {
        dispatch(resetQueriedListPlaylist())
        dispatch(setIsQueryingPlaylist(false))
        dispatch(setQueriedValuePlaylist(''))
       }} />
    )}
   
    </div>
    
  );
}
