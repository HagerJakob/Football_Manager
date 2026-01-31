import { Team, Match } from './types';
import { calculateTeamStrength } from './teamStrength';

export interface MatchEvent {
  minute: number;
  type: 'goal' | 'yellow_card' | 'red_card' | 'injury' | 'substitution';
  teamId: string;
  playerId?: string;
  playerName?: string;
  description: string;
}

export interface MatchStatistics {
  possession: { home: number; away: number };
  shots: { home: number; away: number };
  shotsOnTarget: { home: number; away: number };
  xG: { home: number; away: number };
  corners: { home: number; away: number };
  fouls: { home: number; away: number };
  yellowCards: { home: number; away: number };
  redCards: { home: number; away: number };
}

export interface SimulatedMatch extends Match {
  statistics: MatchStatistics;
  events: MatchEvent[];
}

/**
 * Berechnet den Ballbesitz basierend auf Teamstärken
 */
function calculatePossession(homeStrength: number, awayStrength: number): { home: number; away: number } {
  const total = homeStrength + awayStrength;
  let homePossession = (homeStrength / total) * 100;
  
  // Füge etwas Zufall hinzu (±10%)
  const randomFactor = (Math.random() - 0.5) * 20;
  homePossession = Math.max(30, Math.min(70, homePossession + randomFactor));
  
  return {
    home: Math.round(homePossession),
    away: Math.round(100 - homePossession)
  };
}

/**
 * Berechnet Schüsse basierend auf Ballbesitz und Teamstärke
 */
function calculateShots(possession: number, strength: number): number {
  const baseShotsPerPossession = 0.15; // ~15 Schüsse bei 100% Ballbesitz
  const strengthFactor = strength / 70; // Normalisiert auf ~70 als Durchschnitt
  
  const expectedShots = possession * baseShotsPerPossession * strengthFactor;
  const randomFactor = Math.random() * 0.5 + 0.75; // 0.75 - 1.25
  
  return Math.max(3, Math.round(expectedShots * randomFactor));
}

/**
 * Berechnet Schüsse aufs Tor
 */
function calculateShotsOnTarget(shots: number): number {
  const accuracy = Math.random() * 0.25 + 0.25; // 25-50% Genauigkeit
  return Math.max(1, Math.round(shots * accuracy));
}

/**
 * Berechnet Expected Goals (xG)
 */
function calculateXG(shotsOnTarget: number, strength: number): number {
  const xGPerShot = (strength / 70) * 0.12; // ~0.12 xG pro Schuss bei Durchschnitt
  const xG = shotsOnTarget * xGPerShot;
  
  return Math.round(xG * 100) / 100;
}

/**
 * Generiert Tore basierend auf xG und Zufall
 */
function generateGoals(xG: number): number {
  let goals = 0;
  
  // Basis: Poisson-ähnliche Verteilung
  const expectedGoals = Math.floor(xG);
  goals = expectedGoals;
  
  // Chance auf zusätzliche Tore
  const remainder = xG - expectedGoals;
  if (Math.random() < remainder) {
    goals++;
  }
  
  // Kleine Chance auf Überraschung (±1 Tor)
  const surprise = Math.random();
  if (surprise < 0.15 && goals > 0) {
    goals--;
  } else if (surprise > 0.90) {
    goals++;
  }
  
  return Math.max(0, goals);
}

/**
 * Berechnet andere Statistiken
 */
function calculateOtherStats(possession: number, strength: number): {
  corners: number;
  fouls: number;
} {
  const corners = Math.max(2, Math.round((possession / 100) * 8 * (Math.random() * 0.4 + 0.8)));
  const fouls = Math.max(5, Math.round((100 - possession) / 100 * 15 * (Math.random() * 0.5 + 0.75)));
  
  return { corners, fouls };
}

/**
 * Generiert Karten basierend auf Fouls
 */
function generateCards(fouls: number): { yellow: number; red: number } {
  const yellowChance = 0.25; // 25% Chance pro Foul
  const redChance = 0.05; // 5% Chance bei Gelb
  
  let yellow = 0;
  let red = 0;
  
  for (let i = 0; i < fouls; i++) {
    if (Math.random() < yellowChance) {
      yellow++;
      if (Math.random() < redChance) {
        red++;
        yellow--; // Gelb-Rot zählt als Rot
      }
    }
  }
  
  return { yellow: Math.min(5, yellow), red: Math.min(2, red) };
}

/**
 * Generiert Spielereignisse (Tore, Karten, etc.)
 */
function generateMatchEvents(
  homeTeam: Team,
  awayTeam: Team,
  goalsHome: number,
  goalsAway: number,
  cards: { home: { yellow: number; red: number }; away: { yellow: number; red: number } }
): MatchEvent[] {
  const events: MatchEvent[] = [];
  
  // Tore für Heimteam
  for (let i = 0; i < goalsHome; i++) {
    const minute = Math.floor(Math.random() * 90) + 1;
    const scorer = homeTeam.players[Math.floor(Math.random() * 11)]; // Aus Startelf
    events.push({
      minute,
      type: 'goal',
      teamId: homeTeam.id,
      playerId: scorer.id,
      playerName: scorer.name,
      description: `Tor für ${homeTeam.name}!`
    });
  }
  
  // Tore für Auswärtsteam
  for (let i = 0; i < goalsAway; i++) {
    const minute = Math.floor(Math.random() * 90) + 1;
    const scorer = awayTeam.players[Math.floor(Math.random() * 11)];
    events.push({
      minute,
      type: 'goal',
      teamId: awayTeam.id,
      playerId: scorer.id,
      playerName: scorer.name,
      description: `Tor für ${awayTeam.name}!`
    });
  }
  
  // Gelbe Karten Heim
  for (let i = 0; i < cards.home.yellow; i++) {
    const minute = Math.floor(Math.random() * 90) + 1;
    const player = homeTeam.players[Math.floor(Math.random() * 11)];
    events.push({
      minute,
      type: 'yellow_card',
      teamId: homeTeam.id,
      playerId: player.id,
      playerName: player.name,
      description: `Gelbe Karte für ${player.name}`
    });
  }
  
  // Gelbe Karten Auswärts
  for (let i = 0; i < cards.away.yellow; i++) {
    const minute = Math.floor(Math.random() * 90) + 1;
    const player = awayTeam.players[Math.floor(Math.random() * 11)];
    events.push({
      minute,
      type: 'yellow_card',
      teamId: awayTeam.id,
      playerId: player.id,
      playerName: player.name,
      description: `Gelbe Karte für ${player.name}`
    });
  }
  
  // Rote Karten Heim
  for (let i = 0; i < cards.home.red; i++) {
    const minute = Math.floor(Math.random() * 85) + 1;
    const player = homeTeam.players[Math.floor(Math.random() * 11)];
    events.push({
      minute,
      type: 'red_card',
      teamId: homeTeam.id,
      playerId: player.id,
      playerName: player.name,
      description: `Rote Karte für ${player.name}!`
    });
  }
  
  // Rote Karten Auswärts
  for (let i = 0; i < cards.away.red; i++) {
    const minute = Math.floor(Math.random() * 85) + 1;
    const player = awayTeam.players[Math.floor(Math.random() * 11)];
    events.push({
      minute,
      type: 'red_card',
      teamId: awayTeam.id,
      playerId: player.id,
      playerName: player.name,
      description: `Rote Karte für ${player.name}!`
    });
  }
  
  // Verletzungen (selten, ~5% Chance pro Spiel)
  if (Math.random() < 0.05) {
    const minute = Math.floor(Math.random() * 90) + 1;
    const isHome = Math.random() < 0.5;
    const team = isHome ? homeTeam : awayTeam;
    const player = team.players[Math.floor(Math.random() * 11)];
    events.push({
      minute,
      type: 'injury',
      teamId: team.id,
      playerId: player.id,
      playerName: player.name,
      description: `${player.name} verletzt!`
    });
  }
  
  // Sortiere Events nach Minute
  events.sort((a, b) => a.minute - b.minute);
  
  return events;
}

/**
 * Simuliert ein komplettes Spiel zwischen zwei Teams
 */
export function simulateMatch(homeTeam: Team, awayTeam: Team): SimulatedMatch {
  // 1. Berechne Teamstärken
  const homeStrength = calculateTeamStrength(homeTeam, true);
  const awayStrength = calculateTeamStrength(awayTeam, false);
  
  // 2. Berechne Ballbesitz
  const possession = calculatePossession(homeStrength, awayStrength);
  
  // 3. Berechne Schüsse
  const shotsHome = calculateShots(possession.home, homeStrength);
  const shotsAway = calculateShots(possession.away, awayStrength);
  
  const shotsOnTargetHome = calculateShotsOnTarget(shotsHome);
  const shotsOnTargetAway = calculateShotsOnTarget(shotsAway);
  
  // 4. Berechne xG
  const xGHome = calculateXG(shotsOnTargetHome, homeStrength);
  const xGAway = calculateXG(shotsOnTargetAway, awayStrength);
  
  // 5. Generiere Tore
  const goalsHome = generateGoals(xGHome);
  const goalsAway = generateGoals(xGAway);
  
  // 6. Berechne andere Statistiken
  const statsHome = calculateOtherStats(possession.home, homeStrength);
  const statsAway = calculateOtherStats(possession.away, awayStrength);
  
  // 7. Generiere Karten
  const cardsHome = generateCards(statsHome.fouls);
  const cardsAway = generateCards(statsAway.fouls);
  
  // 8. Generiere Events
  const events = generateMatchEvents(
    homeTeam,
    awayTeam,
    goalsHome,
    goalsAway,
    { home: cardsHome, away: cardsAway }
  );
  
  // 9. Erstelle Match-Objekt
  const match: SimulatedMatch = {
    homeTeamId: homeTeam.id,
    awayTeamId: awayTeam.id,
    goalsHome,
    goalsAway,
    played: true,
    statistics: {
      possession,
      shots: { home: shotsHome, away: shotsAway },
      shotsOnTarget: { home: shotsOnTargetHome, away: shotsOnTargetAway },
      xG: { home: xGHome, away: xGAway },
      corners: { home: statsHome.corners, away: statsAway.corners },
      fouls: { home: statsHome.fouls, away: statsAway.fouls },
      yellowCards: { home: cardsHome.yellow, away: cardsAway.yellow },
      redCards: { home: cardsHome.red, away: cardsAway.red }
    },
    events
  };
  
  return match;
}
