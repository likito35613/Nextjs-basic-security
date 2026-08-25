export type UserRecord = {
  username: string;
  passwordHash: string;
  role: 'user' | 'admin';
  email: string;
  id_card: string;
  birthdate: string;
};

const users = new Map<string, UserRecord>([
  ['somchai', {
    username: 'somchai',
    passwordHash: '$2b$12$X7gIOmIgAgj1i5SMctZHq.5i1Ssvz7sohEYmBAtu9EbQ1Vmx2waGG',
    role: 'user',
    email: 'somchai@example.ac.th',
    id_card: '1234567890123',
    birthdate: '1998-03-14',
  }],
  ['admin', {
    username: 'admin',
    passwordHash: '$2b$12$w4fnaRz/23pZoNxX5Pf69.IGEX59QBU8SZ8PCsRKmVsGIkPHFxx4e',
    role: 'admin',
    email: 'admin@example.ac.th',
    id_card: '9876543210987',
    birthdate: '1985-11-02',
  }],
]);

export function findUser(username: string): UserRecord | undefined {
  return users.get(username.toLowerCase());
}

export function listUsers() {
  return [...users.values()];
}
