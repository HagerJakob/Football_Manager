import { Team, Match } from './types';
import { simulateMatch, SimulatedMatch } from './matchSimulator';

/**
 * Findet ein Team anhand seiner ID
 */
function findTeamById(teams: Team[], teamId: string): Team | undefined {
  return teams.find(team => team.id === teamId);
}

/**
 * Simuliert alle Spiele eines Spieltags
 * 
 * @param matchday - Array von Matches für den Spieltag
 * @param teams - Alle Teams der Liga
 * @returns Array von simulierten Matches mit vollständigen Statistiken
 */
export function simulateMatchday(matchday: Match[], teams: Team[]): SimulatedMatch[] {
  const results: SimulatedMatch[] = [];
  
  for (const match of matchday) {
    // Überspringe bereits gespielte Spiele
    if (match.played) {
      continue;
    }
    
    // Finde die beiden Teams
    const homeTeam = findTeamById(teams, match.homeTeamId);
    const awayTeam = findTeamById(teams, match.awayTeamId);
    
    if (!homeTeam || !awayTeam) {
      console.error(`Team nicht gefunden: ${match.homeTeamId} oder ${match.awayTeamId}`);
      continue;
    }
    
    // Simuliere das Spiel
    const result = simulateMatch(homeTeam, awayTeam);
    results.push(result);
  }
  
  return results;
}

/**
 * Simuliert alle Spiele mehrerer Spieltage
 * 
 * @param matchdays - Array von Spieltagen (jeder Spieltag ist ein Array von Matches)
 * @param teams - Alle Teams der Liga
 * @returns Array von Arrays mit simulierten Matches
 */
export function simulateMultipleMatchdays(
  matchdays: Match[][],
  teams: Team[]
): SimulatedMatch[][] {
  const allResults: SimulatedMatch[][] = [];
  
  for (const matchday of matchdays) {
    const results = simulateMatchday(matchday, teams);
    allResults.push(results);
  }
  
  return allResults;
}

/**
 * Gibt eine formatierte Zusammenfassung eines Spieltags aus
 */
export function formatMatchdayResults(
  results: SimulatedMatch[],
  teams: Team[],
  matchdayNumber: number
): string {
  let output = `\n=== ${matchdayNumber}. Spieltag ===\n\n`;
  
  for (const result of results) {
    const homeTeam = findTeamById(teams, result.homeTeamId);
    const awayTeam = findTeamById(teams, result.awayTeamId);
    
    if (!homeTeam || !awayTeam) continue;
    
    const homeName = homeTeam.name.padEnd(25);
    const awayName = awayTeam.name.padStart(25);
    const score = `${result.goalsHome}:${result.goalsAway}`;
    
    output += `${homeName} ${score.padStart(5)} ${awayName}\n`;
    
    // Optional: Zeige xG-Werte
    const xgHome = result.statistics.xG.home.toFixed(2);
    const xgAway = result.statistics.xG.away.toFixed(2);
    output += `${' '.repeat(25)} (xG: ${xgHome} - ${xgAway})\n\n`;
  }
  
  return output;
}

/**
 * Gibt eine detaillierte Zusammenfassung eines einzelnen Spiels aus
 */
export function formatDetailedMatchResult(
  result: SimulatedMatch,
  homeTeam: Team,
  awayTeam: Team
): string {
  let output = `\n=== ${homeTeam.name} vs ${awayTeam.name} ===\n`;
  output += `Endergebnis: ${result.goalsHome}:${result.goalsAway}\n\n`;
  
  output += `Statistiken:\n`;
  output += `Ballbesitz: ${result.statistics.possession.home}% - ${result.statistics.possession.away}%\n`;
  output += `Schüsse: ${result.statistics.shots.home} - ${result.statistics.shots.away}\n`;
  output += `Schüsse aufs Tor: ${result.statistics.shotsOnTarget.home} - ${result.statistics.shotsOnTarget.away}\n`;
  output += `Expected Goals: ${result.statistics.xG.home.toFixed(2)} - ${result.statistics.xG.away.toFixed(2)}\n`;
  output += `Ecken: ${result.statistics.corners.home} - ${result.statistics.corners.away}\n`;
  output += `Fouls: ${result.statistics.fouls.home} - ${result.statistics.fouls.away}\n`;
  output += `Gelbe Karten: ${result.statistics.yellowCards.home} - ${result.statistics.yellowCards.away}\n`;
  output += `Rote Karten: ${result.statistics.redCards.home} - ${result.statistics.redCards.away}\n`;
  
  if (result.events.length > 0) {
    output += `\nSpielgeschehen:\n`;
    for (const event of result.events) {
      const teamName = event.teamId === homeTeam.id ? homeTeam.name : awayTeam.name;
      
      switch (event.type) {
        case 'goal':
          output += `${event.minute}' ⚽ TOR! ${event.playerName} (${teamName})\n`;
          break;
        case 'yellow_card':
          output += `${event.minute}' 🟨 Gelbe Karte für ${event.playerName} (${teamName})\n`;
          break;
        case 'red_card':
          output += `${event.minute}' 🟥 Rote Karte für ${event.playerName} (${teamName})\n`;
          break;
        case 'injury':
          output += `${event.minute}' 🏥 Verletzung: ${event.playerName} (${teamName})\n`;
          break;
      }
    }
  }
  
  return output;
}

/**
 * Aktualisiert Match-Objekte mit Simulationsergebnissen
 * Nützlich, um die Original-Match-Objekte mit den Ergebnissen zu aktualisieren
 */
export function applySimulationResults(
  originalMatches: Match[],
  simulatedResults: SimulatedMatch[]
): void {
  for (let i = 0; i < originalMatches.length && i < simulatedResults.length; i++) {
    originalMatches[i].goalsHome = simulatedResults[i].goalsHome;
    originalMatches[i].goalsAway = simulatedResults[i].goalsAway;
    originalMatches[i].played = true;
  }
}
