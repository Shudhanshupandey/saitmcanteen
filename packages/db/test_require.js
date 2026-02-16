
try {
    const db = require('./dist/index.js');
    console.log('Success loaded db');
    console.log('Exports:', Object.keys(db));
} catch (e) {
    console.error('Error loading db:', e);
}
