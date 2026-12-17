
import usePlayer from "./usePlayer";
import { Song } from "../types";

const useOnPlay = (songs: Song[]) => {
  const player = usePlayer();


  const onPlay = (id: string) => {


    const song = songs.find((item) => item.id === id);
    if (song) player.startTrack(song, songs);
  }

  return onPlay;
};

export default useOnPlay;
