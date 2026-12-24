import { Routes, Route } from "react-router-dom";
import { store } from "./state/store";
import { Provider } from "react-redux";
import GlobalWrapper from "./wrappers/GlobalWrapper";
import Notification from "./components/common/Notification/Notification";
import { Home } from "./pages/Home/Home";
import { Layout } from "./components/layout/Layout";
import ModalProvider from "./wrappers/ModalProvider";
import { Search } from "./pages/Search/Search";
import ToasterProvider from "./wrappers/ToasterProvider";
import { Liked } from "./pages/Liked/Liked";
import { Library } from "./pages/Library/Library";
import { Playlists } from "./pages/Playlists/Playlists";
import { SmartPlaylists } from "./pages/Playlists/SmartPlaylists";
import { Playlist } from "./pages/Playlist/Playlist";
import { Newest } from "./pages/Newest/Newest";

import { RecentlyPlayed } from './pages/Home/RecentlyPlayed';
import { Following } from './pages/Artist/Following';
import { Artist } from './pages/Artist/Artist';
import { Album } from './pages/Album/Album';
import { PublishAlbum } from "./pages/Album/PublishAlbum";
import { Changelog } from './pages/Changelog/Changelog';
import { PrivateCollections } from './pages/PrivateCollections/PrivateCollections';

function App() {
  return (
    <Provider store={store}>
      <Notification />
      <GlobalWrapper>
        <ModalProvider />
        <ToasterProvider />
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/recently-played" element={<RecentlyPlayed />} />
            <Route path="/search" element={<Search />} />
            <Route path="/private-collections" element={<PrivateCollections />} />
            <Route path="/changelog" element={<Changelog />} />
            <Route path="/playlists" element={<Playlists />} />
            <Route path="/playlists/smart" element={<SmartPlaylists />} />
            <Route path="/playlists/:name/:playlistId" element={<Playlist />} />
            <Route path="/following" element={<Following />} />
            <Route path="/artist/:name" element={<Artist />} />
            <Route path="/album/:name" element={<Album />} />
            <Route path="/liked" element={<Liked />} />
            <Route path="/library" element={<Library />} />
            <Route path="/library/publish" element={<PublishAlbum />} />
            <Route path="/newest" element={<Newest />} />
          </Routes>
        </Layout>
      </GlobalWrapper>
    </Provider>
  );
}

export default App;
