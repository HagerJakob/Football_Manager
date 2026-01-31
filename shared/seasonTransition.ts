import { League, Season, TableEntry } from './types';
import { createSeason } from './seasonSimulator';
import { progressTeamPlayers, generateDefaultSeasonStats, formatProgressionReport } from './playerProgression';
import { updateContracts, Contract, findExpiringContracts, PlayerWithContract } from './transferSystem';

/**
 * Interface für den Saisonübergang
 */
export interface SeasonTransition {
  previousSeason: number;
  newSeason: number;
  totalPlayerProgressions: number;
  averageProgression: number;
  contractsExpired: number;
  contractsRemaining: number;
}

/**
 * Führt alle Schritte durch, um zur nächsten Saison überzugehen
 * 
 * @param league - Die Liga
 * @param contracts - Alle aktiven Verträge
 * @param verbose - Ob detaillierte Ausgaben erfolgen sollen
 * @returns Neue Season und Transition-Informationen
 */
export function advanceToNextSeason(
  league: League,
  contracts: Contract[],
  verbose: boolean = true
): {
  newSeason: Season;
  newContracts: Contract[];
  transition: SeasonTransition;
  expiringPlayers: PlayerWithContract[];
} {
  const previousYear = league.seasonYear;
  const newYear = previousYear + 1;
  
  if (verbose) {
    console.log('\n╔════════════════════════════════════════════╗');
    console.log(`║  SAISONÜBERGANG ${previousYear} → ${newYear}`.padEnd(45) + '║');
    console.log('╚════════════════════════════════════════════╝\n');
  }
  
  // 1. FINDE AUSLAUFENDE VERTRÄGE (vor Update)
  if (verbose) {
    console.log('📋 Prüfe auslaufende Verträge...\n');
  }
  
  const expiringPlayers = findExpiringContracts(league.teams, contracts);
  
  if (verbose && expiringPlayers.length > 0) {
    console.log(`⚠️  ${expiringPlayers.length} Spieler haben auslaufende Verträge:\n`);
    for (const player of expiringPlayers) {
      console.log(`  - ${player.name.padEnd(25)} (${player.position}, OVR ${player.overall})`);
    }
    console.log('');
  }
  
  // 2. AKTUALISIERE VERTRÄGE (Laufzeiten verkürzen)
  if (verbose) {
    console.log('📝 Aktualisiere Vertragslaufzeiten...\n');
  }
  
  const contractsBefore = contracts.length;
  const newContracts = updateContracts(contracts);
  const contractsExpired = contractsBefore - newContracts.length;
  
  if (verbose) {
    console.log(`   ${contractsExpired} Verträge ausgelaufen`);
    console.log(`   ${newContracts.length} aktive Verträge verbleiben\n`);
  }
  
  // 3. SPIELERENTWICKLUNG
  if (verbose) {
    console.log('📊 Entwickle Spieler...\n');
  }
  
  let totalProgressions = 0;
  let totalPlayers = 0;
  const allProgressions = new Map<string, Map<string, number>>();
  
  for (const team of league.teams) {
    // Generiere Default-Stats für die abgelaufene Saison
    const seasonStats = generateDefaultSeasonStats(team.players);
    
    // Führe Progression durch
    const progressions = progressTeamPlayers(team.players, seasonStats);
    allProgressions.set(team.id, progressions);
    
    // Berechne Statistiken
    const teamProgression = Array.from(progressions.values()).reduce((sum, p) => sum + p, 0);
    totalProgressions += teamProgression;
    totalPlayers += team.players.length;
    
    if (verbose) {
      console.log(`   ✓ ${team.name}: ${team.players.length} Spieler`);
    }
  }
  
  const averageProgression = totalPlayers > 0 ? totalProgressions / totalPlayers : 0;
  
  if (verbose) {
    console.log(`\n   Durchschnittliche Entwicklung: ${averageProgression >= 0 ? '+' : ''}${averageProgression.toFixed(2)}\n`);
  }
  
  // 4. ZEIGE DETAILLIERTE PROGRESSIONS-BERICHTE (optional für Spieler-Team)
  // Dies kann später für das Spieler-Team aktiviert werden
  
  // 5. AKTUALISIERE LIGAJAHR
  league.seasonYear = newYear;
  
  // 6. RESET TABELLE
  league.table = [];
  
  // 7. ERSTELLE NEUE SAISON
  if (verbose) {
    console.log('🗓️  Erstelle neuen Spielplan...\n');
  }
  
  const newSeason = createSeason(league);
  
  if (verbose) {
    console.log(`   ✓ ${newSeason.matchdays.length} Spieltage generiert\n`);
  }
  
  // 8. ZUSAMMENFASSUNG
  const transition: SeasonTransition = {
    previousSeason: previousYear,
    newSeason: newYear,
    totalPlayerProgressions: totalPlayers,
    averageProgression,
    contractsExpired,
    contractsRemaining: newContracts.length
  };
  
  if (verbose) {
    console.log('╔════════════════════════════════════════════╗');
    console.log(`║  SAISON ${newYear} BEREIT                    `.padEnd(45) + '║');
    console.log('╚════════════════════════════════════════════╝\n');
    console.log(`🎮 ${league.teams.length} Teams sind einsatzbereit`);
    console.log(`⚽ ${totalPlayers} Spieler wurden entwickelt`);
    console.log(`📅 ${newSeason.matchdays.length} Spieltage warten auf dich\n`);
  }
  
  return {
    newSeason,
    newContracts,
    transition,
    expiringPlayers
  };
}

/**
 * Zeigt einen detaillierten Progressionsbericht für ein spezifisches Team
 */
export function showTeamProgressionReport(
  league: League,
  teamId: string,
  progressions: Map<string, number>
): void {
  const team = league.teams.find(t => t.id === teamId);
  
  if (!team) {
    console.log('Team nicht gefunden!');
    return;
  }
  
  console.log(`\n═══ ENTWICKLUNGSBERICHT: ${team.name.toUpperCase()} ═══`);
  console.log(formatProgressionReport(team.players, progressions));
}

/**
 * Bereitet die Off-Season vor (Transferperiode, etc.)
 */
export interface OffSeasonPhase {
  phase: 'contracts' | 'transfers' | 'preseason' | 'complete';
  description: string;
}

export function getOffSeasonPhases(): OffSeasonPhase[] {
  return [
    {
      phase: 'contracts',
      description: 'Vertragsverhandlungen mit auslaufenden Verträgen'
    },
    {
      phase: 'transfers',
      description: 'Transferperiode - Kaufen und Verkaufen von Spielern'
    },
    {
      phase: 'preseason',
      description: 'Vorbereitung - Taktik und Startelf festlegen'
    },
    {
      phase: 'complete',
      description: 'Saison starten'
    }
  ];
}

/**
 * Simuliert eine schnelle Off-Season ohne Benutzerinteraktion
 */
export function quickAdvanceToNextSeason(
  league: League,
  contracts: Contract[]
): {
  newSeason: Season;
  newContracts: Contract[];
} {
  // Stiller Übergang ohne Ausgaben
  const result = advanceToNextSeason(league, contracts, false);
  
  return {
    newSeason: result.newSeason,
    newContracts: result.newContracts
  };
}

/**
 * Erstellt einen Jahresrückblick
 */
export function createSeasonReview(
  league: League,
  finalTable: TableEntry[],
  champion: string
): string {
  let output = '\n╔════════════════════════════════════════════╗\n';
  output += `║  SAISONRÜCKBLICK ${league.seasonYear}              `.padEnd(45) + '║\n';
  output += '╚════════════════════════════════════════════╝\n\n';
  
  output += `🏆 MEISTER: ${champion}\n`;
  output += `   Punkte: ${finalTable[0].points}\n`;
  output += `   Tordifferenz: ${finalTable[0].goalDifference >= 0 ? '+' : ''}${finalTable[0].goalDifference}\n\n`;
  
  // Top 3
  output += '🥇 TOP 3:\n';
  for (let i = 0; i < Math.min(3, finalTable.length); i++) {
    const entry = finalTable[i];
    const team = league.teams.find(t => t.id === entry.teamId);
    const position = i + 1;
    const medal = ['🥇', '🥈', '🥉'][i];
    
    output += `${medal} ${position}. ${team?.name || entry.teamId}\n`;
    output += `   ${entry.points} Pkt | ${entry.won}S ${entry.drawn}U ${entry.lost}N | ${entry.goalsFor}:${entry.goalsAgainst}\n`;
  }
  
  // Torschützenkönig (simuliert)
  output += '\n⚽ TORSCHÜTZENKÖNIG:\n';
  let topScorer = league.teams[0]?.players[0];
  let topScorerTeam = league.teams[0];
  
  for (const team of league.teams) {
    for (const player of team.players) {
      if (player.position === 'ST' && (!topScorer || player.overall > topScorer.overall)) {
        topScorer = player;
        topScorerTeam = team;
      }
    }
  }
  
  if (topScorer) {
    const estimatedGoals = Math.floor(15 + (topScorer.overall - 70) * 0.5 + Math.random() * 10);
    output += `   ${topScorer.name} (${topScorerTeam?.name})\n`;
    output += `   ${estimatedGoals} Tore\n`;
  }
  
  // Abstieg (letzte 2-3 Teams)
  const relegationSpots = Math.min(3, Math.floor(league.teams.length * 0.15));
  if (relegationSpots > 0) {
    output += '\n⬇️  ABSTIEGSZONE:\n';
    for (let i = finalTable.length - relegationSpots; i < finalTable.length; i++) {
      const entry = finalTable[i];
      const team = league.teams.find(t => t.id === entry.teamId);
      output += `   ${i + 1}. ${team?.name || entry.teamId} - ${entry.points} Pkt\n`;
    }
  }
  
  output += '\n';
  
  return output;
}

/**
 * Setzt die Liga komplett zurück (für neue Karriere)
 */
export function resetLeague(league: League): void {
  league.seasonYear = 2026;
  league.table = [];
  
  // Reset Spieler auf Ursprungswerte (optional)
  // Dies würde bedeuten, Teams neu zu generieren
}
