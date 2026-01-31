import { Player, Team } from './types';

/**
 * Interface für einen Spielervertrag
 */
export interface Contract {
  playerId: string;
  teamId: string;
  salary: number; // Gehalt pro Saison
  startYear: number;
  endYear: number;
  yearsRemaining: number;
}

/**
 * Interface für ein Transferangebot
 */
export interface TransferOffer {
  id: string;
  playerId: string;
  fromTeamId: string;
  toTeamId: string;
  offerAmount: number;
  salary: number;
  contractYears: number;
  status: 'pending' | 'accepted' | 'rejected';
  timestamp: number;
}

/**
 * Erweitert Player um Vertragsinformationen
 */
export interface PlayerWithContract extends Player {
  contract?: Contract;
  marketValue: number;
}

/**
 * Berechnet den Marktwert eines Spielers
 * 
 * Faktoren:
 * - Overall (Hauptfaktor)
 * - Alter (junge Spieler teurer, alte billiger)
 * - Potential (hohes Potential = höherer Wert)
 */
export function calculateMarketValue(player: Player): number {
  const baseValue = player.overall * 100000; // 100k pro Overall-Punkt
  
  // Altersmodifikator
  let ageMultiplier = 1.0;
  if (player.age < 21) {
    ageMultiplier = 1.5; // +50% für sehr junge Spieler
  } else if (player.age < 24) {
    ageMultiplier = 1.3; // +30% für junge Spieler
  } else if (player.age < 28) {
    ageMultiplier = 1.1; // +10% für Spieler in besten Jahren
  } else if (player.age < 30) {
    ageMultiplier = 0.9; // -10% für ältere Spieler
  } else if (player.age < 33) {
    ageMultiplier = 0.6; // -40% für alte Spieler
  } else {
    ageMultiplier = 0.4; // -60% für sehr alte Spieler
  }
  
  // Potential-Modifikator
  const potentialDiff = player.potential - player.overall;
  const potentialMultiplier = 1 + (potentialDiff * 0.02); // +2% pro Potential-Punkt über Overall
  
  let marketValue = baseValue * ageMultiplier * potentialMultiplier;
  
  // Minimum- und Maximum-Werte
  marketValue = Math.max(100000, marketValue); // Mindestens 100k
  marketValue = Math.max(500000000, marketValue); // Maximal 500 Millionen
  
  return Math.round(marketValue);
}

/**
 * Berechnet das empfohlene Gehalt basierend auf Marktwert
 */
export function calculateSalary(marketValue: number): number {
  // Gehalt ist etwa 10% des Marktwerts pro Jahr
  return Math.round(marketValue * 0.10);
}

/**
 * Erstellt einen Vertrag für einen Spieler
 */
export function createContract(
  player: Player,
  teamId: string,
  years: number = 3,
  currentYear: number = 2026
): Contract {
  const marketValue = calculateMarketValue(player);
  const salary = calculateSalary(marketValue);
  
  return {
    playerId: player.id,
    teamId,
    salary,
    startYear: currentYear,
    endYear: currentYear + years,
    yearsRemaining: years
  };
}

/**
 * Aktualisiert Vertragslaufzeiten nach einer Saison
 */
export function updateContracts(contracts: Contract[]): Contract[] {
  return contracts.map(contract => ({
    ...contract,
    yearsRemaining: Math.max(0, contract.yearsRemaining - 1)
  })).filter(contract => contract.yearsRemaining > 0);
}

/**
 * Prüft, ob ein Team sich einen Transfer leisten kann
 */
export function canAffordTransfer(
  team: Team,
  transferFee: number,
  salary: number,
  contractYears: number
): { canAfford: boolean; reason?: string } {
  const totalCost = transferFee + (salary * contractYears);
  
  if (team.budget < transferFee) {
    return {
      canAfford: false,
      reason: `Zu wenig Budget für Ablöse (benötigt: €${(transferFee / 1000000).toFixed(1)}M, verfügbar: €${(team.budget / 1000000).toFixed(1)}M)`
    };
  }
  
  // Prüfe ob genug Budget für Gesamtkosten bleibt
  const remainingBudget = team.budget - totalCost;
  if (remainingBudget < 0) {
    return {
      canAfford: false,
      reason: `Gesamtkosten zu hoch (Ablöse + Gehalt über ${contractYears} Jahre)`
    };
  }
  
  return { canAfford: true };
}

/**
 * Führt einen Transfer durch
 */
export function executeTransfer(
  player: Player,
  fromTeam: Team,
  toTeam: Team,
  transferFee: number,
  contractYears: number = 3,
  currentYear: number = 2026
): { success: boolean; error?: string } {
  const salary = calculateSalary(calculateMarketValue(player));
  
  // Prüfe Budget
  const affordCheck = canAffordTransfer(toTeam, transferFee, salary, contractYears);
  if (!affordCheck.canAfford) {
    return { success: false, error: affordCheck.reason };
  }
  
  // Prüfe ob Spieler im Verkaufsteam ist
  const playerIndex = fromTeam.players.findIndex(p => p.id === player.id);
  if (playerIndex === -1) {
    return { success: false, error: 'Spieler nicht im Verkaufsteam gefunden' };
  }
  
  // Entferne Spieler vom alten Team
  fromTeam.players.splice(playerIndex, 1);
  
  // Füge Spieler zum neuen Team hinzu
  toTeam.players.push(player);
  
  // Update Budgets
  fromTeam.budget += transferFee;
  toTeam.budget -= transferFee;
  
  // Erstelle Vertrag
  const contract = createContract(player, toTeam.id, contractYears, currentYear);
  (player as PlayerWithContract).contract = contract;
  
  return { success: true };
}

/**
 * KI-Entscheidung: Soll ein Team einen Spieler kaufen?
 */
export function shouldAIBuyPlayer(
  team: Team,
  player: Player,
  marketValue: number
): boolean {
  // Prüfe Budget (Team sollte mindestens 30% Budget übrig haben)
  const minBudget = team.budget * 0.3;
  if (marketValue > team.budget - minBudget) {
    return false;
  }
  
  // Prüfe ob Team Spieler auf dieser Position braucht
  const positionPlayers = team.players.filter(p => p.position === player.position);
  const avgPositionOverall = positionPlayers.reduce((sum, p) => sum + p.overall, 0) / positionPlayers.length;
  
  // Kaufe nur wenn Spieler deutlich besser ist als Durchschnitt
  if (player.overall <= avgPositionOverall + 3) {
    return false;
  }
  
  // 50% Chance bei guten Bedingungen
  return Math.random() < 0.5;
}

/**
 * KI-Entscheidung: Soll ein Team einen Spieler verkaufen?
 */
export function shouldAISellPlayer(
  team: Team,
  player: Player,
  offerAmount: number,
  marketValue: number
): boolean {
  // Verkaufe nicht wenn Team zu wenige Spieler hat
  if (team.players.length <= 18) {
    return false;
  }
  
  // Verkaufe nicht wenn Spieler zu den besten 11 gehört
  const sortedPlayers = [...team.players].sort((a, b) => b.overall - a.overall);
  const topEleven = sortedPlayers.slice(0, 11);
  if (topEleven.some(p => p.id === player.id)) {
    return false;
  }
  
  // Verkaufe wenn Angebot mindestens 120% des Marktwerts ist
  if (offerAmount >= marketValue * 1.2) {
    return true;
  }
  
  // Verkaufe alte Spieler günstiger
  if (player.age >= 32 && offerAmount >= marketValue * 0.9) {
    return true;
  }
  
  return false;
}

/**
 * Generiert KI-Transfers zwischen Teams
 */
export function generateAITransfers(
  teams: Team[],
  numTransfers: number = 10
): TransferOffer[] {
  const offers: TransferOffer[] = [];
  
  for (let i = 0; i < numTransfers; i++) {
    // Wähle zufällige Teams
    const buyingTeam = teams[Math.floor(Math.random() * teams.length)];
    const sellingTeam = teams[Math.floor(Math.random() * teams.length)];
    
    if (buyingTeam.id === sellingTeam.id) continue;
    
    // Wähle zufälligen Spieler vom Verkaufsteam
    if (sellingTeam.players.length === 0) continue;
    const player = sellingTeam.players[Math.floor(Math.random() * sellingTeam.players.length)];
    
    const marketValue = calculateMarketValue(player);
    
    // KI-Entscheidungen
    if (!shouldAIBuyPlayer(buyingTeam, player, marketValue)) continue;
    
    const offerAmount = Math.round(marketValue * (0.8 + Math.random() * 0.6)); // 80%-140% des Marktwerts
    
    if (!shouldAISellPlayer(sellingTeam, player, offerAmount, marketValue)) continue;
    
    // Erstelle Transferangebot
    const salary = calculateSalary(marketValue);
    const contractYears = Math.floor(Math.random() * 3) + 2; // 2-4 Jahre
    
    offers.push({
      id: `transfer-${Date.now()}-${i}`,
      playerId: player.id,
      fromTeamId: sellingTeam.id,
      toTeamId: buyingTeam.id,
      offerAmount,
      salary,
      contractYears,
      status: 'accepted', // KI-Transfers werden direkt akzeptiert
      timestamp: Date.now()
    });
  }
  
  return offers;
}

/**
 * Führt alle akzeptierten KI-Transfers aus
 */
export function executeAITransfers(
  offers: TransferOffer[],
  teams: Team[],
  currentYear: number = 2026
): { executed: number; failed: number } {
  let executed = 0;
  let failed = 0;
  
  for (const offer of offers) {
    if (offer.status !== 'accepted') continue;
    
    const fromTeam = teams.find(t => t.id === offer.fromTeamId);
    const toTeam = teams.find(t => t.id === offer.toTeamId);
    
    if (!fromTeam || !toTeam) {
      failed++;
      continue;
    }
    
    const player = fromTeam.players.find(p => p.id === offer.playerId);
    if (!player) {
      failed++;
      continue;
    }
    
    const result = executeTransfer(
      player,
      fromTeam,
      toTeam,
      offer.offerAmount,
      offer.contractYears,
      currentYear
    );
    
    if (result.success) {
      executed++;
    } else {
      failed++;
    }
  }
  
  return { executed, failed };
}

/**
 * Findet Spieler die im nächsten Jahr ablösefrei werden
 */
export function findExpiringContracts(
  teams: Team[],
  contracts: Contract[]
): PlayerWithContract[] {
  const expiring: PlayerWithContract[] = [];
  
  for (const contract of contracts) {
    if (contract.yearsRemaining === 1) {
      for (const team of teams) {
        const player = team.players.find(p => p.id === contract.playerId);
        if (player) {
          expiring.push({
            ...player,
            contract,
            marketValue: calculateMarketValue(player)
          });
          break;
        }
      }
    }
  }
  
  return expiring;
}

/**
 * Formatiert Transferinformationen
 */
export function formatTransferInfo(
  player: Player,
  fromTeamName: string,
  toTeamName: string,
  transferFee: number
): string {
  return `\n💰 TRANSFER: ${player.name} (${player.overall} OVR)\n` +
         `   ${fromTeamName} ➡️  ${toTeamName}\n` +
         `   Ablöse: €${(transferFee / 1000000).toFixed(1)}M\n`;
}
