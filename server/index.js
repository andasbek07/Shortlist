import { openDatabase, local } from './db/database.js';
import { createApp } from './app.js';

const port = Number(process.env.PORT || 3000);
try {
  const { db } = await openDatabase();
  const app = createApp(db, local);
  app.listen(port, '127.0.0.1', error => {
    if (error) {
      console.error('Cannot listen on port', port, error.message);
      process.exit(1);
    }
    console.log('Shortlist is ready at http://127.0.0.1:' + port);
    console.log('PostgreSQL:', local ? 'local, demo account enabled' : 'external');
  });
} catch (error) {
  console.error('Cannot start PostgreSQL. Check .env and the database port.', error?.message || '');
  process.exit(1);
}
