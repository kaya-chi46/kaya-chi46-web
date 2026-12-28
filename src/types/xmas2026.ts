export interface XmasImage {
  src: string
  alt: string
}

export interface XmasSong {
  title: string
  credits: string
  comment: string
  youtubeVideoId: string
  images: XmasImage[]
}

export interface XmasDay<Song = XmasSong> {
  date: string
  songs: (Song | null)[]
}
