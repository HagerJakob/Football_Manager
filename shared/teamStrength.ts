import { Team, Player } from './types';

/**
 * Taktik-Boni basierend auf der Formation
 * Defensive Taktiken erhalten Bonus auf Verteidigung, offensive auf Angriff
 */
const TACTIC_BONUSES: Record<string, number> = {
  '4-4-2': 1.00,
  '4-3-3': 1.02,  // Leicht offensiv
  '4-2-3-1': 1.01,
  '3-5-2': 0.98,  // Leicht defensiv
  '5-3-2': 0.97,  // Sehr defensiv
  '4-1-4-1': 0.99,
  '3-4-3': 1.03,  // Sehr offensiv
  '4-5-1': 0.96   // Sehr defensiv
};

/**
 * Heimvorteil in Prozent
 */
const HOME_ADVANTAGE_BONUS = 1.05; // +5% für Heimteam

/**
 * Wählt die beste Startelf basierend auf Overall-Werten
 */
function selectStartingEleven(players: Player[]): Player[] {
  // Sortiere Spieler nach Overall absteigend
  const sortedPlayers = [...players].sort((a, b) => b.overall - a.overall);
  
  // Nimm die besten 11 Spieler
  return sortedPlayers.slice(0, 11);
}

/**
 * Berechnet den durchschnittlichen Overall-Wert der Startelf
 */
function calculateAverageOverall(startingEleven: Player[]): number {
  const total = startingEleven.reduce((sum, player) => sum + player.overall, 0);
  return total / startingEleven.length;
}

/**
 * Berechnet den durchschnittlichen Form-Wert der Startelf
 */
function calculateAverageForm(startingEleven: Player[]): number {
  const total = startingEleven.reduce((sum, player) => sum + player.form, 0);
  return total / startingEleven.length;
}

/**
 * Berechnet den durchschnittlichen Moral-Wert der Startelf
 */
function calculateAverageMorale(startingEleven: Player[]): number {
  const total = startingEleven.reduce((sum, player) => sum + player.morale, 0);
  return total / startingEleven.length;
}

/**
 * Gibt den Taktik-Bonus zurück (Standard: 1.0)
 */
function getTacticBonus(tactic: string): number {
  return TACTIC_BONUSES[tactic] || 1.0;
}

/**
 * Berechnet die Gesamtstärke eines Teams
 * 
 * @param team - Das Team
 * @param isHome - Ob das Team zu Hause spielt (optional)
 * @returns Numerischer Stärkewert (typisch 50-95)
 */
export function calculateTeamStrength(team: Team, isHome: boolean = false): number {
  // 1. Wähle die beste Startelf
  const startingEleven = selectStartingEleven(team.players);
  
  // 2. Berechne Durchschnittswerte
  const avgOverall = calculateAverageOverall(startingEleven);
  const avgForm = calculateAverageForm(startingEleven);
  const avgMorale = calculateAverageMorale(startingEleven);
  
  // 3. Gewichte die Faktoren
  // Overall ist der Hauptfaktor (70%), Form (15%) und Moral (15%)
  const baseStrength = 
    (avgOverall * 0.70) +
    (avgForm * 0.15) +
    (avgMorale * 0.15);
  
  // 4. Wende Taktik-Bonus an
  const tacticBonus = getTacticBonus(team.tactic);
  let strength = baseStrength * tacticBonus;
  
  // 5. Wende Heimvorteil an, falls zutreffend
  if (isHome) {
    strength *= HOME_ADVANTAGE_BONUS;
  }
  
  return Math.round(strength * 100) / 100; // Runde auf 2 Dezimalstellen
}

/**
 * Vergleicht die Stärke zweier Teams und gibt die Differenz zurück
 */
export function compareTeamStrength(homeTeam: Team, awayTeam: Team): {
  homeStrength: number;
  awayStrength: number;
  difference: number;
} {
  const homeStrength = calculateTeamStrength(homeTeam, true);
  const awayStrength = calculateTeamStrength(awayTeam, false);
  
  return {
    homeStrength,
    awayStrength,
    difference: homeStrength - awayStrength
  };
}
