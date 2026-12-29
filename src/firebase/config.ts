/** Public by design: access is protected by the security rules, not by these values. */
const live = {
  apiKey: 'AIzaSyDDTx8IhONW4vzrgllbtmA0xgqRnpRJJwQ',
  authDomain: 'salon-live-2d34a.firebaseapp.com',
  projectId: 'salon-live-2d34a',
  appId: '1:974024668821:web:6c1b2b1fcbbfc99bb08d9c',
};

const test = {
  apiKey: 'AIzaSyD6I-6ljT-qQu4uaak6Ao9XtuD7xNLmPaU',
  authDomain: 'salon-test-95e4b.firebaseapp.com',
  projectId: 'salon-test-95e4b',
  appId: '1:373477020410:web:683b5895837ba4316b6f43',
};

/** The published app uses the real bookings. Everything run on a laptop uses the test ones. */
export const firebaseConfig = import.meta.env.MODE === 'production' ? live : test;
