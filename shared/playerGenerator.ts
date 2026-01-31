import { Player } from './types';
import { generatePlayerName, getRandomCountry } from './nameGenerator';

type Position = 'TW' | 'LV' | 'IV' | 'RV' | 'LM' | 'ZM' | 'RM' | 'ST';

interface PositionConfig {
  position: Position;
  count: number;
}

const SQUAD_STRUCTURE: PositionConfig[] = [
  { position: 'TW', count: 2 },
  { position: 'LV', count: 2 },
  { position: 'IV', count: 4 },
  { position: 'RV', count: 2 },
  { position: 'LM', count: 2 },
  { position: 'ZM', count: 4 },
  { position: 'RM', count: 2 },
  { position: 'ST', count: 6 }
];

/**
 * Generiert einen zufälligen Overall-Wert zwischen min und max
 */
function generateOverall(min: number = 55, max: number = 85): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Generiert einen Potential-Wert basierend auf Overall und Alter
 */
function generatePotential(overall: number, age: number): number {
  if (age < 21) {
    // Junge Spieler: Potential deutlich höher
    return overall + Math.floor(Math.random() * 15) + 5;
  } else if (age < 25) {
    // Mittelalte Spieler: Potential etwas höher
    return overall + Math.floor(Math.random() * 8) + 2;
  } else if (age < 29) {
    // Ältere Spieler: Potential kaum höher
    return overall + Math.floor(Math.random() * 3);
  } else {
    // Sehr alte Spieler: Potential gleich oder niedriger
    return overall - Math.floor(Math.random() * 3);
  }
}

/**
 * Generiert ein realistisches Alter für einen Spieler
 */
function generateAge(): number {
  const rand = Math.random();
  
  if (rand < 0.15) return Math.floor(Math.random() * 3) + 17; // 17-19 (15%)
  if (rand < 0.40) return Math.floor(Math.random() * 4) + 20; // 20-23 (25%)
  if (rand < 0.75) return Math.floor(Math.random() * 5) + 24; // 24-28 (35%)
  if (rand < 0.90) return Math.floor(Math.random() * 3) + 29; // 29-31 (15%)
  return Math.floor(Math.random() * 4) + 32; // 32-35 (10%)
}

/**
 * Generiert realistische Form- und Moral-Werte
 */
function generateForm(): number {
  return Math.floor(Math.random() * 30) + 70; // 70-100
}

function generateMorale(): number {
  return Math.floor(Math.random() * 30) + 70; // 70-100
}

function generateStamina(): number {
  return Math.floor(Math.random() * 20) + 80; // 80-100
}

/**
 * Erstellt einen einzelnen Spieler
 */
function createPlayer(teamId: string, position: Position, playerNumber: number): Player {
  const age = generateAge();
  const overall = generateOverall();
  const potential = Math.min(99, generatePotential(overall, age));
  const country = getRandomCountry();
  
  return {
    id: `${teamId}-player-${playerNumber}`,
    name: generatePlayerName(country),
    age,
    position,
    overall,
    potential,
    form: generateForm(),
    morale: generateMorale(),
    stamina: generateStamina()
  };
}

/**
 * Generiert einen kompletten Kader für ein Team
 * 2 Torhüter, 8 Verteidiger, 8 Mittelfeldspieler, 6 Stürmer
 */
export function generatePlayers(teamId: string): Player[] {
  const players: Player[] = [];
  let playerNumber = 1;
  
  for (const config of SQUAD_STRUCTURE) {
    for (let i = 0; i < config.count; i++) {
      players.push(createPlayer(teamId, config.position, playerNumber));
      playerNumber++;
    }
  }
  
  return players;
}

/**
 * Generiert einen einzelnen Spieler (für Transfers, etc.)
 */
export function generateSinglePlayer(teamId: string, position: Position): Player {
  return createPlayer(teamId, position, Math.floor(Math.random() * 999));
}
