// Import shared modules from TypeScript
// For now, we'll use a simple in-memory game state
// In a real implementation, this would connect to the backend API

class GameState {
    constructor() {
        this.league = null;
        this.season = null;
        this.contracts = [];
        this.currentMatchdayIndex = 0;
        this.playerTeamId = null;
    }

    reset() {
        this.league = null;
        this.season = null;
        this.contracts = [];
        this.currentMatchdayIndex = 0;
        this.playerTeamId = null;
    }
}

const gameState = new GameState();

// Tab switching
function initTabs() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const tabName = button.dataset.tab;

            // Remove active class from all
            tabButtons.forEach(btn => btn.classList.remove('active'));
            tabContents.forEach(content => content.classList.remove('active'));

            // Add active to clicked
            button.classList.add('active');
            document.getElementById(`${tabName}-tab`).classList.add('active');

            // Load tab content
            loadTabContent(tabName);
        });
    });
}

function loadTabContent(tabName) {
    switch (tabName) {
        case 'table':
            renderTable();
            break;
        case 'schedule':
            renderSchedule();
            break;
        case 'squad':
            renderSquad();
            break;
        case 'transfers':
            renderTransfers();
            break;
        case 'simulate':
            renderSimulation();
            break;
    }
}

// Render table
function renderTable() {
    const tbody = document.getElementById('table-body');

    if (!gameState.league || !gameState.league.table || gameState.league.table.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="loading">Keine Daten verfügbar. Starte eine neue Karriere.</td></tr>';
        return;
    }

    const table = sortTable(gameState.league.table);
    const teamNames = new Map(gameState.league.teams.map(t => [t.id, t.name]));

    tbody.innerHTML = table.map((entry, index) => {
        const position = index + 1;
        const teamName = teamNames.get(entry.teamId) || entry.teamId;
        let rowClass = '';

        if (position === 1) rowClass = 'champion';
        else if (position <= 4) rowClass = 'europa';
        else if (position >= table.length - 2) rowClass = 'relegation';

        return `
            <tr class="${rowClass}">
                <td class="position">${position}</td>
                <td>${teamName}</td>
                <td>${entry.played}</td>
                <td>${entry.won}</td>
                <td>${entry.drawn}</td>
                <td>${entry.lost}</td>
                <td>${entry.goalsFor}:${entry.goalsAgainst}</td>
                <td>${entry.goalDifference >= 0 ? '+' : ''}${entry.goalDifference}</td>
                <td><strong>${entry.points}</strong></td>
            </tr>
        `;
    }).join('');
}

// Sort table helper
function sortTable(table) {
    return [...table].sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
        if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
        return a.teamId.localeCompare(b.teamId);
    });
}

// Render schedule
function renderSchedule() {
    const matchesList = document.getElementById('matches-list');
    const currentMatchdaySpan = document.getElementById('current-matchday');

    if (!gameState.season || !gameState.season.matchdays) {
        matchesList.innerHTML = '<p class="loading">Keine Saison aktiv. Starte eine neue Karriere.</p>';
        return;
    }

    const matchday = gameState.season.matchdays[gameState.currentMatchdayIndex];
    const teamNames = new Map(gameState.league.teams.map(t => [t.id, t.name]));

    currentMatchdaySpan.textContent = `${gameState.currentMatchdayIndex + 1}. Spieltag`;

    matchesList.innerHTML = matchday.map(match => {
        const homeName = teamNames.get(match.homeTeamId) || 'Team';
        const awayName = teamNames.get(match.awayTeamId) || 'Team';
        const playedClass = match.played ? 'played' : '';

        return `
            <div class="match-card ${playedClass}">
                <div class="match-team home">${homeName}</div>
                <div class="match-score">
                    ${match.played ? `${match.goalsHome} : ${match.goalsAway}` : 'vs'}
                </div>
                <div class="match-team away">${awayName}</div>
            </div>
        `;
    }).join('');

    // Update navigation buttons
    const prevBtn = document.getElementById('prev-matchday');
    const nextBtn = document.getElementById('next-matchday');

    prevBtn.disabled = gameState.currentMatchdayIndex === 0;
    nextBtn.disabled = gameState.currentMatchdayIndex === gameState.season.matchdays.length - 1;
}

// Matchday navigation
function initMatchdayNavigation() {
    document.getElementById('prev-matchday').addEventListener('click', () => {
        if (gameState.currentMatchdayIndex > 0) {
            gameState.currentMatchdayIndex--;
            renderSchedule();
        }
    });

    document.getElementById('next-matchday').addEventListener('click', () => {
        if (gameState.currentMatchdayIndex < gameState.season.matchdays.length - 1) {
            gameState.currentMatchdayIndex++;
            renderSchedule();
        }
    });
}

// Render squad
function renderSquad() {
    const teamSelector = document.getElementById('team-selector');
    const startingList = document.getElementById('starting-eleven-list');
    const benchList = document.getElementById('bench-list');

    if (!gameState.league) {
        startingList.innerHTML = '<p class="loading">Keine Saison aktiv.</p>';
        benchList.innerHTML = '';
        return;
    }

    // Populate team selector if empty
    if (teamSelector.options.length === 1) {
        gameState.league.teams.forEach(team => {
            const option = document.createElement('option');
            option.value = team.id;
            option.textContent = team.name;
            teamSelector.appendChild(option);
        });
    }

    // Show selected team's squad
    const selectedTeamId = teamSelector.value;
    if (!selectedTeamId) {
        startingList.innerHTML = '<p class="loading">Wähle einen Verein aus...</p>';
        benchList.innerHTML = '';
        return;
    }

    const team = gameState.league.teams.find(t => t.id === selectedTeamId);
    if (!team) return;

    // Sort players by overall for now (would use actual starting eleven in real implementation)
    const sortedPlayers = [...team.players].sort((a, b) => b.overall - a.overall);
    const starting = sortedPlayers.slice(0, 11);
    const bench = sortedPlayers.slice(11);

    startingList.innerHTML = starting.map(player => renderPlayerCard(player)).join('');
    benchList.innerHTML = bench.map(player => renderPlayerCard(player)).join('');
}

function renderPlayerCard(player) {
    return `
        <div class="player-card">
            <div class="player-position">${player.position}</div>
            <div class="player-overall">${player.overall}</div>
            <div>
                <div class="player-name">${player.name}</div>
                <div class="player-age">${player.age} Jahre</div>
            </div>
            <div class="player-stats">Form: ${player.form}</div>
            <div class="player-stats">Moral: ${player.morale}</div>
        </div>
    `;
}

// Team selector change
function initTeamSelector() {
    document.getElementById('team-selector').addEventListener('change', () => {
        renderSquad();
    });
}

// Render transfers
function renderTransfers() {
    const transferList = document.getElementById('transfer-list');
    const budgetSpan = document.getElementById('transfer-budget');

    if (!gameState.league) {
        transferList.innerHTML = '<p class="loading">Keine Saison aktiv.</p>';
        return;
    }

    // Show all players from all teams
    const allPlayers = [];
    gameState.league.teams.forEach(team => {
        team.players.forEach(player => {
            allPlayers.push({ player, teamName: team.name, teamId: team.id });
        });
    });

    // Show budget (first team for now)
    const budget = gameState.league.teams[0]?.budget || 0;
    budgetSpan.textContent = `€${(budget / 1000000).toFixed(1)}M`;

    // Render first 50 players
    transferList.innerHTML = allPlayers.slice(0, 50).map(({ player, teamName }) => {
        const marketValue = calculateMarketValue(player);
        return `
            <div class="transfer-player-card">
                <div class="player-position">${player.position}</div>
                <div class="player-overall">${player.overall}</div>
                <div>
                    <div class="player-name">${player.name}</div>
                    <div class="player-age">${player.age} Jahre | ${teamName}</div>
                </div>
                <div class="player-value">€${(marketValue / 1000000).toFixed(1)}M</div>
                <button class="btn-buy" onclick="buyPlayer('${player.id}')">Kaufen</button>
            </div>
        `;
    }).join('');
}

// Simple market value calculation
function calculateMarketValue(player) {
    let value = player.overall * 100000;
    if (player.age < 24) value *= 1.3;
    else if (player.age > 30) value *= 0.7;
    return Math.round(value);
}

function buyPlayer(playerId) {
    addEventLog('⚠️ Transfer-System noch nicht vollständig implementiert', 'warning');
}

// Render simulation
function renderSimulation() {
    const simSeason = document.getElementById('sim-season');
    const simMatchday = document.getElementById('sim-matchday');
    const simLeague = document.getElementById('sim-league');
    const advanceBtn = document.getElementById('advance-season');

    if (gameState.league) {
        simSeason.textContent = gameState.league.seasonYear;
        simLeague.textContent = gameState.league.name;
    }

    if (gameState.season) {
        simMatchday.textContent = `${gameState.season.currentMatchday}/${gameState.season.matchdays.length}`;
        advanceBtn.disabled = gameState.season.currentMatchday < gameState.season.matchdays.length;
    }
}

// Simulation controls
function initSimulation() {
    document.getElementById('new-game').addEventListener('click', () => {
        const setupDiv = document.getElementById('game-setup');
        setupDiv.style.display = setupDiv.style.display === 'none' ? 'block' : 'none';
    });

    document.getElementById('start-game').addEventListener('click', startNewGame);
    document.getElementById('sim-next-matchday').addEventListener('click', simulateNextMatchday);
    document.getElementById('sim-rest-season').addEventListener('click', simulateRestOfSeason);
    document.getElementById('advance-season').addEventListener('click', advanceToNextSeason);
}

function startNewGame() {
    const numTeams = parseInt(document.getElementById('num-teams').value);

    addEventLog('🎮 Starte neue Karriere...', 'info');
    addEventLog(`📊 Generiere ${numTeams} Teams...`, 'info');

    // This would call backend API - for now, create mock data
    setTimeout(() => {
        createMockGame(numTeams);
        addEventLog('✅ Karriere erfolgreich gestartet!', 'success');
        updateHeader();
        renderTable();
    }, 500);
}

function createMockGame(numTeams) {
    // Mock league creation
    gameState.league = {
        id: 'league1',
        name: 'Bundesliga',
        seasonYear: 2026,
        teams: [],
        table: []
    };

    // Create mock teams
    for (let i = 0; i < numTeams; i++) {
        const team = createMockTeam(i);
        gameState.league.teams.push(team);

        // Initialize table entry
        gameState.league.table.push({
            teamId: team.id,
            played: 0,
            won: 0,
            drawn: 0,
            lost: 0,
            goalsFor: 0,
            goalsAgainst: 0,
            goalDifference: 0,
            points: 0
        });
    }

    // Create season with matchdays
    gameState.season = {
        leagueId: gameState.league.id,
        matchdays: generateMockSchedule(gameState.league.teams),
        currentMatchday: 0
    };

    document.getElementById('game-setup').style.display = 'none';
}

function createMockTeam(index) {
    const cities = ['Neustadt', 'Altburg', 'Bergheim', 'Seefeld', 'Waldstadt', 'Nordheim', 'Südstadt'];
    const colors = ['Rot', 'Blau', 'Grün', 'Gelb', 'Schwarz', 'Weiß'];
    const suffixes = ['FC', 'SV', 'SC', '1. FC'];

    const city = cities[index % cities.length];
    const color = colors[Math.floor(Math.random() * colors.length)];
    const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];

    return {
        id: `team-${index}`,
        name: `${suffix} ${color}-${city}`,
        country: 'Deutschland',
        budget: (50 + Math.random() * 100) * 1000000,
        tactic: '4-4-2',
        players: createMockPlayers(`team-${index}`)
    };
}

function createMockPlayers(teamId) {
    const positions = ['TW', 'TW', 'LV', 'LV', 'IV', 'IV', 'IV', 'IV', 'RV', 'RV', 'LM', 'LM', 'ZM', 'ZM', 'ZM', 'ZM', 'RM', 'RM', 'ST', 'ST', 'ST', 'ST', 'ST', 'ST'];
    const firstNames = ['Max', 'Leon', 'Lukas', 'Felix', 'Jonas', 'Paul', 'Tim', 'Jan', 'Erik', 'Marco'];
    const lastNames = ['Müller', 'Schmidt', 'Fischer', 'Weber', 'Meyer', 'Wagner', 'Becker', 'Schulz'];

    return positions.map((pos, i) => ({
        id: `${teamId}-player-${i}`,
        name: `${firstNames[Math.floor(Math.random() * firstNames.length)]} ${lastNames[Math.floor(Math.random() * lastNames.length)]}`,
        age: 18 + Math.floor(Math.random() * 17),
        position: pos,
        overall: 55 + Math.floor(Math.random() * 30),
        potential: 60 + Math.floor(Math.random() * 35),
        form: 70 + Math.floor(Math.random() * 30),
        morale: 70 + Math.floor(Math.random() * 30),
        stamina: 80 + Math.floor(Math.random() * 20)
    }));
}

function generateMockSchedule(teams) {
    const matchdays = [];
    const numTeams = teams.length;
    const rounds = (numTeams - 1) * 2;

    for (let round = 0; round < rounds; round++) {
        const matchday = [];
        for (let i = 0; i < numTeams / 2; i++) {
            const home = teams[Math.floor(Math.random() * numTeams)];
            const away = teams[Math.floor(Math.random() * numTeams)];

            if (home.id !== away.id) {
                matchday.push({
                    homeTeamId: home.id,
                    awayTeamId: away.id,
                    goalsHome: 0,
                    goalsAway: 0,
                    played: false
                });
            }
        }
        matchdays.push(matchday);
    }

    return matchdays;
}

function simulateNextMatchday() {
    if (!gameState.season || gameState.season.currentMatchday >= gameState.season.matchdays.length) {
        addEventLog('⚠️ Keine weiteren Spieltage verfügbar', 'warning');
        return;
    }

    addEventLog(`⚽ Simuliere ${gameState.season.currentMatchday + 1}. Spieltag...`, 'info');

    const matchday = gameState.season.matchdays[gameState.season.currentMatchday];

    matchday.forEach(match => {
        if (!match.played) {
            // Simple simulation
            const homeStrength = 50 + Math.random() * 30;
            const awayStrength = 45 + Math.random() * 30;

            match.goalsHome = Math.floor((homeStrength / 100) * 3 * Math.random());
            match.goalsAway = Math.floor((awayStrength / 100) * 3 * Math.random());
            match.played = true;

            updateTableWithMatch(match);

            const homeTeam = gameState.league.teams.find(t => t.id === match.homeTeamId);
            const awayTeam = gameState.league.teams.find(t => t.id === match.awayTeamId);

            addEventLog(`${homeTeam.name} ${match.goalsHome}:${match.goalsAway} ${awayTeam.name}`, 'success');
        }
    });

    gameState.season.currentMatchday++;
    addEventLog(`✅ Spieltag ${gameState.season.currentMatchday} abgeschlossen`, 'success');

    updateHeader();
    renderTable();
    renderSimulation();
}

function updateTableWithMatch(match) {
    const homeEntry = gameState.league.table.find(e => e.teamId === match.homeTeamId);
    const awayEntry = gameState.league.table.find(e => e.teamId === match.awayTeamId);

    homeEntry.played++;
    awayEntry.played++;

    homeEntry.goalsFor += match.goalsHome;
    homeEntry.goalsAgainst += match.goalsAway;
    awayEntry.goalsFor += match.goalsAway;
    awayEntry.goalsAgainst += match.goalsHome;

    if (match.goalsHome > match.goalsAway) {
        homeEntry.won++;
        homeEntry.points += 3;
        awayEntry.lost++;
    } else if (match.goalsHome < match.goalsAway) {
        awayEntry.won++;
        awayEntry.points += 3;
        homeEntry.lost++;
    } else {
        homeEntry.drawn++;
        awayEntry.drawn++;
        homeEntry.points++;
        awayEntry.points++;
    }

    homeEntry.goalDifference = homeEntry.goalsFor - homeEntry.goalsAgainst;
    awayEntry.goalDifference = awayEntry.goalsFor - awayEntry.goalsAgainst;
}

function simulateRestOfSeason() {
    if (!gameState.season) {
        addEventLog('⚠️ Keine aktive Saison', 'warning');
        return;
    }

    addEventLog('⏩ Simuliere Rest der Saison...', 'info');

    while (gameState.season.currentMatchday < gameState.season.matchdays.length) {
        const matchday = gameState.season.matchdays[gameState.season.currentMatchday];

        matchday.forEach(match => {
            if (!match.played) {
                match.goalsHome = Math.floor(Math.random() * 4);
                match.goalsAway = Math.floor(Math.random() * 4);
                match.played = true;
                updateTableWithMatch(match);
            }
        });

        gameState.season.currentMatchday++;
    }

    const sortedTable = sortTable(gameState.league.table);
    const champion = gameState.league.teams.find(t => t.id === sortedTable[0].teamId);

    addEventLog('🏆 SAISON BEENDET!', 'success');
    addEventLog(`🥇 Meister: ${champion.name} mit ${sortedTable[0].points} Punkten!`, 'success');

    updateHeader();
    renderTable();
    renderSimulation();
}

function advanceToNextSeason() {
    addEventLog('📅 Wechsle zur nächsten Saison...', 'info');

    gameState.league.seasonYear++;

    // Reset table
    gameState.league.table.forEach(entry => {
        entry.played = 0;
        entry.won = 0;
        entry.drawn = 0;
        entry.lost = 0;
        entry.goalsFor = 0;
        entry.goalsAgainst = 0;
        entry.goalDifference = 0;
        entry.points = 0;
    });

    // Age players
    gameState.league.teams.forEach(team => {
        team.players.forEach(player => {
            player.age++;
            // Simple progression
            if (player.age < 25 && player.overall < player.potential) {
                player.overall = Math.min(player.potential, player.overall + Math.floor(Math.random() * 3));
            } else if (player.age > 32) {
                player.overall = Math.max(40, player.overall - 1);
            }
        });
    });

    // New schedule
    gameState.season = {
        leagueId: gameState.league.id,
        matchdays: generateMockSchedule(gameState.league.teams),
        currentMatchday: 0
    };

    addEventLog(`✅ Saison ${gameState.league.seasonYear} gestartet!`, 'success');

    updateHeader();
    renderSimulation();
}

function addEventLog(message, type = 'info') {
    const eventLog = document.getElementById('event-log');
    const p = document.createElement('p');
    p.className = `${type}-message`;
    p.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
    eventLog.insertBefore(p, eventLog.firstChild);

    // Keep only last 50 messages
    while (eventLog.children.length > 50) {
        eventLog.removeChild(eventLog.lastChild);
    }
}

function updateHeader() {
    if (gameState.league) {
        document.getElementById('season-year').textContent = `Saison: ${gameState.league.seasonYear}`;

        if (gameState.league.teams[0]) {
            document.getElementById('budget-info').textContent = 
                `Budget: €${(gameState.league.teams[0].budget / 1000000).toFixed(1)}M`;
        }
    }

    if (gameState.season) {
        document.getElementById('matchday-info').textContent = 
            `Spieltag: ${gameState.season.currentMatchday}/${gameState.season.matchdays.length}`;
    }
}

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    initTabs();
    initMatchdayNavigation();
    initTeamSelector();
    initSimulation();

    // Show initial message
    addEventLog('👋 Willkommen beim Football Manager!', 'info');
    addEventLog('🎮 Starte eine neue Karriere im "Saison"-Tab', 'info');
});
