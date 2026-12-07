export interface Credit {
  artist: string;
  licence: string;
  licenceUrl: string;
  sourceUrl: string;
}

export interface Song extends Credit {
  id: string;
  title: string;
  seconds: number;
  audioUrl: string;
}
