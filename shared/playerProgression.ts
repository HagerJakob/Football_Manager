import { Player } from './types';

/**
 * Interface für Spielerstatistiken über eine Saison
 */
export interface PlayerSeasonStats {
  playerId: string;
  gamesPlayed: number;
  minutesPlayed: number;
  goals: number;
  assists: number;
  injuries: number;
  yellowCards: number;
  redCards: number;
}

/**
 * Berechnet die Entwicklung eines Spielers nach einer Saison
 * 
 * @param player - Der Spieler
 * @param stats - Saisonstatistiken (optional, Standard = durchschnittliche Einsatzzeit)
 * @returns Änderung des Overall-Werts (kann negativ sein)
 */
export function calculatePlayerProgression(
  player: Player,
  stats?: PlayerSeasonStats
): number {
  let progression = 0;
  
  // 1. ALTERS-FAKTOR
  let ageFactor = 0;
  
  if (player.age <= 21) {
    ageFactor = 3; // +3 für sehr junge Spieler
  } else if (player.age <= 24) {
    ageFactor = 2; // +2 für junge Spieler
  } else if (player.age <= 27) {
    ageFactor = 1; // +1 für Spieler in besten Jahren
  } else if (player.age <= 29) {
    ageFactor = 0; // Neutral
  } else if (player.age <= 32) {
    ageFactor = -1; // -1 für ältere Spieler
  } else if (player.age <= 34) {
    ageFactor = -2; // -2 für alte Spieler
  } else {
    ageFactor = -3; // -3 für sehr alte Spieler
  }
  
  progression += ageFactor;
  
  // 2. EINSATZZEIT-FAKTOR
  if (stats) {
    const gamesPlayed = stats.gamesPlayed;
    const maxGames = 38; // Annahme: ~38 Saisonspiele
    const playedRatio = gamesPlayed / maxGames;
    
    let playtimeFactor = 0;
    
    if (playedRatio >= 0.7) {
      // Viel Spielzeit: +2
      playtimeFactor = 2;
    } else if (playedRatio >= 0.4) {
      // Durchschnittliche Spielzeit: +1
      playtimeFactor = 1;
    } else if (playedRatio >= 0.2) {
      // Wenig Spielzeit: 0
      playtimeFactor = 0;
    } else {
      // Sehr wenig Spielzeit: -1
      playtimeFactor = -1;
    }
    
    progression += playtimeFactor;
    
    // 3. VERLETZUNGS-FAKTOR
    if (stats.injuries > 0) {
      progression -= stats.injuries * 1; // -1 pro Verletzung
    }
  } else {
    // Keine Stats vorhanden: Annahme durchschnittliche Spielzeit
    progression += 1;
  }
  
  // 4. POTENTIAL-BEGRENZUNG
  const potentialGap = player.potential - player.overall;
  
  if (potentialGap <= 0) {
    // Spieler hat Potential erreicht oder überschritten
    if (progression > 0) {
      progression = Math.min(progression, 1); // Max +1 wenn Potential erreicht
    }
  } else if (potentialGap <= 3) {
    // Nahe am Potential: Reduziere Progression
    progression = Math.round(progression * 0.5);
  } else if (potentialGap >= 10) {
    // Weit vom Potential entfernt: Erhöhe Progression für junge Talente
    if (player.age <= 21) {
      progression += 1;
    }
  }
  
  // 5. ZUFALLSFAKTOR (±1)
  const randomFactor = Math.random() < 0.3 ? (Math.random() < 0.5 ? -1 : 1) : 0;
  progression += randomFactor;
  
  // 6. BEGRENZE EXTREME WERTE
  progression = Math.max(-5, Math.min(5, progression));
  
  // 7. STELLE SICHER, DASS SPIELER NICHT ÜBER POTENTIAL + 2 GEHEN
  if (progression > 0 && player.overall + progression > player.potential + 2) {
    progression = Math.max(0, player.potential + 2 - player.overall);
  }
  
  return progression;
}

/**
 * Wendet die Progression auf einen Spieler an
 */
export function applyProgression(player: Player, progression: number): void {
  player.overall = Math.max(40, Math.min(99, player.overall + progression));
  
  // Erhöhe Alter
  player.age++;
  
  // Aktualisiere Potential für ältere Spieler (sinkt mit Alter)
  if (player.age >= 30) {
    player.potential = Math.max(player.overall, player.potential - 1);
  }
}

/**
 * Aktualisiert Form und Moral basierend auf Saison-Performance
 */
export function updateFormAndMorale(
  player: Player,
  stats?: PlayerSeasonStats
): void {
  if (!stats) {
    // Keine Stats: Leichte Regression zu Durchschnitt
    player.form = Math.round((player.form * 0.7) + (85 * 0.3));
    player.morale = Math.round((player.morale * 0.7) + (85 * 0.3));
    player.stamina = 100; // Volle Stamina nach Saison
    return;
  }
  
  // Form basierend auf Einsatzzeit
  const playedRatio = stats.gamesPlayed / 38;
  
  if (playedRatio >= 0.5) {
    // Viel gespielt: Form steigt
    player.form = Math.min(100, player.form + Math.floor(Math.random() * 10));
  } else {
    // Wenig gespielt: Form sinkt
    player.form = Math.max(70, player.form - Math.floor(Math.random() * 10));
  }
  
  // Moral basierend auf Performance und Karten
  let moraleChange = 0;
  
  if (playedRatio >= 0.7) {
    moraleChange += 5; // Stammplatz = gute Moral
  } else if (playedRatio < 0.2) {
    moraleChange -= 5; // Bankdrücker = schlechte Moral
  }
  
  if (stats.redCards > 0) {
    moraleChange -= stats.redCards * 3;
  }
  
  if (stats.injuries > 0) {
    moraleChange -= stats.injuries * 2;
  }
  
  player.morale = Math.max(50, Math.min(100, player.morale + moraleChange));
  
  // Reset Stamina nach Saison
  player.stamina = 100;
}

/**
 * Führt Progression für alle Spieler eines Teams durch
 */
export function progressTeamPlayers(
  players: Player[],
  seasonStats?: Map<string, PlayerSeasonStats>
): Map<string, number> {
  const progressions = new Map<string, number>();
  
  for (const player of players) {
    const stats = seasonStats?.get(player.id);
    
    // Berechne und wende Progression an
    const progression = calculatePlayerProgression(player, stats);
    applyProgression(player, progression);
    
    // Update Form und Moral
    updateFormAndMorale(player, stats);
    
    progressions.set(player.id, progression);
  }
  
  return progressions;
}

/**
 * Generiert Standard-Stats für alle Spieler (wenn keine echten Stats vorhanden)
 */
export function generateDefaultSeasonStats(players: Player[]): Map<string, PlayerSeasonStats> {
  const stats = new Map<string, PlayerSeasonStats>();
  
  for (const player of players) {
    // Simuliere realistische Einsatzzeit basierend auf Overall
    const sortedPlayers = [...players].sort((a, b) => b.overall - a.overall);
    const playerRank = sortedPlayers.findIndex(p => p.id === player.id) + 1;
    
    let gamesPlayed: number;
    if (playerRank <= 11) {
      // Stammspieler
      gamesPlayed = Math.floor(25 + Math.random() * 13); // 25-38 Spiele
    } else if (playerRank <= 16) {
      // Rotationsspieler
      gamesPlayed = Math.floor(15 + Math.random() * 15); // 15-30 Spiele
    } else {
      // Ergänzungsspieler
      gamesPlayed = Math.floor(0 + Math.random() * 15); // 0-15 Spiele
    }
    
    stats.set(player.id, {
      playerId: player.id,
      gamesPlayed,
      minutesPlayed: gamesPlayed * 75, // ~75 Minuten pro Spiel
      goals: 0,
      assists: 0,
      injuries: Math.random() < 0.1 ? 1 : 0, // 10% Verletzungsrisiko
      yellowCards: Math.floor(Math.random() * 5),
      redCards: Math.random() < 0.05 ? 1 : 0
    });
  }
  
  return stats;
}

/**
 * Formatiert einen Progressionsbericht für ein Team
 */
export function formatProgressionReport(
  players: Player[],
  progressions: Map<string, number>
): string {
  let output = '\n═══ SPIELER-ENTWICKLUNG NACH SAISON ═══\n\n';
  
  // Sortiere nach Progression (beste zuerst)
  const sortedPlayers = [...players].sort((a, b) => {
    const progA = progressions.get(a.id) || 0;
    const progB = progressions.get(b.id) || 0;
    return progB - progA;
  });
  
  // Top-Entwickler
  output += '📈 GRÖSSTE FORTSCHRITTE:\n';
  const topImprovers = sortedPlayers.filter(p => (progressions.get(p.id) || 0) > 0).slice(0, 5);
  
  for (const player of topImprovers) {
    const prog = progressions.get(player.id) || 0;
    output += `  ${player.name.padEnd(25)} ${player.position.padEnd(3)} `;
    output += `${(player.overall - prog).toString().padStart(2)} → ${player.overall.toString().padStart(2)} `;
    output += `(+${prog})\n`;
  }
  
  // Verschlechterte Spieler
  const decliners = sortedPlayers.filter(p => (progressions.get(p.id) || 0) < 0);
  
  if (decliners.length > 0) {
    output += '\n📉 VERSCHLECHTERUNGEN:\n';
    
    for (const player of decliners.slice(0, 5)) {
      const prog = progressions.get(player.id) || 0;
      output += `  ${player.name.padEnd(25)} ${player.position.padEnd(3)} `;
      output += `${(player.overall - prog).toString().padStart(2)} → ${player.overall.toString().padStart(2)} `;
      output += `(${prog})\n`;
    }
  }
  
  // Statistik
  const avgProgression = Array.from(progressions.values()).reduce((sum, p) => sum + p, 0) / progressions.size;
  output += `\nℹ️  Durchschnittliche Entwicklung: ${avgProgression >= 0 ? '+' : ''}${avgProgression.toFixed(2)}\n`;
  
  return output;
}

/**
 * Findet Spieler die sich stark entwickelt haben (Wonderkids)
 */
export function findBreakoutPlayers(
  players: Player[],
  progressions: Map<string, number>,
  minProgression: number = 3
): Player[] {
  return players.filter(player => {
    const prog = progressions.get(player.id) || 0;
    return prog >= minProgression && player.age <= 23;
  });
}
