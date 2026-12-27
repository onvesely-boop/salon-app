import type { Problem } from '../domain/rules';
import { dayOfMonth, monthIndex, weekdayOf } from '../domain/time';

const DAYS = ['Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota', 'Neděle'];
const DAYS_SHORT = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'];
const MONTHS = [
  'ledna', 'února', 'března', 'dubna', 'května', 'června',
  'července', 'srpna', 'září', 'října', 'listopadu', 'prosince',
];

const plurals = new Intl.PluralRules('cs');
const plural = (n: number, one: string, few: string, other: string) => {
  const form = plurals.select(n);
  return `${n} ${form === 'one' ? one : form === 'few' ? few : other}`;
};

/** 'v 9:00', but 've 2:14', 've 12:00' and 've 20:30' */
const at = (time: string) => {
  const hour = Number(time.split(':')[0]);
  return `${[2, 3, 4, 12, 13, 14].includes(hour) || hour >= 20 ? 've' : 'v'} ${formatTime(time)}`;
};

export const formatTime = (time: string): string => time.replace(/^0/, '');
export const formatRange = (start: string, end: string): string => `${formatTime(start)} až ${formatTime(end)}`;
export const formatDay = (date: string): string =>
  `${DAYS[weekdayOf(date) - 1]} ${dayOfMonth(date)}. ${MONTHS[monthIndex(date)]}`;
export const formatShortDay = (date: string): string => `${DAYS_SHORT[weekdayOf(date) - 1]} ${dayOfMonth(date)}.`;

export const cs = {
  nav: { label: 'Hlavní nabídka', calendar: 'Kalendář', backups: 'Zálohy' },
  sync: {
    saved: 'Vše uloženo',
    saving: 'Ukládá se',
    waiting: 'Čeká na internet',
    sample: 'Ukázková data',
    test: 'Zkušební verze',
  },

  login: {
    title: 'Kalendář salonu',
    email: 'E-mail',
    password: 'Heslo',
    submit: 'Přihlásit se',
    busy: 'Přihlašuji…',
    errors: {
      credentials: 'E-mail nebo heslo nesouhlasí. Zkuste to prosím znovu.',
      offline: 'K prvnímu přihlášení je potřeba internet.',
      tooMany: 'Příliš mnoho pokusů. Zkuste to prosím za chvíli.',
      other: 'Přihlášení se nepodařilo. Zkuste to prosím znovu.',
    },
  },

  denied: { title: 'Tento účet nemá přístup', text: 'Přihlaste se prosím účtem salonu, nebo zavolejte synovi.' },

  account: {
    signedIn: (email: string) => `Přihlášeno: ${email}`,
    signOut: 'Odhlásit',
    really: 'Opravdu odhlásit? K přihlášení budete potřebovat heslo.',
    stay: 'Zůstat',
  },

  undo: 'Vrátit zpět',
  ok: 'OK',

  calendar: {
    today: 'Dnes',
    previousWeek: 'Předchozí týden',
    nextWeek: 'Další týden',
    closed: 'zavřeno',
    clients: (n: number) => (n === 0 ? 'volno' : plural(n, 'klient', 'klienti', 'klientů')),
    addNote: '+ poznámka',
    addNoteAt: (day: string) => `Přidat poznámku, ${day}`,
    noteAt: (day: string, text: string) => `Poznámka, ${day}: ${text}`,
    clash: 'dvakrát!',
    clashAt: (label: string) => `Dvě rezervace najednou. ${label}`,
    free: (range: string) => `+ Volno ${range}`,
    freeAt: (place: string, range: string) => `${place}, volno ${range}`,
    bookingAt: (place: string, range: string, name: string) => `${place}, ${range}, ${name}`,
  },

  day: {
    newBooking: '+ Nová rezervace',
    first: 'První v tento den',
    nobody: 'Zatím nikdo',
    closed: 'Zavřeno',
    clashTitle: 'Dvě rezervace najednou',
    clashText: (day: string) => `${day}. Jednu z nich prosím přesuňte.`,
    clashShow: 'Ukázat ten den',
    help: 'Klepněte na volné místo a zapište klienta. Klepnutím na jméno rezervaci přesunete nebo zrušíte.',
  },

  note: {
    title: 'Poznámka ke dni',
    save: 'Uložit poznámku',
    remove: 'Smazat poznámku',
    placeholder: 'Napište poznámku',
  },

  detail: { change: 'Přesunout nebo změnit', cancel: 'Zrušit rezervaci', back: 'Zpět na den' },

  form: {
    newTitle: 'Nová rezervace',
    changeTitle: 'Změna rezervace',
    close: 'Zavřít',
    who: 'Kdo?',
    namePlaceholder: 'Napište jméno',
    where: 'Kde?',
    when: (day: string) => `Kdy? ${day}`,
    length: (minutes: number) => (minutes === 60 ? '1 hodina' : plural(minutes, 'minuta', 'minuty', 'minut')),
    closed: 'Zavřeno. Vyberte jiný den.',
    full: 'Tady už není volno. Vyberte jiný den.',
    bedsNotice: (names: string[]) =>
      `Pozor, ve stejnou dobu ${names.length > 1 ? 'jsou' : 'je'} na druhém lehátku ${names.join(' a ')}`,
    save: (time: string, name: string) => `Uložit: ${time}, ${name}`,
    missing: {
      name: 'Napište jméno',
      resource: 'Vyberte místo',
      closed: 'Vyberte jiný den',
      start: 'Vyberte čas',
      length: 'Vyberte čas',
      taken: 'Vyberte čas',
    } satisfies Record<Problem, string>,
  },

  saved: {
    created: 'Rezervace je uložená',
    changed: 'Změna je uložená',
    done: 'Hotovo',
    another: 'Další rezervace',
  },

  messages: {
    cancelled: (name: string, time: string) => `Zrušeno: ${name}, ${time}`,
    noteChanged: 'Poznámka je změněná',
    noteRemoved: 'Poznámka je smazaná',
    exported: 'Kopie do Excelu je uložená v tabletu',
    exportFailed: 'Kopii se nepodařilo uložit. Zkuste to prosím znovu.',
    writeRefused: 'Poslední změna se neuložila a byla vrácena. Zavolejte prosím synovi.',
    saveFailed: 'Změnu se nepodařilo uložit. Zkuste to prosím znovu.',
  },

  backups: {
    safe: 'Rezervace jsou v bezpečí',
    stale: 'Pozor, poslední záloha je stará',
    none: 'Zatím není žádná záloha',
    sample: 'Ukázka. Zálohování zatím neběží.',
    test: 'Zkušební verze. Zálohování zatím neběží.',
    last: (when: string) => `Poslední kopie: ${when}.`,
    nextTonight: 'Další se udělá dnes v noci.',
    callSon: 'Zavolejte prosím synovi.',
    today: (time: string) => `dnes ${at(time)}`,
    yesterday: (time: string) => `včera ${at(time)}`,
    earlier: (day: string, time: string) => `${day.toLocaleLowerCase('cs')} ${at(time)}`,
    recent: 'Kopie z posledních dnů',
    copy: (day: string, time: string) => `${day}, ${formatTime(time)}`,
    bookings: (n: number) => plural(n, 'rezervace', 'rezervace', 'rezervací'),
    export: 'Uložit kopii do Excelu',
    exportHelp: 'Vytvoří v tabletu soubor se všemi rezervacemi, jako byla stará tabulka.',
    wrongTitle: 'Něco nesedí?',
    wrongText: 'Tady se nedá nic smazat. Zavolejte synovi, umí vrátit kterýkoli den z tohoto seznamu.',
    version: (v: string) => `Verze aplikace ${v}`,
  },

  excel: {
    sheet: 'Rezervace',
    file: (date: string) => `rezervace-${date}.xlsx`,
    headers: ['Datum', 'Den', 'Od', 'Do', 'Místo', 'Jméno', 'Stav'],
    booked: 'Platí',
    cancelled: 'Zrušeno',
    weekday: (date: string) => DAYS[weekdayOf(date) - 1] ?? '',
  },
};
