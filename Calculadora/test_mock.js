const fs = require('fs');

let html = fs.readFileSync('index.html', 'utf-8');
const start = html.indexOf('const seedDataOffline = {');
const end = html.indexOf('    ]\n};\n', start) + 8;
const seedData = html.substring(start, end).replace('const seedDataOffline = ', '').replace(/;$/, '');
let seed;
try { seed = JSON.parse(seedData); } catch(e) { console.error('Parse err:', e); process.exit(1); }

let appData = seed;

// Mock enough of DOM
class ClassList {
    constructor() { this.classes = new Set(); }
    add(c) { this.classes.add(c); }
    remove(c) { this.classes.delete(c); }
    contains(c) { return this.classes.has(c); }
}

class DOMNode {
    constructor(tag) { 
        this.tagName = tag; 
        this.className = ''; 
        this.innerHTML = ''; 
        this.children = []; 
        this.classList = new ClassList();
        this.listeners = {};
    }
    appendChild(c) { this.children.push(c); }
    addEventListener(evt, cb) { this.listeners[evt] = cb; }
    querySelector(sel) {
        if (sel === '.cart-cb-jarabe' && this.innerHTML.includes('cart-cb-jarabe')) return new DOMNode('input');
        if (sel === '.cart-cb' && this.innerHTML.includes('cart-cb')) return new DOMNode('input');
        if (sel === '.btn-add-molde' && this.innerHTML.includes('btn-add-molde')) return new DOMNode('button');
        if (sel.startsWith('#moldes-')) return new DOMNode('div');
        return null;
    }
    querySelectorAll(sel) {
        if (sel === '.cart-inp') return [new DOMNode('input')];
        if (sel === '.m-select, .m-inp' || sel === '.m-del') return [];
        return [];
    }
}

global.document = {
    getElementById: (id) => new DOMNode('div'),
    createElement: (tag) => new DOMNode(tag)
};

// State
let uiState = { cart: [], activeTabCat: null };
global.showToast = function(m) { console.log("TOAST:", m); };

// Provide methods needed
function removeFromCart(id) {}
function addMoldeToCartItem(id) {}

// Evaluate the renderCart function exactly as it is
const scriptStart = html.indexOf('function renderCart()');
const scriptEnd = html.indexOf('function addMoldeToCartItem', scriptStart);
eval(html.substring(scriptStart, scriptEnd));

uiState.cart.push({
    id: 'cart_1',
    receta: { nombre: 'Pastel de Mantequilla' },
    categoria: { nombre: 'Pastel Mantequilla', tipo: 'normal' },
    cantidades: { recetas: 1 },
    baseGalleta: { activa: false, moldes: [] }
});
console.log('--- TEST 1: Pastel Mantequilla ---');
try { renderCart(); console.log('OK'); } catch(e) { console.error('Error:', e); }

uiState.cart.push({
    id: 'cart_2',
    receta: { nombre: 'Cheese Horneado' },
    categoria: { nombre: 'Cheesecake', tipo: 'normal' },
    cantidades: { recetas: 1 },
    baseGalleta: { activa: false, moldes: [] }
});
console.log('--- TEST 2: + Cheesecake ---');
try { renderCart(); console.log('OK'); } catch(e) { console.error('Error:', e); }

uiState.cart.push({
    id: 'cart_3',
    receta: { nombre: 'Tres Leches Vainilla' },
    categoria: { nombre: 'Tres Leches', tipo: 'normal' },
    cantidades: { pan: 1, jarabe: 1, incluirJarabe: true },
    baseGalleta: { activa: false, moldes: [] }
});
console.log('--- TEST 3: + Tres Leches ---');
try { renderCart(); console.log('OK'); } catch(e) { console.error('Error:', e); }

