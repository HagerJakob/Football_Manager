import { Match, TableEntry } from './types';

/**
 * Findet einen Tabelleneintrag für ein Team, erstellt ihn falls nicht vorhanden
 */
function findOrCreateTableEntry(table: TableEntry[], teamId: string): TableEntry {
  let entry = table.find(e => e.teamId === teamId);
  
  if (!entry) {
    entry = {
      teamId,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
      points: 0
    };
    table.push(entry);
  }
  
  return entry;
}

/**
 * Aktualisiert die Ligatabelle basierend auf einem Spielergebnis
 * 
 * @param table - Die aktuelle Tabelle (wird modifiziert)
 * @param matchResult - Das Spielergebnis
 */
export function updateTable(table: TableEntry[], matchResult: Match): void {
  if (!matchResult.played) {
    return; // Spiel wurde noch nicht gespielt
  }
  
  // Finde oder erstelle Tabelleneinträge
  const homeEntry = findOrCreateTableEntry(table, matchResult.homeTeamId);
  const awayEntry = findOrCreateTableEntry(table, matchResult.awayTeamId);
  
  // Erhöhe gespielte Spiele
  homeEntry.played++;
  awayEntry.played++;
  
  // Trage Tore ein
  homeEntry.goalsFor += matchResult.goalsHome;
  homeEntry.goalsAgainst += matchResult.goalsAway;
  awayEntry.goalsFor += matchResult.goalsAway;
  awayEntry.goalsAgainst += matchResult.goalsHome;
  
  // Bestimme Ergebnis und vergebe Punkte
  if (matchResult.goalsHome > matchResult.goalsAway) {
    // Heimsieg
    homeEntry.won++;
    homeEntry.points += 3;
    awayEntry.lost++;
  } else if (matchResult.goalsHome < matchResult.goalsAway) {
    // Auswärtssieg
    awayEntry.won++;
    awayEntry.points += 3;
    homeEntry.lost++;
  } else {
    // Unentschieden
    homeEntry.drawn++;
    homeEntry.points += 1;
    awayEntry.drawn++;
    awayEntry.points += 1;
  }
  
  // Berechne Tordifferenz
  homeEntry.goalDifference = homeEntry.goalsFor - homeEntry.goalsAgainst;
  awayEntry.goalDifference = awayEntry.goalsFor - awayEntry.goalsAgainst;
}

/**
 * Aktualisiert die Tabelle mit mehreren Spielergebnissen
 */
export function updateTableBulk(table: TableEntry[], matches: Match[]): void {
  for (const match of matches) {
    updateTable(table, match);
  }
}

/**
 * Sortiert die Tabelle nach Bundesliga-Regeln
 * 1. Punkte
 * 2. Tordifferenz
 * 3. Erzielte Tore
 * 4. Team-ID (alphabetisch) als Tiebreaker
 */
export function sortTable(table: TableEntry[]): TableEntry[] {
  return [...table].sort((a, b) => {
    // 1. Nach Punkten (absteigend)
    if (b.points !== a.points) {
      return b.points - a.points;
    }
    
    // 2. Nach Tordifferenz (absteigend)
    if (b.goalDifference !== a.goalDifference) {
      return b.goalDifference - a.goalDifference;
    }
    
    // 3. Nach erzielten Toren (absteigend)
    if (b.goalsFor !== a.goalsFor) {
      return b.goalsFor - a.goalsFor;
    }
    
    // 4. Alphabetisch nach Team-ID
    return a.teamId.localeCompare(b.teamId);
  });
}

/**
 * Gibt die Tabellenposition eines Teams zurück
 */
export function getTeamPosition(table: TableEntry[], teamId: string): number {
  const sortedTable = sortTable(table);
  const index = sortedTable.findIndex(entry => entry.teamId === teamId);
  return index + 1; // Position ist 1-basiert
}

/**
 * Erstellt eine formatierte Tabellenansicht als String
 */
export function formatTable(table: TableEntry[], teamNames?: Map<string, string>): string {
  const sortedTable = sortTable(table);
  
  let output = 'Pos | Team                | Sp | S  | U  | N  | Tore    | Diff | Pkt\n';
  output += '----+---------------------+----+----+----+----+---------+------+-----\n';
  
  sortedTable.forEach((entry, index) => {
    const teamName = teamNames?.get(entry.teamId) || entry.teamId;
    const pos = (index + 1).toString().padStart(2);
    const name = teamName.substring(0, 19).padEnd(19);
    const played = entry.played.toString().padStart(2);
    const won = entry.won.toString().padStart(2);
    const drawn = entry.drawn.toString().padStart(2);
    const lost = entry.lost.toString().padStart(2);
    const goals = `${entry.goalsFor}:${entry.goalsAgainst}`.padStart(7);
    const diff = entry.goalDifference >= 0 
      ? `+${entry.goalDifference}`.padStart(4)
      : entry.goalDifference.toString().padStart(4);
    const points = entry.points.toString().padStart(3);
    
    output += `${pos}  | ${name} | ${played} | ${won} | ${drawn} | ${lost} | ${goals} | ${diff} | ${points}\n`;
  });
  
  return output;
}
