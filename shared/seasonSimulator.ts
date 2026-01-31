import { League, Season, Match, TableEntry } from './types';
import { simulateMatchday, formatMatchdayResults, applySimulationResults } from './matchdaySimulator';
import { updateTable, sortTable, formatTable } from './tableManager';

/**
 * Generiert einen Spielplan für eine Liga (Hin- und Rückrunde)
 */
export function generateSchedule(league: League): Match[][] {
  const teams = league.teams;
  const numTeams = teams.length;
  
  if (numTeams % 2 !== 0) {
    throw new Error('Liga muss eine gerade Anzahl an Teams haben');
  }
  
  const matchdays: Match[][] = [];
  const numMatchdays = (numTeams - 1) * 2; // Hin- und Rückrunde
  
  // Erstelle eine Liste von Team-IDs
  const teamIds = teams.map(team => team.id);
  
  // Generiere Hinrunde
  for (let round = 0; round < numTeams - 1; round++) {
    const matchday: Match[] = [];
    
    for (let match = 0; match < numTeams / 2; match++) {
      const home = (round + match) % (numTeams - 1);
      const away = (numTeams - 1 - match + round) % (numTeams - 1);
      
      const homeIndex = match === 0 ? numTeams - 1 : home;
      const awayIndex = away;
      
      matchday.push({
        homeTeamId: teamIds[homeIndex],
        awayTeamId: teamIds[awayIndex],
        goalsHome: 0,
        goalsAway: 0,
        played: false
      });
    }
    
    matchdays.push(matchday);
  }
  
  // Generiere Rückrunde (vertausche Heim und Auswärts)
  for (let round = 0; round < numTeams - 1; round++) {
    const matchday: Match[] = [];
    
    for (const match of matchdays[round]) {
      matchday.push({
        homeTeamId: match.awayTeamId,
        awayTeamId: match.homeTeamId,
        goalsHome: 0,
        goalsAway: 0,
        played: false
      });
    }
    
    matchdays.push(matchday);
  }
  
  return matchdays;
}

/**
 * Erstellt eine Season aus einer Liga
 */
export function createSeason(league: League): Season {
  const matchdays = generateSchedule(league);
  
  return {
    leagueId: league.id,
    matchdays,
    currentMatchday: 0
  };
}

/**
 * Simuliert eine komplette Saison
 * 
 * @param league - Die Liga
 * @param verbose - Ob detaillierte Ausgaben erfolgen sollen
 * @returns Die finale Tabelle und der Meister
 */
export function runSeason(
  league: League,
  verbose: boolean = true
): {
  finalTable: TableEntry[];
  champion: string;
  season: Season;
} {
  // Erstelle Season
  const season = createSeason(league);
  
  // Initialisiere Tabelle
  const table: TableEntry[] = [];
  
  // Erstelle Team-Namen-Map für Ausgabe
  const teamNames = new Map<string, string>();
  league.teams.forEach(team => teamNames.set(team.id, team.name));
  
  if (verbose) {
    console.log(`\n╔════════════════════════════════════════════╗`);
    console.log(`║  ${league.name} ${league.seasonYear}`.padEnd(45) + '║');
    console.log(`║  ${league.teams.length} Teams - ${season.matchdays.length} Spieltage`.padEnd(45) + '║');
    console.log(`╚════════════════════════════════════════════╝\n`);
  }
  
  // Simuliere jeden Spieltag
  for (let i = 0; i < season.matchdays.length; i++) {
    const matchday = season.matchdays[i];
    season.currentMatchday = i + 1;
    
    if (verbose) {
      console.log(`\n🏟️  Simuliere ${i + 1}. Spieltag...`);
    }
    
    // Simuliere alle Spiele des Spieltags
    const results = simulateMatchday(matchday, league.teams);
    
    // Übertrage Ergebnisse
    applySimulationResults(matchday, results);
    
    // Aktualisiere Tabelle
    for (const result of results) {
      updateTable(table, result);
    }
    
    if (verbose) {
      // Zeige Ergebnisse
      console.log(formatMatchdayResults(results, league.teams, i + 1));
      
      // Zeige aktuelle Tabelle (nur Top 5)
      if (i === season.matchdays.length - 1 || i % 5 === 4) {
        console.log('📊 Aktuelle Tabelle:');
        const sortedTable = sortTable(table);
        const topTeams = sortedTable.slice(0, Math.min(5, sortedTable.length));
        
        topTeams.forEach((entry, index) => {
          const name = teamNames.get(entry.teamId) || entry.teamId;
          console.log(
            `${(index + 1).toString().padStart(2)}. ${name.padEnd(25)} ` +
            `${entry.points} Pkt (${entry.won}-${entry.drawn}-${entry.lost}) ` +
            `${entry.goalsFor}:${entry.goalsAgainst}`
          );
        });
        
        console.log('');
      }
    }
  }
  
  // Finale Tabelle
  const finalTable = sortTable(table);
  const championId = finalTable[0].teamId;
  const championName = teamNames.get(championId) || championId;
  
  if (verbose) {
    console.log('\n╔════════════════════════════════════════════╗');
    console.log('║          SAISON BEENDET                    ║');
    console.log('╚════════════════════════════════════════════╝\n');
    console.log('🏆 FINALE TABELLE:\n');
    console.log(formatTable(finalTable, teamNames));
    console.log(`\n🎉 ${championName.toUpperCase()} IST MEISTER! 🎉`);
    console.log(`Punkte: ${finalTable[0].points}`);
    console.log(`Tore: ${finalTable[0].goalsFor}:${finalTable[0].goalsAgainst} (Diff: ${finalTable[0].goalDifference})`);
    console.log(`Bilanz: ${finalTable[0].won} Siege, ${finalTable[0].drawn} Unentschieden, ${finalTable[0].lost} Niederlagen\n`);
  }
  
  return {
    finalTable,
    champion: championName,
    season
  };
}

/**
 * Simuliert nur einen einzelnen Spieltag einer laufenden Saison
 */
export function simulateSingleMatchday(
  season: Season,
  league: League,
  table: TableEntry[]
): void {
  if (season.currentMatchday >= season.matchdays.length) {
    throw new Error('Saison ist bereits beendet');
  }
  
  const matchday = season.matchdays[season.currentMatchday];
  const results = simulateMatchday(matchday, league.teams);
  
  applySimulationResults(matchday, results);
  
  for (const result of results) {
    updateTable(table, result);
  }
  
  season.currentMatchday++;
}

/**
 * Prüft, ob die Saison beendet ist
 */
export function isSeasonComplete(season: Season): boolean {
  return season.currentMatchday >= season.matchdays.length;
}

/**
 * Gibt Saisonstatistiken zurück
 */
export function getSeasonStats(table: TableEntry[]): {
  mostGoals: { teamId: string; goals: number };
  fewestGoals: { teamId: string; goals: number };
  bestDefense: { teamId: string; goalsAgainst: number };
  worstDefense: { teamId: string; goalsAgainst: number };
  mostWins: { teamId: string; wins: number };
} {
  const sorted = [...table];
  
  const mostGoalsTeam = sorted.reduce((prev, curr) => 
    curr.goalsFor > prev.goalsFor ? curr : prev
  );
  
  const fewestGoalsTeam = sorted.reduce((prev, curr) => 
    curr.goalsFor < prev.goalsFor ? curr : prev
  );
  
  const bestDefenseTeam = sorted.reduce((prev, curr) => 
    curr.goalsAgainst < prev.goalsAgainst ? curr : prev
  );
  
  const worstDefenseTeam = sorted.reduce((prev, curr) => 
    curr.goalsAgainst > prev.goalsAgainst ? curr : prev
  );
  
  const mostWinsTeam = sorted.reduce((prev, curr) => 
    curr.won > prev.won ? curr : prev
  );
  
  return {
    mostGoals: { teamId: mostGoalsTeam.teamId, goals: mostGoalsTeam.goalsFor },
    fewestGoals: { teamId: fewestGoalsTeam.teamId, goals: fewestGoalsTeam.goalsFor },
    bestDefense: { teamId: bestDefenseTeam.teamId, goalsAgainst: bestDefenseTeam.goalsAgainst },
    worstDefense: { teamId: worstDefenseTeam.teamId, goalsAgainst: worstDefenseTeam.goalsAgainst },
    mostWins: { teamId: mostWinsTeam.teamId, wins: mostWinsTeam.won }
  };
}
