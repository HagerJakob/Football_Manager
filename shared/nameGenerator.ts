// Generator für Fake-Vereinsnamen und Spielernamen

const cities = [
  "Neustadt", "Altburg", "Bergheim", "Seefeld", "Waldstadt",
  "Flussbach", "Sonnental", "Nordheim", "Südstadt", "Osterfeld",
  "Westdorf", "Hochberg", "Talau", "Grünwald", "Steinheim"
];

const colors = [
  "Rot", "Blau", "Grün", "Gelb", "Schwarz",
  "Weiß", "Gold", "Silber", "Violett", "Orange"
];

const clubSuffixes = [
  "FC", "SV", "SC", "VfB", "1. FC", "SpVgg"
];

const firstNames = {
  german: [
    "Max", "Leon", "Lukas", "Felix", "Jonas", "Paul", "Tim", "Jan",
    "Erik", "Niklas", "Marco", "Daniel", "Michael", "Thomas", "Stefan"
  ],
  english: [
    "James", "William", "Oliver", "Harry", "Jack", "Charlie", "George",
    "Thomas", "Oscar", "Henry", "Joshua", "Daniel", "Matthew", "Samuel"
  ],
  spanish: [
    "Carlos", "Miguel", "José", "Juan", "Luis", "Pablo", "Diego",
    "Javier", "Fernando", "Sergio", "Alberto", "Rafael", "Manuel"
  ],
  italian: [
    "Marco", "Luca", "Andrea", "Matteo", "Alessandro", "Francesco",
    "Lorenzo", "Gabriele", "Davide", "Simone", "Roberto", "Paolo"
  ],
  french: [
    "Pierre", "Antoine", "Louis", "Lucas", "Nathan", "Alexandre",
    "Hugo", "Mathis", "Julien", "Thomas", "Nicolas", "Maxime"
  ]
};

const lastNames = {
  german: [
    "Müller", "Schmidt", "Schneider", "Fischer", "Weber", "Meyer",
    "Wagner", "Becker", "Schulz", "Hoffmann", "Schäfer", "Koch",
    "Bauer", "Richter", "Klein", "Wolf", "Schröder", "Neumann"
  ],
  english: [
    "Smith", "Johnson", "Williams", "Brown", "Jones", "Miller",
    "Davis", "Wilson", "Moore", "Taylor", "Anderson", "Thomas",
    "Jackson", "White", "Harris", "Martin", "Thompson", "Garcia"
  ],
  spanish: [
    "García", "Rodríguez", "Martínez", "López", "González", "Pérez",
    "Sánchez", "Ramírez", "Torres", "Flores", "Rivera", "Gómez",
    "Díaz", "Cruz", "Morales", "Reyes", "Jiménez", "Hernández"
  ],
  italian: [
    "Rossi", "Russo", "Ferrari", "Esposito", "Bianchi", "Romano",
    "Colombo", "Ricci", "Marino", "Greco", "Bruno", "Gallo",
    "Conti", "De Luca", "Costa", "Giordano", "Mancini", "Rizzo"
  ],
  french: [
    "Martin", "Bernard", "Dubois", "Thomas", "Robert", "Richard",
    "Petit", "Durand", "Leroy", "Moreau", "Simon", "Laurent",
    "Lefebvre", "Michel", "Garcia", "David", "Bertrand", "Roux"
  ]
};

type Country = "german" | "english" | "spanish" | "italian" | "french";

/**
 * Generiert einen zufälligen Vereinsnamen
 */
export function generateTeamName(): string {
  const city = cities[Math.floor(Math.random() * cities.length)];
  const color = colors[Math.floor(Math.random() * colors.length)];
  const suffix = clubSuffixes[Math.floor(Math.random() * clubSuffixes.length)];
  
  // Verschiedene Namensformate für Abwechslung
  const format = Math.random();
  
  if (format < 0.4) {
    return `${suffix} ${city}`;
  } else if (format < 0.7) {
    return `${color}-${city} ${suffix}`;
  } else {
    return `${suffix} ${color}-${city}`;
  }
}

/**
 * Generiert einen zufälligen Spielernamen nach Land
 */
export function generatePlayerName(country: Country = "german"): string {
  const firstName = firstNames[country][Math.floor(Math.random() * firstNames[country].length)];
  const lastName = lastNames[country][Math.floor(Math.random() * lastNames[country].length)];
  
  return `${firstName} ${lastName}`;
}

/**
 * Gibt ein zufälliges Land zurück
 */
export function getRandomCountry(): Country {
  const countries: Country[] = ["german", "english", "spanish", "italian", "french"];
  return countries[Math.floor(Math.random() * countries.length)];
}
