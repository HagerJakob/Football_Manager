import { Team, Player, League, TableEntry } from './types';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Interface für importierbare Spielerdaten
 */
export interface ImportablePlayer {
  name: string;
  age: number;
  position: string;
  overall: number;
  potential: number;
  form?: number;
  morale?: number;
  stamina?: number;
}

/**
 * Interface für importierbare Teamdaten
 */
export interface ImportableTeam {
  name: string;
  country: string;
  budget?: number;
  tactic?: string;
  players: ImportablePlayer[];
}

/**
 * Interface für importierbare Ligadaten
 */
export interface ImportableLeague {
  name: string;
  seasonYear?: number;
  country?: string;
  teams: ImportableTeam[];
}

/**
 * Importiert Spielerdaten aus JSON
 */
export function importPlayersFromJSON(filePath: string, teamId: string): Player[] {
  try {
    const data = fs.readFileSync(filePath, 'utf-8');
    const playersData: ImportablePlayer[] = JSON.parse(data);
    
    return playersData.map((playerData, index) => createPlayerFromImport(playerData, teamId, index));
  } catch (error) {
    throw new Error(`Fehler beim Importieren von Spielern aus ${filePath}: ${error.message}`);
  }
}

/**
 * Importiert Teams aus JSON
 */
export function importTeamsFromJSON(filePath: string): Team[] {
  try {
    const data = fs.readFileSync(filePath, 'utf-8');
    const teamsData: ImportableTeam[] = JSON.parse(data);
    
    return teamsData.map((teamData, index) => createTeamFromImport(teamData, index));
  } catch (error) {
    throw new Error(`Fehler beim Importieren von Teams aus ${filePath}: ${error.message}`);
  }
}

/**
 * Importiert eine komplette Liga aus JSON
 */
export function importLeagueFromJSON(filePath: string): League {
  try {
    const data = fs.readFileSync(filePath, 'utf-8');
    const leagueData: ImportableLeague = JSON.parse(data);
    
    return createLeagueFromImport(leagueData);
  } catch (error) {
    throw new Error(`Fehler beim Importieren der Liga aus ${filePath}: ${error.message}`);
  }
}

/**
 * Importiert Spieler aus CSV
 * CSV Format: Name,Alter,Position,Overall,Potential,Form,Moral,Stamina
 */
export function importPlayersFromCSV(filePath: string, teamId: string): Player[] {
  try {
    const data = fs.readFileSync(filePath, 'utf-8');
    const lines = data.split('\n').filter(line => line.trim());
    
    // Skip header if present
    const startIndex = lines[0].toLowerCase().includes('name') ? 1 : 0;
    
    return lines.slice(startIndex).map((line, index) => {
      const values = line.split(',').map(v => v.trim());
      
      const playerData: ImportablePlayer = {
        name: values[0],
        age: parseInt(values[1]) || 25,
        position: values[2] || 'ST',
        overall: parseInt(values[3]) || 70,
        potential: parseInt(values[4]) || 75,
        form: values[5] ? parseInt(values[5]) : 85,
        morale: values[6] ? parseInt(values[6]) : 85,
        stamina: values[7] ? parseInt(values[7]) : 100
      };
      
      return createPlayerFromImport(playerData, teamId, index);
    });
  } catch (error) {
    throw new Error(`Fehler beim Importieren von Spielern aus CSV ${filePath}: ${error.message}`);
  }
}

/**
 * Importiert Teams aus CSV
 * CSV Format: TeamName,Land,Budget,Taktik,SpielerDatei
 */
export function importTeamsFromCSV(filePath: string, playersDirectory?: string): Team[] {
  try {
    const data = fs.readFileSync(filePath, 'utf-8');
    const lines = data.split('\n').filter(line => line.trim());
    
    const startIndex = lines[0].toLowerCase().includes('team') ? 1 : 0;
    
    return lines.slice(startIndex).map((line, index) => {
      const values = line.split(',').map(v => v.trim());
      
      const teamData: ImportableTeam = {
        name: values[0],
        country: values[1] || 'Deutschland',
        budget: values[2] ? parseFloat(values[2]) : 50000000,
        tactic: values[3] || '4-4-2',
        players: []
      };
      
      // Wenn Spielerdatei angegeben, importiere Spieler
      if (values[4] && playersDirectory) {
        const playersFile = path.join(playersDirectory, values[4]);
        if (fs.existsSync(playersFile)) {
          const teamId = `team-${index}`;
          if (playersFile.endsWith('.json')) {
            teamData.players = importPlayersFromJSON(playersFile, teamId).map(p => ({
              name: p.name,
              age: p.age,
              position: p.position,
              overall: p.overall,
              potential: p.potential,
              form: p.form,
              morale: p.morale,
              stamina: p.stamina
            }));
          } else if (playersFile.endsWith('.csv')) {
            teamData.players = importPlayersFromCSV(playersFile, teamId).map(p => ({
              name: p.name,
              age: p.age,
              position: p.position,
              overall: p.overall,
              potential: p.potential,
              form: p.form,
              morale: p.morale,
              stamina: p.stamina
            }));
          }
        }
      }
      
      return createTeamFromImport(teamData, index);
    });
  } catch (error) {
    throw new Error(`Fehler beim Importieren von Teams aus CSV ${filePath}: ${error.message}`);
  }
}

/**
 * Erstellt einen Player aus Importdaten
 */
function createPlayerFromImport(data: ImportablePlayer, teamId: string, index: number): Player {
  return {
    id: `${teamId}-player-${index}`,
    name: data.name,
    age: data.age,
    position: data.position,
    overall: Math.max(40, Math.min(99, data.overall)),
    potential: Math.max(40, Math.min(99, data.potential)),
    form: data.form !== undefined ? Math.max(0, Math.min(100, data.form)) : 85,
    morale: data.morale !== undefined ? Math.max(0, Math.min(100, data.morale)) : 85,
    stamina: data.stamina !== undefined ? Math.max(0, Math.min(100, data.stamina)) : 100
  };
}

/**
 * Erstellt ein Team aus Importdaten
 */
function createTeamFromImport(data: ImportableTeam, index: number): Team {
  const teamId = `team-${Date.now()}-${index}`;
  
  return {
    id: teamId,
    name: data.name,
    country: data.country,
    budget: data.budget || 50000000,
    tactic: data.tactic || '4-4-2',
    players: data.players.map((playerData, pIndex) => 
      createPlayerFromImport(playerData, teamId, pIndex)
    )
  };
}

/**
 * Erstellt eine Liga aus Importdaten
 */
function createLeagueFromImport(data: ImportableLeague): League {
  return {
    id: `league-${Date.now()}`,
    name: data.name,
    seasonYear: data.seasonYear || 2026,
    teams: data.teams.map((teamData, index) => createTeamFromImport(teamData, index)),
    table: []
  };
}

/**
 * Validiert importierte Spielerdaten
 */
export function validatePlayerData(player: ImportablePlayer): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (!player.name || player.name.trim().length === 0) {
    errors.push('Spielername fehlt');
  }
  
  if (!player.age || player.age < 16 || player.age > 45) {
    errors.push('Ungültiges Alter (16-45)');
  }
  
  if (!player.position) {
    errors.push('Position fehlt');
  }
  
  if (!player.overall || player.overall < 40 || player.overall > 99) {
    errors.push('Ungültiger Overall-Wert (40-99)');
  }
  
  if (!player.potential || player.potential < 40 || player.potential > 99) {
    errors.push('Ungültiger Potential-Wert (40-99)');
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Exportiert Teams als JSON
 */
export function exportTeamsToJSON(teams: Team[], filePath: string): void {
  try {
    const exportData = teams.map(team => ({
      name: team.name,
      country: team.country,
      budget: team.budget,
      tactic: team.tactic,
      players: team.players.map(player => ({
        name: player.name,
        age: player.age,
        position: player.position,
        overall: player.overall,
        potential: player.potential,
        form: player.form,
        morale: player.morale,
        stamina: player.stamina
      }))
    }));
    
    fs.writeFileSync(filePath, JSON.stringify(exportData, null, 2), 'utf-8');
  } catch (error) {
    throw new Error(`Fehler beim Exportieren von Teams nach ${filePath}: ${error.message}`);
  }
}

/**
 * Exportiert eine Liga als JSON
 */
export function exportLeagueToJSON(league: League, filePath: string): void {
  try {
    const exportData = {
      name: league.name,
      seasonYear: league.seasonYear,
      teams: league.teams.map(team => ({
        name: team.name,
        country: team.country,
        budget: team.budget,
        tactic: team.tactic,
        players: team.players.map(player => ({
          name: player.name,
          age: player.age,
          position: player.position,
          overall: player.overall,
          potential: player.potential,
          form: player.form,
          morale: player.morale,
          stamina: player.stamina
        }))
      }))
    };
    
    fs.writeFileSync(filePath, JSON.stringify(exportData, null, 2), 'utf-8');
  } catch (error) {
    throw new Error(`Fehler beim Exportieren der Liga nach ${filePath}: ${error.message}`);
  }
}

/**
 * Exportiert Spieler als CSV
 */
export function exportPlayersToCSV(players: Player[], filePath: string): void {
  try {
    let csv = 'Name,Alter,Position,Overall,Potential,Form,Moral,Stamina\n';
    
    for (const player of players) {
      csv += `${player.name},${player.age},${player.position},${player.overall},${player.potential},`;
      csv += `${player.form},${player.morale},${player.stamina}\n`;
    }
    
    fs.writeFileSync(filePath, csv, 'utf-8');
  } catch (error) {
    throw new Error(`Fehler beim Exportieren von Spielern nach ${filePath}: ${error.message}`);
  }
}

/**
 * Exportiert die Tabelle als CSV
 */
export function exportTableToCSV(table: TableEntry[], teams: Team[], filePath: string): void {
  try {
    const teamNames = new Map(teams.map(t => [t.id, t.name]));
    let csv = 'Position,Team,Spiele,Siege,Unentschieden,Niederlagen,Tore,Gegentore,Tordifferenz,Punkte\n';
    
    table.forEach((entry, index) => {
      const teamName = teamNames.get(entry.teamId) || entry.teamId;
      csv += `${index + 1},${teamName},${entry.played},${entry.won},${entry.drawn},${entry.lost},`;
      csv += `${entry.goalsFor},${entry.goalsAgainst},${entry.goalDifference},${entry.points}\n`;
    });
    
    fs.writeFileSync(filePath, csv, 'utf-8');
  } catch (error) {
    throw new Error(`Fehler beim Exportieren der Tabelle nach ${filePath}: ${error.message}`);
  }
}

/**
 * Erstellt ein Template für JSON-Import
 */
export function createJSONTemplate(filePath: string, type: 'league' | 'teams' | 'players'): void {
  let template: any;
  
  switch (type) {
    case 'league':
      template = {
        name: "Meine Liga",
        seasonYear: 2026,
        teams: [
          {
            name: "Beispiel FC",
            country: "Deutschland",
            budget: 50000000,
            tactic: "4-4-2",
            players: [
              {
                name: "Max Mustermann",
                age: 25,
                position: "ST",
                overall: 75,
                potential: 80,
                form: 85,
                morale: 85,
                stamina: 100
              }
            ]
          }
        ]
      };
      break;
      
    case 'teams':
      template = [
        {
          name: "Beispiel FC",
          country: "Deutschland",
          budget: 50000000,
          tactic: "4-4-2",
          players: []
        }
      ];
      break;
      
    case 'players':
      template = [
        {
          name: "Max Mustermann",
          age: 25,
          position: "ST",
          overall: 75,
          potential: 80,
          form: 85,
          morale: 85,
          stamina: 100
        }
      ];
      break;
  }
  
  fs.writeFileSync(filePath, JSON.stringify(template, null, 2), 'utf-8');
}

/**
 * Erstellt ein Template für CSV-Import
 */
export function createCSVTemplate(filePath: string, type: 'teams' | 'players' | 'table'): void {
  let csv = '';
  
  switch (type) {
    case 'teams':
      csv = 'TeamName,Land,Budget,Taktik,SpielerDatei\n';
      csv += 'Beispiel FC,Deutschland,50000000,4-4-2,spieler_beispiel.csv\n';
      break;
      
    case 'players':
      csv = 'Name,Alter,Position,Overall,Potential,Form,Moral,Stamina\n';
      csv += 'Max Mustermann,25,ST,75,80,85,85,100\n';
      break;
      
    case 'table':
      csv = 'Position,Team,Spiele,Siege,Unentschieden,Niederlagen,Tore,Gegentore,Tordifferenz,Punkte\n';
      csv += '1,Beispiel FC,34,25,5,4,80,30,50,80\n';
      break;
  }
  
  fs.writeFileSync(filePath, csv, 'utf-8');
}

/**
 * Prüft ob eine Datei existiert
 */
export function fileExists(filePath: string): boolean {
  return fs.existsSync(filePath);
}

/**
 * Listet alle JSON/CSV-Dateien in einem Verzeichnis auf
 */
export function listImportableFiles(directory: string): { json: string[]; csv: string[] } {
  try {
    const files = fs.readdirSync(directory);
    
    return {
      json: files.filter(f => f.endsWith('.json')),
      csv: files.filter(f => f.endsWith('.csv'))
    };
  } catch (error) {
    return { json: [], csv: [] };
  }
}
