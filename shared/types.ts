export interface Player {
  id: string;
  name: string;
  age: number;
  position: string;
  overall: number;
  potential: number;
  form: number;
  morale: number;
  stamina: number;
}

export interface Team {
  id: string;
  name: string;
  country: string;
  budget: number;
  players: Player[];
  tactic: string;
}

export interface TableEntry {
  teamId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}

export interface League {
  id: string;
  name: string;
  seasonYear: number;
  teams: Team[];
  table: TableEntry[];
}

export interface Match {
  homeTeamId: string;
  awayTeamId: string;
  goalsHome: number;
  goalsAway: number;
  played: boolean;
}

export interface Season {
  leagueId: string;
  matchdays: Match[][];
  currentMatchday: number;
}
