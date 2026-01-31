import { Team } from './types';
import { generateTeamName, getRandomCountry } from './nameGenerator';
import { generatePlayers } from './playerGenerator';

const TACTICS = [
  '4-4-2',
  '4-3-3',
  '4-2-3-1',
  '3-5-2',
  '5-3-2',
  '4-1-4-1',
  '3-4-3',
  '4-5-1'
];

const COUNTRIES = [
  'Deutschland',
  'England',
  'Spanien',
  'Italien',
  'Frankreich',
  'Niederlande',
  'Portugal',
  'Belgien'
];

/**
 * Generiert ein realistisches Budget für einen Verein (in Millionen)
 */
function generateBudget(): number {
  const rand = Math.random();
  
  if (rand < 0.3) {
    // Kleine Vereine: 10-30 Millionen
    return Math.floor(Math.random() * 20 + 10) * 1000000;
  } else if (rand < 0.7) {
    // Mittelgroße Vereine: 30-80 Millionen
    return Math.floor(Math.random() * 50 + 30) * 1000000;
  } else {
    // Große Vereine: 80-200 Millionen
    return Math.floor(Math.random() * 120 + 80) * 1000000;
  }
}

/**
 * Wählt eine zufällige Taktik aus
 */
function selectRandomTactic(): string {
  return TACTICS[Math.floor(Math.random() * TACTICS.length)];
}

/**
 * Wählt ein zufälliges Land aus
 */
function selectRandomCountry(): string {
  return COUNTRIES[Math.floor(Math.random() * COUNTRIES.length)];
}

/**
 * Generiert eine eindeutige Team-ID
 */
function generateTeamId(): string {
  return `team-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

/**
 * Generiert ein vollständiges Team mit Vereinsnamen, Budget, Taktik und Kader
 */
export function generateTeam(): Team {
  const teamId = generateTeamId();
  const name = generateTeamName();
  const country = selectRandomCountry();
  const budget = generateBudget();
  const tactic = selectRandomTactic();
  const players = generatePlayers(teamId);
  
  return {
    id: teamId,
    name,
    country,
    budget,
    players,
    tactic
  };
}

/**
 * Generiert mehrere Teams für eine Liga
 */
export function generateTeams(count: number): Team[] {
  const teams: Team[] = [];
  
  for (let i = 0; i < count; i++) {
    teams.push(generateTeam());
  }
  
  return teams;
}
