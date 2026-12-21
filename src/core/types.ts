/** Domain types — the app's own vocabulary, independent of the API payload shape. */

export interface CharacterSummary {
  id: number;
  name: string;
  status: string;
  species: string;
  image: string;
}

export interface CharacterDetails extends CharacterSummary {
  gender: string;
  origin: string;
  location: string;
  episodeCount: number;
}

/** One page of catalog results plus the pagination facts the controls need. */
export interface CharacterPage {
  characters: CharacterSummary[];
  totalPages: number;
  totalCount: number;
}
