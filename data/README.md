# Import/Export System

Dieses Verzeichnis enthält Beispieldateien für den Import und Export von Liga-Daten.

## Unterstützte Formate

### JSON
- **league.json**: Komplette Liga mit Teams und Spielern
- **teams.json**: Nur Teams mit ihren Spielern
- **players.json**: Nur Spieler

### CSV
- **players.csv**: Spielerdaten (Name, Alter, Position, Overall, etc.)
- **teams.csv**: Teamdaten (Name, Land, Budget, Taktik, Spielerdatei)
- **table.csv**: Tabellenstand

## Verwendung

### JSON Import
```typescript
import { importLeagueFromJSON } from '@shared/importExport';

const league = importLeagueFromJSON('./data/example_league.json');
```

### CSV Import
```typescript
import { importPlayersFromCSV } from '@shared/importExport';

const players = importPlayersFromCSV('./data/example_players.csv', 'team-id');
```

### Export
```typescript
import { exportLeagueToJSON, exportTableToCSV } from '@shared/importExport';

exportLeagueToJSON(league, './data/my_league.json');
exportTableToCSV(table, teams, './data/final_table.csv');
```

## Datenformat

### Spieler (CSV)
```
Name,Alter,Position,Overall,Potential,Form,Moral,Stamina
Max Mustermann,25,ST,75,80,85,85,100
```

### Spieler (JSON)
```json
{
  "name": "Max Mustermann",
  "age": 25,
  "position": "ST",
  "overall": 75,
  "potential": 80,
  "form": 85,
  "morale": 85,
  "stamina": 100
}
```

### Liga (JSON)
Siehe example_league.json für vollständiges Beispiel.
