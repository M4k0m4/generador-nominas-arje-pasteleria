const fs = require('fs');

// Read the index.html
let html = fs.readFileSync('index.html', 'utf-8');

// Extract seedDataOffline
const start = html.indexOf('const seedDataOffline = {');
const end = html.indexOf('    ]\n};', start) + 8;
const seedData = html.substring(start, end).replace('const seedDataOffline = ', '').replace(/;$/, '');
const seed = JSON.parse(seedData);

let appData = seed;

// Extract logic
const scriptStart = html.indexOf('// ==========================================');
const script = html.substring(scriptStart, html.indexOf('</script>'));

// Mock DOM
const { JSDOM } = require('jsdom');
const dom = new JSDOM(`
  <div id="cart-items-list"></div>
  <div id="empty-cart-msg" class="hidden"></div>
  <button id="btn-mandar-produccion" class="hidden"></button>
`);
global.document = dom.window.document;

// Execute script logic in this context
eval(script);

appData = seed; // Ensure appData is populated
uiState.cart = [];

// Mock showToast
global.showToast = function(msg) { console.log('TOAST:', msg); }

console.log('Adding first item (Cheesecake)...');
try {
    addToCart(3); // Assuming 3 is a cheesecake? We need a real ID.
    console.log('Cart length:', uiState.cart.length);
} catch(e) { console.error('Error adding 1:', e); }

console.log('Adding second item (Tres Leches)...');
try {
    addToCart(1); 
    console.log('Cart length:', uiState.cart.length);
} catch(e) { console.error('Error adding 2:', e); }

