"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AiOutlineHeart, AiFillHeart } from "react-icons/ai";
import { toast } from "react-hot-toast";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "../state/store";
import { Favorites, removeFavSong, setFavSong, setNewPlayList } from "../state/features/globalSlice";
import { songWithoutLegacyMetadata } from '../utils/legacyGenres';
import { Song } from "../types";
import {MdPlaylistAdd} from 'react-icons/md'




interface LikeButtonProps {

  song: Song
};

export const AddToPlaylistButton: React.FC<LikeButtonProps> = ({
  song
}) => {
  const newPlaylist = useSelector((state: RootState) => state?.global.newPlayList);


  const dispatch = useDispatch()

  const addSongToPlaylist = ()=> {
    if(!newPlaylist) return
    if(newPlaylist && newPlaylist?.songs?.find((item)=> song.id === item.identifier)){
      return
    }
  const metadata = songWithoutLegacyMetadata(song);
  const playlist = {
    ...newPlaylist,
    songs: [...newPlaylist.songs, {
      identifier: metadata.id,
      name: metadata.name,
      service: 'AUDIO',
      title: metadata.title,
      author: metadata.author,
      artist: metadata.artist, album: metadata.album, duration: metadata.duration,
      genre: metadata.genre, mood: metadata.mood, bpm: metadata.bpm, releaseDate: metadata.releaseDate,
      explicit: metadata.explicit, tags: metadata.tags, source: metadata.source,
      audio: metadata.audio, coverArt: metadata.coverArt, description: metadata.description, metadataDescription: metadata.metadataDescription
    }]
  }
  dispatch(setNewPlayList(playlist))
  }

  if(!newPlaylist) return null

  return (
    <button type="button" aria-label={`Add ${song.title} to playlist`}
      className="
        cursor-pointer 
        hover:opacity-75 
        transition
      "
      onClick={addSongToPlaylist}
    >
      <MdPlaylistAdd className="text-neutral-300 transition-colors hover:text-white" size={20} />
    </button>
  );
}


