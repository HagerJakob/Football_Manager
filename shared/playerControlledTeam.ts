import { Team, Player } from './types';

/**
 * Interface für ein vom Spieler kontrolliertes Team
 */
export interface PlayerControlledTeam extends Team {
  isPlayerControlled: boolean;
  startingEleven: string[]; // Array von Player-IDs
  bench: string[]; // Array von Player-IDs für die Bank
  captain?: string; // Captain Player-ID
  formation: string; // z.B. "4-4-2"
}

/**
 * Validiert, ob eine Formation gültig ist
 */
const VALID_FORMATIONS = [
  '4-4-2', '4-3-3', '4-2-3-1', '3-5-2', 
  '5-3-2', '4-1-4-1', '3-4-3', '4-5-1'
];

export function isValidFormation(formation: string): boolean {
  return VALID_FORMATIONS.includes(formation);
}

/**
 * Erstellt ein spielergesteuertes Team aus einem normalen Team
 */
export function makePlayerControlled(team: Team): PlayerControlledTeam {
  // Wähle automatisch die besten 11 Spieler als Startelf
  const sortedPlayers = [...team.players].sort((a, b) => b.overall - a.overall);
  const startingEleven = sortedPlayers.slice(0, 11).map(p => p.id);
  const bench = sortedPlayers.slice(11).map(p => p.id);
  
  return {
    ...team,
    isPlayerControlled: true,
    startingEleven,
    bench,
    captain: startingEleven[0], // Bester Spieler als Captain
    formation: team.tactic
  };
}

/**
 * Setzt die Startelf für ein spielergesteuertes Team
 * 
 * @param team - Das spielergesteuerte Team
 * @param playerIds - Array von genau 11 Player-IDs
 * @returns true bei Erfolg, false bei Fehler
 */
export function setStartingEleven(
  team: PlayerControlledTeam,
  playerIds: string[]
): { success: boolean; error?: string } {
  // Validierung: Genau 11 Spieler
  if (playerIds.length !== 11) {
    return {
      success: false,
      error: `Startelf muss genau 11 Spieler haben (aktuell: ${playerIds.length})`
    };
  }
  
  // Validierung: Alle Spieler müssen zum Team gehören
  const teamPlayerIds = new Set(team.players.map(p => p.id));
  const invalidPlayers = playerIds.filter(id => !teamPlayerIds.has(id));
  
  if (invalidPlayers.length > 0) {
    return {
      success: false,
      error: `Ungültige Spieler-IDs: ${invalidPlayers.join(', ')}`
    };
  }
  
  // Validierung: Keine Duplikate
  const uniqueIds = new Set(playerIds);
  if (uniqueIds.size !== playerIds.length) {
    return {
      success: false,
      error: 'Spieler dürfen nicht mehrfach in der Startelf sein'
    };
  }
  
  // Setze Startelf
  team.startingEleven = [...playerIds];
  
  // Aktualisiere Bank (alle anderen Spieler)
  team.bench = team.players
    .filter(p => !playerIds.includes(p.id))
    .map(p => p.id);
  
  return { success: true };
}

/**
 * Setzt die Taktik/Formation für ein Team
 */
export function setTactic(
  team: PlayerControlledTeam,
  tactic: string
): { success: boolean; error?: string } {
  if (!isValidFormation(tactic)) {
    return {
      success: false,
      error: `Ungültige Formation. Gültig sind: ${VALID_FORMATIONS.join(', ')}`
    };
  }
  
  team.tactic = tactic;
  team.formation = tactic;
  
  return { success: true };
}

/**
 * Setzt den Kapitän
 */
export function setCaptain(
  team: PlayerControlledTeam,
  playerId: string
): { success: boolean; error?: string } {
  // Prüfe, ob Spieler in Startelf ist
  if (!team.startingEleven.includes(playerId)) {
    return {
      success: false,
      error: 'Kapitän muss in der Startelf sein'
    };
  }
  
  team.captain = playerId;
  return { success: true };
}

/**
 * Wechselt zwei Spieler (Startelf <-> Bank)
 */
export function substitutePlayer(
  team: PlayerControlledTeam,
  playerOutId: string,
  playerInId: string
): { success: boolean; error?: string } {
  // Prüfe, ob playerOut in Startelf ist
  const outIndex = team.startingEleven.indexOf(playerOutId);
  if (outIndex === -1) {
    return {
      success: false,
      error: 'Auszuwechselnder Spieler ist nicht in der Startelf'
    };
  }
  
  // Prüfe, ob playerIn auf der Bank ist
  const inIndex = team.bench.indexOf(playerInId);
  if (inIndex === -1) {
    return {
      success: false,
      error: 'Einzuwechselnder Spieler ist nicht auf der Bank'
    };
  }
  
  // Führe Wechsel durch
  team.startingEleven[outIndex] = playerInId;
  team.bench[inIndex] = playerOutId;
  
  // Wenn ausgewechselter Spieler Captain war, Captain zurücksetzen
  if (team.captain === playerOutId) {
    team.captain = team.startingEleven[0];
  }
  
  return { success: true };
}

/**
 * Gibt die Startelf als Player-Objekte zurück
 */
export function getStartingElevenPlayers(team: PlayerControlledTeam): Player[] {
  return team.startingEleven
    .map(id => team.players.find(p => p.id === id))
    .filter(p => p !== undefined) as Player[];
}

/**
 * Gibt die Bank als Player-Objekte zurück
 */
export function getBenchPlayers(team: PlayerControlledTeam): Player[] {
  return team.bench
    .map(id => team.players.find(p => p.id === id))
    .filter(p => p !== undefined) as Player[];
}

/**
 * Formatiert die Startelf zur Anzeige
 */
export function formatStartingEleven(team: PlayerControlledTeam): string {
  const players = getStartingElevenPlayers(team);
  
  let output = `\n=== Startelf: ${team.name} ===\n`;
  output += `Formation: ${team.formation}\n\n`;
  
  players.forEach((player, index) => {
    const captainMark = team.captain === player.id ? ' (C)' : '';
    output += `${(index + 1).toString().padStart(2)}. ${player.position.padEnd(3)} `;
    output += `${player.name.padEnd(25)} `;
    output += `OVR: ${player.overall.toString().padStart(2)} `;
    output += `Form: ${player.form.toString().padStart(2)}${captainMark}\n`;
  });
  
  output += `\nBank:\n`;
  const bench = getBenchPlayers(team);
  bench.slice(0, 7).forEach((player, index) => {
    output += `${(index + 12).toString().padStart(2)}. ${player.position.padEnd(3)} `;
    output += `${player.name.padEnd(25)} `;
    output += `OVR: ${player.overall.toString().padStart(2)}\n`;
  });
  
  return output;
}

/**
 * Schlägt eine optimale Startelf basierend auf Overall vor
 */
export function suggestStartingEleven(team: PlayerControlledTeam): string[] {
  // Sortiere Spieler nach Overall
  const sortedPlayers = [...team.players].sort((a, b) => b.overall - a.overall);
  return sortedPlayers.slice(0, 11).map(p => p.id);
}

/**
 * Schlägt eine Startelf basierend auf Form vor
 */
export function suggestStartingElevenByForm(team: PlayerControlledTeam): string[] {
  // Sortiere Spieler nach Form
  const sortedPlayers = [...team.players].sort((a, b) => b.form - a.form);
  return sortedPlayers.slice(0, 11).map(p => p.id);
}

/**
 * Validiert die Startelf auf Positionsbasis (optional, für erweiterte Validierung)
 */
export function validateFormationPositions(
  team: PlayerControlledTeam
): { valid: boolean; warnings: string[] } {
  const players = getStartingElevenPlayers(team);
  const warnings: string[] = [];
  
  // Zähle Positionen
  const positionCounts: Record<string, number> = {};
  players.forEach(player => {
    positionCounts[player.position] = (positionCounts[player.position] || 0) + 1;
  });
  
  // Prüfe ob mindestens 1 Torhüter
  const goalkeepers = positionCounts['TW'] || 0;
  if (goalkeepers < 1) {
    warnings.push('⚠️ Kein Torhüter in der Startelf!');
  } else if (goalkeepers > 1) {
    warnings.push('⚠️ Mehr als ein Torhüter in der Startelf!');
  }
  
  // Prüfe ob mindestens 3 Verteidiger
  const defenders = (positionCounts['LV'] || 0) + (positionCounts['IV'] || 0) + (positionCounts['RV'] || 0);
  if (defenders < 3) {
    warnings.push('⚠️ Zu wenige Verteidiger (mindestens 3 empfohlen)');
  }
  
  // Prüfe ob mindestens 1 Stürmer
  const forwards = positionCounts['ST'] || 0;
  if (forwards < 1) {
    warnings.push('⚠️ Kein Stürmer in der Startelf!');
  }
  
  return {
    valid: warnings.length === 0,
    warnings
  };
}
