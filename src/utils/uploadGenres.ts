// Stable publisher labels. Historical genre text remains untouched.
export const uploadGenres = {
  'Popular styles': [
    'Alternative', 'Blues', 'Classical', 'Country', 'Dance', 'Electronic', 'Folk',
    'Hip-Hop', 'Jazz', 'Metal', 'Pop', 'Punk', 'R&B/Soul', 'Reggae', 'Rock', 'Singer-Songwriter'
  ],
  'Dance and electronic': [
    'Ambient', 'Breakbeat', 'Chillout', 'Dance-Pop', 'Disco', 'Downtempo', 'Drum and Bass',
    'Dubstep', 'EDM', 'Experimental Electronic', 'Future Bass', 'House', 'Industrial',
    'Italo-Disco', 'New Age', 'Synthwave', 'Techno', 'Trance', 'Trip Hop', 'UK Garage', 'Wave'
  ],
  'Rock, metal and indie': [
    'Alternative Metal', 'Alternative Rock', 'Black Metal', 'Blues Rock', 'Classic Rock',
    'Emo', 'Experimental Rock', 'Grunge', 'Hard Rock', 'Hardcore', 'Heavy Metal', 'Indie Pop',
    'Indie Rock', 'Jam Band', 'New Wave', 'Nu Metal', 'Pop Punk', 'Pop/Rock', 'Post-Rock',
    'Progressive Rock', 'Psychedelic Pop', 'Psychedelic Rock', 'Punk Rock', 'Soft Rock', 'Stoner Rock'
  ],
  'Hip-hop, jazz and soul': [
    'Funk', 'Gospel', 'Latin Jazz', 'Lo-Fi Hip-Hop', 'Neo Soul', 'Rap', 'Soul', 'Swing', 'Trap'
  ],
  'Roots and global styles': [
    'Acoustic Blues', 'Afrobeats', 'Bluegrass', 'Bossa Nova', 'Dancehall', 'Dub', 'French Pop',
    'K-Pop', 'Latin', 'Morna', 'Pop Latino', 'Reggaeton', 'Semba', 'Worldwide'
  ],
  'More styles': [
    'Acoustic', 'Christian', 'Classical Crossover', 'Contemporary Christian', 'Easy Listening',
    'Instrumental', 'Medieval', 'Orchestral', 'Sophisti-Pop', 'Soundtrack', 'Spoken Word',
    'Traditional Pop', 'Other'
  ]
};

const choices = new Set(Object.values(uploadGenres).flat());
export const isUploadGenre = (genre: string) => choices.has(genre);
