
// ==========================================
// CONFIGURACIÓN
// ==========================================
const SUPABASE_URL = 'YOUR_SUPABASE_URL';
const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';
const supabaseClient = (SUPABASE_URL !== 'YOUR_SUPABASE_URL' && window.supabase) 
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) 
    : null;

async function sha256(message) {
    const msgBuffer = new TextEncoder().encode(message);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

function showToast(message, duration = 3000) {
    const toast = document.getElementById('toast');
    if (toast) {
        toast.textContent = message;
        toast.classList.remove('hidden');
        setTimeout(() => toast.classList.add('hidden'), duration);
    } else {
        alert(message);
    }
}

// ==========================================
// DB & CACHÉ
// ==========================================
let appData = { categorias: [], recetas: [], ingredientes: [], batidoras: [], moldes: [], bases_galleta: [], config_app: {} };

const seedDataOffline = {
    "config_app": {
        "huevo_modo": "junto",
        "password_hash": "03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4",
        "nombre_negocio": "Arj\u00e9 Pasteler\u00eda",
        "version": "1.0"
    },
    "categorias": [
        {
            "id": "c1",
            "nombre": "Tres Leches",
            "tipo": "batidora",
            "orden": 1,
            "activo": true
        },
        {
            "id": "c2",
            "nombre": "Pastel Mantequilla",
            "tipo": "batidora",
            "orden": 2,
            "activo": true
        },
        {
            "id": "c3",
            "nombre": "Cheesecake",
            "tipo": "receta",
            "orden": 3,
            "activo": true
        },
        {
            "id": "c4",
            "nombre": "Flan Napolitano",
            "tipo": "flan",
            "orden": 4,
            "activo": true
        },
        {
            "id": "c5",
            "nombre": "Gelatina",
            "tipo": "receta",
            "orden": 5,
            "activo": true
        }
    ],
    "recetas": [
        {
            "id": "r1_1_p",
            "categoria_id": "c1",
            "nombre": "Vainilla",
            "subtipo": "pan",
            "es_principal": true,
            "activo": true,
            "unidad_base": "kilo"
        },
        {
            "id": "r1_1_j",
            "categoria_id": "c1",
            "nombre": "Vainilla",
            "subtipo": "jarabe",
            "es_principal": false,
            "receta_padre_id": "r1_1_p",
            "activo": true,
            "unidad_base": "receta"
        },
        {
            "id": "r1_2_p",
            "categoria_id": "c1",
            "nombre": "Moka",
            "subtipo": "pan",
            "es_principal": true,
            "activo": true,
            "unidad_base": "kilo"
        },
        {
            "id": "r1_2_j",
            "categoria_id": "c1",
            "nombre": "Moka",
            "subtipo": "jarabe",
            "es_principal": false,
            "receta_padre_id": "r1_2_p",
            "activo": true,
            "unidad_base": "receta"
        },
        {
            "id": "r1_3_p",
            "categoria_id": "c1",
            "nombre": "Chocolate",
            "subtipo": "pan",
            "es_principal": true,
            "activo": true,
            "unidad_base": "kilo"
        },
        {
            "id": "r1_3_j",
            "categoria_id": "c1",
            "nombre": "Chocolate",
            "subtipo": "jarabe",
            "es_principal": false,
            "receta_padre_id": "r1_3_p",
            "activo": true,
            "unidad_base": "receta"
        },
        {
            "id": "r2_1",
            "categoria_id": "c2",
            "nombre": "Vainilla",
            "subtipo": "pan",
            "es_principal": true,
            "activo": true,
            "unidad_base": "kilo"
        },
        {
            "id": "r2_2",
            "categoria_id": "c2",
            "nombre": "Chocolate",
            "subtipo": "pan",
            "es_principal": true,
            "activo": true,
            "unidad_base": "kilo"
        },
        {
            "id": "r2_3",
            "categoria_id": "c2",
            "nombre": "Red Velvet",
            "subtipo": "pan",
            "es_principal": true,
            "activo": true,
            "unidad_base": "kilo"
        },
        {
            "id": "r2_4",
            "categoria_id": "c2",
            "nombre": "Zanahoria",
            "subtipo": "pan",
            "es_principal": true,
            "activo": true,
            "unidad_base": "kilo"
        },
        {
            "id": "r3_1",
            "categoria_id": "c3",
            "nombre": "Horneado",
            "subtipo": "masa",
            "es_principal": true,
            "activo": true,
            "unidad_base": "receta"
        },
        {
            "id": "r3_2",
            "categoria_id": "c3",
            "nombre": "Fr\u00edo Oreo Nutella",
            "subtipo": "masa",
            "es_principal": true,
            "activo": true,
            "unidad_base": "receta"
        },
        {
            "id": "r4_1_f",
            "categoria_id": "c4",
            "nombre": "Flan Napolitano",
            "subtipo": "flan",
            "es_principal": true,
            "activo": true,
            "unidad_base": "receta"
        },
        {
            "id": "r4_1_c",
            "categoria_id": "c4",
            "nombre": "Flan Napolitano",
            "subtipo": "caramelo",
            "es_principal": false,
            "receta_padre_id": "r4_1_f",
            "activo": true,
            "unidad_base": "receta"
        },
        {
            "id": "r5_1",
            "categoria_id": "c5",
            "nombre": "Base de color",
            "subtipo": "gelatina",
            "es_principal": true,
            "activo": true,
            "unidad_base": "receta"
        }
    ],
    "ingredientes": [
        {
            "nombre": "Harina",
            "cantidad": 900,
            "unidad": "g",
            "receta_id": "r1_1_p",
            "orden": 1,
            "es_huevo": false
        },
        {
            "nombre": "Az\u00facar blanca o refinada",
            "cantidad": 450,
            "unidad": "g",
            "receta_id": "r1_1_p",
            "orden": 2,
            "es_huevo": false
        },
        {
            "nombre": "Royal",
            "cantidad": 4,
            "unidad": "cdas",
            "receta_id": "r1_1_p",
            "orden": 3,
            "es_huevo": false
        },
        {
            "nombre": "Bicarbonato",
            "cantidad": 0.5,
            "unidad": "cda",
            "receta_id": "r1_1_p",
            "orden": 4,
            "es_huevo": false
        },
        {
            "nombre": "Blanquillos",
            "cantidad": 38,
            "unidad": "pieza",
            "receta_id": "r1_1_p",
            "orden": 5,
            "es_huevo": true
        },
        {
            "nombre": "Leche Nutri",
            "cantidad": 500,
            "unidad": "ml",
            "receta_id": "r1_1_p",
            "orden": 6,
            "es_huevo": false
        },
        {
            "nombre": "Leche condensada",
            "cantidad": 0.666,
            "unidad": "lata",
            "receta_id": "r1_1_j",
            "orden": 1,
            "es_huevo": false
        },
        {
            "nombre": "Media crema",
            "cantidad": 1,
            "unidad": "pieza",
            "receta_id": "r1_1_j",
            "orden": 2,
            "es_huevo": false
        },
        {
            "nombre": "Leche clavel Carnation",
            "cantidad": 1,
            "unidad": "lata",
            "receta_id": "r1_1_j",
            "orden": 3,
            "es_huevo": false
        },
        {
            "nombre": "Leche Santa Clara",
            "cantidad": 1,
            "unidad": "L",
            "receta_id": "r1_1_j",
            "orden": 4,
            "es_huevo": false
        },
        {
            "nombre": "Grenetina",
            "cantidad": 5,
            "unidad": "g",
            "receta_id": "r1_1_j",
            "orden": 5,
            "es_huevo": false
        },
        {
            "nombre": "Rompope",
            "cantidad": 2,
            "unidad": "cdas",
            "receta_id": "r1_1_j",
            "orden": 6,
            "es_huevo": false
        },
        {
            "nombre": "Vodka",
            "cantidad": 2,
            "unidad": "cdas",
            "receta_id": "r1_1_j",
            "orden": 7,
            "es_huevo": false
        },
        {
            "nombre": "Vainilla",
            "cantidad": 1,
            "unidad": "cda",
            "receta_id": "r1_1_j",
            "orden": 8,
            "es_huevo": false
        },
        {
            "nombre": "Harina",
            "cantidad": 900,
            "unidad": "g",
            "receta_id": "r1_2_p",
            "orden": 1,
            "es_huevo": false
        },
        {
            "nombre": "Az\u00facar morena o est\u00e1ndar",
            "cantidad": 450,
            "unidad": "g",
            "receta_id": "r1_2_p",
            "orden": 2,
            "es_huevo": false
        },
        {
            "nombre": "Royal",
            "cantidad": 4,
            "unidad": "cdas",
            "receta_id": "r1_2_p",
            "orden": 3,
            "es_huevo": false
        },
        {
            "nombre": "Bicarbonato",
            "cantidad": 0.5,
            "unidad": "cda",
            "receta_id": "r1_2_p",
            "orden": 4,
            "es_huevo": false
        },
        {
            "nombre": "Blanquillos",
            "cantidad": 38,
            "unidad": "pieza",
            "receta_id": "r1_2_p",
            "orden": 5,
            "es_huevo": true
        },
        {
            "nombre": "Cocoa para red",
            "cantidad": 64,
            "unidad": "g",
            "receta_id": "r1_2_p",
            "orden": 6,
            "es_huevo": false
        },
        {
            "nombre": "Leche Nutri",
            "cantidad": 500,
            "unidad": "ml",
            "receta_id": "r1_2_p",
            "orden": 7,
            "es_huevo": false
        },
        {
            "nombre": "Leche condensada",
            "cantidad": 0.666,
            "unidad": "lata",
            "receta_id": "r1_2_j",
            "orden": 1,
            "es_huevo": false
        },
        {
            "nombre": "Media crema",
            "cantidad": 1,
            "unidad": "pieza",
            "receta_id": "r1_2_j",
            "orden": 2,
            "es_huevo": false
        },
        {
            "nombre": "Leche clavel Carnation",
            "cantidad": 1,
            "unidad": "lata",
            "receta_id": "r1_2_j",
            "orden": 3,
            "es_huevo": false
        },
        {
            "nombre": "Leche Santa Clara",
            "cantidad": 1,
            "unidad": "L",
            "receta_id": "r1_2_j",
            "orden": 4,
            "es_huevo": false
        },
        {
            "nombre": "Caf\u00e9",
            "cantidad": 20,
            "unidad": "g",
            "receta_id": "r1_2_j",
            "orden": 5,
            "es_huevo": false
        },
        {
            "nombre": "Sabor color y aroma chocolate",
            "cantidad": 3,
            "unidad": "cdas",
            "receta_id": "r1_2_j",
            "orden": 6,
            "es_huevo": false
        },
        {
            "nombre": "Grenetina",
            "cantidad": 5,
            "unidad": "g",
            "receta_id": "r1_2_j",
            "orden": 7,
            "es_huevo": false
        },
        {
            "nombre": "Vodka",
            "cantidad": 2,
            "unidad": "cdas",
            "receta_id": "r1_2_j",
            "orden": 8,
            "es_huevo": false
        },
        {
            "nombre": "Vainilla",
            "cantidad": 1,
            "unidad": "cda",
            "receta_id": "r1_2_j",
            "orden": 9,
            "es_huevo": false
        },
        {
            "nombre": "Harina",
            "cantidad": 900,
            "unidad": "g",
            "receta_id": "r1_3_p",
            "orden": 1,
            "es_huevo": false
        },
        {
            "nombre": "Az\u00facar morena o est\u00e1ndar",
            "cantidad": 450,
            "unidad": "g",
            "receta_id": "r1_3_p",
            "orden": 2,
            "es_huevo": false
        },
        {
            "nombre": "Royal",
            "cantidad": 4,
            "unidad": "cdas",
            "receta_id": "r1_3_p",
            "orden": 3,
            "es_huevo": false
        },
        {
            "nombre": "Bicarbonato",
            "cantidad": 0.5,
            "unidad": "cda",
            "receta_id": "r1_3_p",
            "orden": 4,
            "es_huevo": false
        },
        {
            "nombre": "Blanquillos",
            "cantidad": 38,
            "unidad": "pieza",
            "receta_id": "r1_3_p",
            "orden": 5,
            "es_huevo": true
        },
        {
            "nombre": "Cocoa para red",
            "cantidad": 64,
            "unidad": "g",
            "receta_id": "r1_3_p",
            "orden": 6,
            "es_huevo": false
        },
        {
            "nombre": "Leche Nutri",
            "cantidad": 500,
            "unidad": "ml",
            "receta_id": "r1_3_p",
            "orden": 7,
            "es_huevo": false
        },
        {
            "nombre": "Leche condensada",
            "cantidad": 0.666,
            "unidad": "lata",
            "receta_id": "r1_3_j",
            "orden": 1,
            "es_huevo": false
        },
        {
            "nombre": "Media crema",
            "cantidad": 1,
            "unidad": "pieza",
            "receta_id": "r1_3_j",
            "orden": 2,
            "es_huevo": false
        },
        {
            "nombre": "Leche clavel Carnation",
            "cantidad": 1,
            "unidad": "lata",
            "receta_id": "r1_3_j",
            "orden": 3,
            "es_huevo": false
        },
        {
            "nombre": "Leche Santa Clara",
            "cantidad": 1,
            "unidad": "L",
            "receta_id": "r1_3_j",
            "orden": 4,
            "es_huevo": false
        },
        {
            "nombre": "Sabor color y aroma chocolate",
            "cantidad": 3,
            "unidad": "cdas",
            "receta_id": "r1_3_j",
            "orden": 5,
            "es_huevo": false
        },
        {
            "nombre": "Grenetina",
            "cantidad": 5,
            "unidad": "g",
            "receta_id": "r1_3_j",
            "orden": 6,
            "es_huevo": false
        },
        {
            "nombre": "Vodka",
            "cantidad": 2,
            "unidad": "cdas",
            "receta_id": "r1_3_j",
            "orden": 7,
            "es_huevo": false
        },
        {
            "nombre": "Vainilla",
            "cantidad": 1,
            "unidad": "cda",
            "receta_id": "r1_3_j",
            "orden": 8,
            "es_huevo": false
        },
        {
            "nombre": "Ralladura de naranja verde",
            "cantidad": 1,
            "unidad": "pieza",
            "receta_id": "r2_1",
            "orden": 1,
            "es_huevo": false
        },
        {
            "nombre": "Az\u00facar blanca o refinada",
            "cantidad": 700,
            "unidad": "g",
            "receta_id": "r2_1",
            "orden": 2,
            "es_huevo": false
        },
        {
            "nombre": "Margarina San Antonio",
            "cantidad": 500,
            "unidad": "g",
            "receta_id": "r2_1",
            "orden": 3,
            "es_huevo": false
        },
        {
            "nombre": "Mantequilla Gloria",
            "cantidad": 500,
            "unidad": "g",
            "receta_id": "r2_1",
            "orden": 4,
            "es_huevo": false
        },
        {
            "nombre": "Blanquillos",
            "cantidad": 16,
            "unidad": "pieza",
            "receta_id": "r2_1",
            "orden": 5,
            "es_huevo": true
        },
        {
            "nombre": "Harina",
            "cantidad": 1100,
            "unidad": "g",
            "receta_id": "r2_1",
            "orden": 6,
            "es_huevo": false
        },
        {
            "nombre": "Royal",
            "cantidad": 4.5,
            "unidad": "cdas",
            "receta_id": "r2_1",
            "orden": 7,
            "es_huevo": false
        },
        {
            "nombre": "Bicarbonato",
            "cantidad": 0.5,
            "unidad": "cda",
            "receta_id": "r2_1",
            "orden": 8,
            "es_huevo": false
        },
        {
            "nombre": "Sal",
            "cantidad": 1,
            "unidad": "pizca",
            "receta_id": "r2_1",
            "orden": 9,
            "es_huevo": false
        },
        {
            "nombre": "Vodka",
            "cantidad": 4,
            "unidad": "cdas",
            "receta_id": "r2_1",
            "orden": 10,
            "es_huevo": false
        },
        {
            "nombre": "Vainilla blanca",
            "cantidad": 4,
            "unidad": "cdas",
            "receta_id": "r2_1",
            "orden": 11,
            "es_huevo": false
        },
        {
            "nombre": "Leche Nutri",
            "cantidad": 400,
            "unidad": "ml",
            "receta_id": "r2_1",
            "orden": 12,
            "es_huevo": false
        },
        {
            "nombre": "Az\u00facar morena o est\u00e1ndar",
            "cantidad": 1000,
            "unidad": "g",
            "receta_id": "r2_2",
            "orden": 1,
            "es_huevo": false
        },
        {
            "nombre": "Margarina San Antonio",
            "cantidad": 500,
            "unidad": "g",
            "receta_id": "r2_2",
            "orden": 2,
            "es_huevo": false
        },
        {
            "nombre": "Mantequilla Gloria",
            "cantidad": 500,
            "unidad": "g",
            "receta_id": "r2_2",
            "orden": 3,
            "es_huevo": false
        },
        {
            "nombre": "Blanquillos",
            "cantidad": 20,
            "unidad": "pieza",
            "receta_id": "r2_2",
            "orden": 4,
            "es_huevo": true
        },
        {
            "nombre": "Harina",
            "cantidad": 1125,
            "unidad": "g",
            "receta_id": "r2_2",
            "orden": 5,
            "es_huevo": false
        },
        {
            "nombre": "Royal",
            "cantidad": 4.5,
            "unidad": "cdas",
            "receta_id": "r2_2",
            "orden": 6,
            "es_huevo": false
        },
        {
            "nombre": "Bicarbonato",
            "cantidad": 0.5,
            "unidad": "cda",
            "receta_id": "r2_2",
            "orden": 7,
            "es_huevo": false
        },
        {
            "nombre": "Sal",
            "cantidad": 1,
            "unidad": "pizca",
            "receta_id": "r2_2",
            "orden": 8,
            "es_huevo": false
        },
        {
            "nombre": "Vodka",
            "cantidad": 5,
            "unidad": "cdas",
            "receta_id": "r2_2",
            "orden": 9,
            "es_huevo": false
        },
        {
            "nombre": "Vainilla oscura",
            "cantidad": 5,
            "unidad": "cdas",
            "receta_id": "r2_2",
            "orden": 10,
            "es_huevo": false
        },
        {
            "nombre": "Leche Nutri",
            "cantidad": 500,
            "unidad": "ml",
            "receta_id": "r2_2",
            "orden": 11,
            "es_huevo": false
        },
        {
            "nombre": "Cocoa Alpezzi",
            "cantidad": 250,
            "unidad": "g",
            "receta_id": "r2_2",
            "orden": 12,
            "es_huevo": false
        },
        {
            "nombre": "Az\u00facar morena o est\u00e1ndar",
            "cantidad": 800,
            "unidad": "g",
            "receta_id": "r2_3",
            "orden": 1,
            "es_huevo": false
        },
        {
            "nombre": "Margarina San Antonio",
            "cantidad": 500,
            "unidad": "g",
            "receta_id": "r2_3",
            "orden": 2,
            "es_huevo": false
        },
        {
            "nombre": "Mantequilla Gloria",
            "cantidad": 500,
            "unidad": "g",
            "receta_id": "r2_3",
            "orden": 3,
            "es_huevo": false
        },
        {
            "nombre": "Blanquillos",
            "cantidad": 16,
            "unidad": "pieza",
            "receta_id": "r2_3",
            "orden": 4,
            "es_huevo": true
        },
        {
            "nombre": "Harina",
            "cantidad": 1100,
            "unidad": "g",
            "receta_id": "r2_3",
            "orden": 5,
            "es_huevo": false
        },
        {
            "nombre": "Cocoa para red velvet",
            "cantidad": 64,
            "unidad": "g",
            "receta_id": "r2_3",
            "orden": 6,
            "es_huevo": false
        },
        {
            "nombre": "Royal",
            "cantidad": 4.5,
            "unidad": "cdas",
            "receta_id": "r2_3",
            "orden": 7,
            "es_huevo": false
        },
        {
            "nombre": "Bicarbonato",
            "cantidad": 0.5,
            "unidad": "cda",
            "receta_id": "r2_3",
            "orden": 8,
            "es_huevo": false
        },
        {
            "nombre": "Sal",
            "cantidad": 1,
            "unidad": "pizca",
            "receta_id": "r2_3",
            "orden": 9,
            "es_huevo": false
        },
        {
            "nombre": "Vainilla oscura",
            "cantidad": 6,
            "unidad": "cdas",
            "receta_id": "r2_3",
            "orden": 10,
            "es_huevo": false
        },
        {
            "nombre": "Sabor color aroma fresa",
            "cantidad": 4,
            "unidad": "cdas",
            "receta_id": "r2_3",
            "orden": 11,
            "es_huevo": false
        },
        {
            "nombre": "Colorante super red",
            "cantidad": 1.5,
            "unidad": "cdas",
            "receta_id": "r2_3",
            "orden": 12,
            "es_huevo": false
        },
        {
            "nombre": "Leche Nutri",
            "cantidad": 300,
            "unidad": "ml",
            "receta_id": "r2_3",
            "orden": 13,
            "es_huevo": false
        },
        {
            "nombre": "Jugo de lim\u00f3n",
            "cantidad": 100,
            "unidad": "ml",
            "receta_id": "r2_3",
            "orden": 14,
            "es_huevo": false
        },
        {
            "nombre": "Az\u00facar blanca o refinada",
            "cantidad": 800,
            "unidad": "g",
            "receta_id": "r2_4",
            "orden": 1,
            "es_huevo": false
        },
        {
            "nombre": "Margarina San Antonio",
            "cantidad": 500,
            "unidad": "g",
            "receta_id": "r2_4",
            "orden": 2,
            "es_huevo": false
        },
        {
            "nombre": "Mantequilla Gloria",
            "cantidad": 500,
            "unidad": "g",
            "receta_id": "r2_4",
            "orden": 3,
            "es_huevo": false
        },
        {
            "nombre": "Blanquillos",
            "cantidad": 16,
            "unidad": "pieza",
            "receta_id": "r2_4",
            "orden": 4,
            "es_huevo": true
        },
        {
            "nombre": "Harina",
            "cantidad": 1150,
            "unidad": "g",
            "receta_id": "r2_4",
            "orden": 5,
            "es_huevo": false
        },
        {
            "nombre": "Royal",
            "cantidad": 4.5,
            "unidad": "cdas",
            "receta_id": "r2_4",
            "orden": 6,
            "es_huevo": false
        },
        {
            "nombre": "Canela en polvo",
            "cantidad": 2,
            "unidad": "cdas",
            "receta_id": "r2_4",
            "orden": 7,
            "es_huevo": false
        },
        {
            "nombre": "Nuez moscada",
            "cantidad": 2,
            "unidad": "pizcas",
            "receta_id": "r2_4",
            "orden": 8,
            "es_huevo": false
        },
        {
            "nombre": "Bicarbonato",
            "cantidad": 2,
            "unidad": "cdas",
            "receta_id": "r2_4",
            "orden": 9,
            "es_huevo": false
        },
        {
            "nombre": "Sal",
            "cantidad": 1,
            "unidad": "pizca",
            "receta_id": "r2_4",
            "orden": 10,
            "es_huevo": false
        },
        {
            "nombre": "Vainilla oscura",
            "cantidad": 4,
            "unidad": "cdas",
            "receta_id": "r2_4",
            "orden": 11,
            "es_huevo": false
        },
        {
            "nombre": "Jengibre",
            "cantidad": 4,
            "unidad": "pizcas",
            "receta_id": "r2_4",
            "orden": 12,
            "es_huevo": false
        },
        {
            "nombre": "Pi\u00f1a ya colada",
            "cantidad": 1,
            "unidad": "taza",
            "receta_id": "r2_4",
            "orden": 13,
            "es_huevo": false
        },
        {
            "nombre": "Coco rayado",
            "cantidad": 2,
            "unidad": "tazas",
            "receta_id": "r2_4",
            "orden": 14,
            "es_huevo": false
        },
        {
            "nombre": "Zanahoria rallada",
            "cantidad": 1000,
            "unidad": "g",
            "receta_id": "r2_4",
            "orden": 15,
            "es_huevo": false
        },
        {
            "nombre": "Pasitas",
            "cantidad": 1,
            "unidad": "taza",
            "receta_id": "r2_4",
            "orden": 16,
            "es_huevo": false
        },
        {
            "nombre": "Vodka",
            "cantidad": 0.5,
            "unidad": "caballito",
            "receta_id": "r2_4",
            "orden": 17,
            "es_huevo": false
        },
        {
            "nombre": "Queso",
            "cantidad": 500,
            "unidad": "g",
            "receta_id": "r3_1",
            "orden": 1,
            "es_huevo": false
        },
        {
            "nombre": "Az\u00facar blanca o refinada",
            "cantidad": 120,
            "unidad": "g",
            "receta_id": "r3_1",
            "orden": 2,
            "es_huevo": false
        },
        {
            "nombre": "Blanquillos",
            "cantidad": 6,
            "unidad": "pieza",
            "receta_id": "r3_1",
            "orden": 3,
            "es_huevo": true
        },
        {
            "nombre": "Vainilla blanca",
            "cantidad": 1,
            "unidad": "cda",
            "receta_id": "r3_1",
            "orden": 4,
            "es_huevo": false
        },
        {
            "nombre": "Ralladura de lim\u00f3n",
            "cantidad": 1,
            "unidad": "pieza",
            "notas": "Lim\u00f3n grande o 2 chicos",
            "receta_id": "r3_1",
            "orden": 5,
            "es_huevo": false
        },
        {
            "nombre": "Jugo de lim\u00f3n",
            "cantidad": 1,
            "unidad": "pieza",
            "notas": "Lim\u00f3n grande o 2 chicos",
            "receta_id": "r3_1",
            "orden": 6,
            "es_huevo": false
        },
        {
            "nombre": "Maizena",
            "cantidad": 6,
            "unidad": "cdas",
            "receta_id": "r3_1",
            "orden": 7,
            "es_huevo": false
        },
        {
            "nombre": "Chantilly",
            "cantidad": 350,
            "unidad": "ml",
            "receta_id": "r3_1",
            "orden": 8,
            "es_huevo": false
        },
        {
            "nombre": "Queso",
            "cantidad": 450,
            "unidad": "g",
            "receta_id": "r3_2",
            "orden": 1,
            "es_huevo": false
        },
        {
            "nombre": "Leche condensada",
            "cantidad": 1,
            "unidad": "lata",
            "receta_id": "r3_2",
            "orden": 2,
            "es_huevo": false
        },
        {
            "nombre": "Media crema",
            "cantidad": 1,
            "unidad": "pieza",
            "receta_id": "r3_2",
            "orden": 3,
            "es_huevo": false
        },
        {
            "nombre": "Chantilly",
            "cantidad": 300,
            "unidad": "ml",
            "receta_id": "r3_2",
            "orden": 4,
            "es_huevo": false
        },
        {
            "nombre": "Agua",
            "cantidad": 1.25,
            "unidad": "tazas",
            "receta_id": "r3_2",
            "orden": 5,
            "es_huevo": false
        },
        {
            "nombre": "Grenetina",
            "cantidad": 30,
            "unidad": "g",
            "receta_id": "r3_2",
            "orden": 6,
            "es_huevo": false
        },
        {
            "nombre": "Vainilla oscura",
            "cantidad": 1,
            "unidad": "cda",
            "receta_id": "r3_2",
            "orden": 7,
            "es_huevo": false
        },
        {
            "nombre": "Az\u00facar morena",
            "cantidad": 48,
            "unidad": "cdas",
            "receta_id": "r4_1_c",
            "orden": 1,
            "es_huevo": false
        },
        {
            "nombre": "Vainilla oscura",
            "cantidad": 8,
            "unidad": "cdas",
            "receta_id": "r4_1_c",
            "orden": 2,
            "es_huevo": false
        },
        {
            "nombre": "Queso",
            "cantidad": 120,
            "unidad": "g",
            "receta_id": "r4_1_f",
            "orden": 1,
            "es_huevo": false
        },
        {
            "nombre": "Blanquillos",
            "cantidad": 6,
            "unidad": "pieza",
            "receta_id": "r4_1_f",
            "orden": 2,
            "es_huevo": true
        },
        {
            "nombre": "Maizena",
            "cantidad": 1,
            "unidad": "cda",
            "receta_id": "r4_1_f",
            "orden": 3,
            "es_huevo": false
        },
        {
            "nombre": "Leche condensada",
            "cantidad": 0.5,
            "unidad": "lata",
            "notas": "+ 2 cdas adicionales",
            "receta_id": "r4_1_f",
            "orden": 4,
            "es_huevo": false
        },
        {
            "nombre": "Leche clavel Carnation",
            "cantidad": 0.666,
            "unidad": "taza",
            "receta_id": "r4_1_f",
            "orden": 5,
            "es_huevo": false
        },
        {
            "nombre": "Leche Nutri",
            "cantidad": 0.666,
            "unidad": "taza",
            "receta_id": "r4_1_f",
            "orden": 6,
            "es_huevo": false
        },
        {
            "nombre": "Vainilla oscura",
            "cantidad": 2,
            "unidad": "cdas",
            "receta_id": "r4_1_f",
            "orden": 7,
            "es_huevo": false
        },
        {
            "nombre": "Gelatina de sabor",
            "cantidad": 1,
            "unidad": "sobre",
            "receta_id": "r5_1",
            "orden": 1,
            "es_huevo": false
        },
        {
            "nombre": "Agua caliente",
            "cantidad": 450,
            "unidad": "ml",
            "receta_id": "r5_1",
            "orden": 2,
            "es_huevo": false
        },
        {
            "nombre": "Agua templada",
            "cantidad": 450,
            "unidad": "ml",
            "receta_id": "r5_1",
            "orden": 3,
            "es_huevo": false
        }
    ],
    "batidoras": [
        {
            "id": "b1",
            "nombre": "Batidora 2kg",
            "cap_nominal": 2,
            "cap_max": 2,
            "cap_min": 0.5,
            "activo": true
        },
        {
            "id": "b2",
            "nombre": "Batidora 3.5kg",
            "cap_nominal": 3.5,
            "cap_max": 4,
            "cap_min": 0.5,
            "activo": true
        },
        {
            "id": "b3",
            "nombre": "Batidora 5.5kg",
            "cap_nominal": 5.5,
            "cap_max": 6,
            "cap_min": 0.5,
            "activo": true
        }
    ],
    "moldes": [
        {
            "id": "m1",
            "nombre": "Molde 15cm",
            "activo": true
        },
        {
            "id": "m2",
            "nombre": "Molde 20cm",
            "activo": true
        }
    ],
    "bases_galleta": [
        {
            "molde_id": "m1",
            "tipo_galleta": "maria",
            "gramos_galleta": 200,
            "gramos_margarina": 115
        },
        {
            "molde_id": "m1",
            "tipo_galleta": "oreo",
            "gramos_galleta": 200,
            "gramos_margarina": 85
        },
        {
            "molde_id": "m2",
            "tipo_galleta": "maria",
            "gramos_galleta": 300,
            "gramos_margarina": 150
        },
        {
            "molde_id": "m2",
            "tipo_galleta": "oreo",
            "gramos_galleta": 300,
            "gramos_margarina": 120
        }
    ]
};

let uiState = {
    cart: [],
    activeTabCat: null
};

function saveToLocalStorage() {
    localStorage.setItem('arje_recetas', JSON.stringify(appData));
    localStorage.setItem('arje_cache_ts', new Date().toISOString());
}

function loadFromLocalStorage() {
    appData = JSON.parse(JSON.stringify(seedDataOffline));
    saveToLocalStorage();
}

// ==========================================
// LÓGICA DE NEGOCIO (calc.js adaptado)
// ==========================================

function distribuirBatidoras(kilosTotales, batidoras) {
    let sugerencia = [];
    let kilosRestantes = kilosTotales;
    let bSorted = [...batidoras].sort((a, b) => b.cap_nominal - a.cap_nominal);

    while (kilosRestantes > 0.1) {
        let batidoraElegida = null;
        for (let b of bSorted) {
            if (kilosRestantes >= b.cap_min && kilosRestantes <= b.cap_max) {
                batidoraElegida = { batidora: b, kilos: kilosRestantes };
                break;
            }
        }
        if (!batidoraElegida) {
            for (let b of bSorted) {
                if (kilosRestantes >= b.cap_nominal) {
                    batidoraElegida = { batidora: b, kilos: b.cap_nominal };
                    break;
                }
            }
        }
        if (!batidoraElegida) {
            batidoraElegida = { batidora: bSorted[bSorted.length - 1], kilos: kilosRestantes };
        }

        batidoraElegida.kilos = Math.round(batidoraElegida.kilos * 100) / 100;
        sugerencia.push(batidoraElegida);
        kilosRestantes -= batidoraElegida.kilos;
    }
    return { sugerencia };
}

function escalar(ingredientes, factor, modoHuevo) {
    let list = [];
    ingredientes.sort((a,b) => a.orden - b.orden).forEach(ing => {
        let baseQty = ing.cantidad;
        if (ing.unidad === 'pizca' || ing.unidad === 'al gusto') {
            list.push({ ...ing });
            return;
        }
        let calc = baseQty * factor;
        if (calc > 0) {
            if (ing.es_huevo && modoHuevo === 'separado') {
                list.push({ nombre: 'Claras', cantidad: Math.ceil(calc), unidad: 'pieza', notas: ing.notas });
                list.push({ nombre: 'Yemas', cantidad: Math.ceil(calc), unidad: 'pieza', notas: ing.notas });
            } else {
                let formatted = ing.es_huevo ? Math.ceil(calc) : Number(calc.toFixed(2));
                list.push({ ...ing, cantidad: formatted });
            }
        }
    });
    return list;
}

function calcularCheesecake(ingsMasa, numRecetas, moldesSeleccionados, bdBases, modoHuevo) {
    const masa = escalar(ingsMasa, numRecetas, modoHuevo);
    const bases = [];
    if (moldesSeleccionados && moldesSeleccionados.length > 0) {
        moldesSeleccionados.forEach(m => {
            const baseData = bdBases.find(b => b.molde_id === m.molde_id && b.tipo_galleta === m.tipo_galleta);
            if (baseData) {
                const totalGalleta = baseData.gramos_galleta * m.cantidad_moldes;
                const totalMargarina = baseData.gramos_margarina * m.cantidad_moldes;
                bases.push({
                    molde_id: m.molde_id,
                    cantidad_moldes: m.cantidad_moldes,
                    tipo_galleta: m.tipo_galleta,
                    ingredientes: [
                        { nombre: `Galleta ${m.tipo_galleta.toUpperCase()}`, cantidad: totalGalleta, unidad: 'g' },
                        { nombre: 'Margarina', cantidad: totalMargarina, unidad: 'g' }
                    ]
                });
            }
        });
    }
    return { masa, bases };
}

function calcularFlan(ingsFlan, ingsCaramelo, numRecetas, modoHuevo) {
    const flan = escalar(ingsFlan, numRecetas, modoHuevo);
    const caramelo = escalar(ingsCaramelo, numRecetas, modoHuevo);
    return { flan, caramelo };
}

// ==========================================
// UI LOGIC
// ==========================================

function initUI() {
    document.getElementById('nav-calc').addEventListener('click', () => switchView('view-calc'));
    document.getElementById('nav-admin').addEventListener('click', () => switchView('view-admin'));
    
    document.getElementById('btn-login').addEventListener('click', loginAdmin);
    document.getElementById('btn-save-config').addEventListener('click', saveConfig);
    document.getElementById('btn-mandar-produccion').addEventListener('click', generarProduccion);

    const tabs = document.querySelectorAll('.tab-btn');
    tabs.forEach(t => {
        t.addEventListener('click', (e) => {
            const parent = e.target.closest('.tabs');
            parent.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
            e.target.classList.add('active');
            const targetId = e.target.getAttribute('data-tab');
            const contentParent = parent.nextElementSibling.parentElement;
            contentParent.querySelectorAll('.tab-content').forEach(tc => tc.classList.remove('active'));
            document.getElementById(targetId).classList.add('active');
        });
    });

    renderCatalogTabs();
    if(appData.categorias.length > 0) {
        selectCatalogTab(appData.categorias[0].id);
    }
}

function switchView(viewId) {
    document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
    document.getElementById(viewId).classList.add('active');
    document.querySelectorAll('.nav-btn').forEach(el => el.classList.remove('active'));
    document.getElementById('nav-' + viewId.split('-')[1]).classList.add('active');
}

// ================= CATALOG UI =================

function renderCatalogTabs() {
    const tabsContainer = document.getElementById('catalog-tabs');
    tabsContainer.innerHTML = '';
    const cats = [...appData.categorias].sort((a,b) => a.orden - b.orden);
    cats.forEach(c => {
        const btn = document.createElement('button');
        btn.className = 'catalog-tab';
        btn.textContent = c.nombre;
        btn.onclick = () => selectCatalogTab(c.id);
        tabsContainer.appendChild(btn);
    });
}

function selectCatalogTab(catId) {
    uiState.activeTabCat = catId;
    document.querySelectorAll('.catalog-tab').forEach(btn => {
        btn.classList.remove('active');
        if (btn.textContent === appData.categorias.find(c => c.id === catId).nombre) {
            btn.classList.add('active');
        }
    });

    const itemsContainer = document.getElementById('catalog-items');
    itemsContainer.innerHTML = '';
    const recetas = appData.recetas.filter(r => r.categoria_id === catId && r.es_principal && r.activo);
    
    recetas.forEach(r => {
        const card = document.createElement('div');
        card.className = 'option-card';
        card.innerHTML = `<span>${r.nombre}</span>`;
        card.onclick = () => addToCart(r.id);
        itemsContainer.appendChild(card);
    });
}

// ================= CART UI =================

function addToCart(recetaId) {
    const receta = appData.recetas.find(r => r.id === recetaId);
    const categoria = appData.categorias.find(c => c.id === receta.categoria_id);
    
    const cartItem = {
        id: 'cart_' + Date.now(),
        receta: receta,
        categoria: categoria,
        cantidades: {},
        baseGalleta: { activa: false, moldes: [] }
    };
    
    // Defaults
    if (categoria.nombre === 'Tres Leches') {
        cartItem.cantidades = { pan: 1, jarabe: 1, incluirJarabe: true };
    } else if (categoria.tipo === 'batidora') {
        cartItem.cantidades = { kilos: 1 };
    } else {
        cartItem.cantidades = { recetas: 1 };
    }

    uiState.cart.push(cartItem);
    renderCart();
    showToast(`${receta.nombre} agregado al carrito.`);
}

function removeFromCart(cartId) {
    uiState.cart = uiState.cart.filter(item => item.id !== cartId);
    renderCart();
}

function renderCart() {
    const list = document.getElementById('cart-items-list');
    const emptyMsg = document.getElementById('empty-cart-msg');
    const btnMandar = document.getElementById('btn-mandar-produccion');
    list.innerHTML = '';

    if (uiState.cart.length === 0) {
        emptyMsg.classList.remove('hidden');
        btnMandar.classList.add('hidden');
        return;
    }
    
    emptyMsg.classList.add('hidden');
    btnMandar.classList.remove('hidden');

    uiState.cart.forEach(item => {
        const div = document.createElement('div');
        div.className = 'cart-item';
        
        let inputsHTML = '';
        let extraHTML = '';

        if (item.categoria.nombre === 'Tres Leches') {
            inputsHTML = `
                <div class="input-row"><label>Kilos de Pan:</label>
                <input type="number" step="0.1" class="cart-inp" data-id="${item.id}" data-field="pan" value="${item.cantidades.pan}"></div>
            `;
            extraHTML = `
                <div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px dashed var(--border-color);">
                    <div class="toggle-group" style="padding: 0; background: none; margin-bottom: 0.5rem;">
                        <label class="switch">
                            <input type="checkbox" class="cart-cb-jarabe" data-id="${item.id}" ${item.cantidades.incluirJarabe ? 'checked' : ''}>
                            <span class="slider round"></span>
                        </label>
                        <span>Incluir Jarabe</span>
                    </div>
                    <div class="jarabe-container ${item.cantidades.incluirJarabe ? '' : 'hidden'}">
                        <div class="input-row"><label>Recetas de Jarabe:</label>
                        <input type="number" step="0.1" class="cart-inp" data-id="${item.id}" data-field="jarabe" value="${item.cantidades.jarabe}"></div>
                    </div>
                </div>
            `;
        } else if (item.categoria.nombre === 'Cheesecake') {
            inputsHTML = `
                <div class="input-row"><label>Número de Recetas:</label>
                <input type="number" step="0.1" class="cart-inp" data-id="${item.id}" data-field="recetas" value="${item.cantidades.recetas}"></div>
            `;
            extraHTML = `
                <div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px dashed var(--border-color);">
                    <div class="toggle-group" style="padding: 0; background: none; margin-bottom: 0.5rem;">
                        <label class="switch">
                            <input type="checkbox" class="cart-cb" data-id="${item.id}" ${item.baseGalleta.activa ? 'checked' : ''}>
                            <span class="slider round"></span>
                        </label>
                        <span>Incluir base de galleta</span>
                    </div>
                    <div class="moldes-container ${item.baseGalleta.activa ? '' : 'hidden'}" id="moldes-${item.id}">
                        <!-- Rendered by JS -->
                    </div>
                    <button class="btn btn-outline btn-add-molde ${item.baseGalleta.activa ? '' : 'hidden'}" data-id="${item.id}" style="padding: 0.5rem; font-size: 0.8rem; margin-top:0.5rem;">+ Agregar molde</button>
                </div>
            `;
        } else if (item.categoria.tipo === 'batidora') {
            inputsHTML = `
                <div class="input-row"><label>Kilos Totales:</label>
                <input type="number" step="0.1" class="cart-inp" data-id="${item.id}" data-field="kilos" value="${item.cantidades.kilos}"></div>
            `;
        } else {
            inputsHTML = `
                <div class="input-row"><label>Número de Recetas:</label>
                <input type="number" step="0.1" class="cart-inp" data-id="${item.id}" data-field="recetas" value="${item.cantidades.recetas}"></div>
            `;
        }

        div.innerHTML = `
            <div class="cart-item-header">
                <h3>${item.categoria.nombre} - ${item.receta.nombre}</h3>
                <button class="btn-remove" onclick="removeFromCart('${item.id}')">X</button>
            </div>
            <div class="cart-inputs">${inputsHTML}</div>
            ${extraHTML}
        `;
        
        list.appendChild(div);

        // Bind events for inputs
        div.querySelectorAll('.cart-inp').forEach(inp => {
            inp.addEventListener('change', (e) => {
                const val = parseFloat(e.target.value) || 0;
                const field = e.target.getAttribute('data-field');
                const cartItem = uiState.cart.find(c => c.id === item.id);
                cartItem.cantidades[field] = val;
            });
        });

        if (item.categoria.nombre === 'Tres Leches') {
            const cbJarabe = div.querySelector('.cart-cb-jarabe');
            if(cbJarabe) {
                cbJarabe.addEventListener('change', (e) => {
                    const cartItem = uiState.cart.find(c => c.id === item.id);
                    cartItem.cantidades.incluirJarabe = e.target.checked;
                    renderCart();
                });
            }
        }

        if (item.categoria.nombre === 'Cheesecake') {
            div.querySelector('.cart-cb').addEventListener('change', (e) => {
                const cartItem = uiState.cart.find(c => c.id === item.id);
                cartItem.baseGalleta.activa = e.target.checked;
                if (!cartItem.baseGalleta.activa) cartItem.baseGalleta.moldes = [];
                renderCart();
            });
            div.querySelector('.btn-add-molde').addEventListener('click', () => {
                addMoldeToCartItem(item.id);
            });
            
            // Render existing moldes
            const moldesCont = div.querySelector(`#moldes-${item.id}`);
            item.baseGalleta.moldes.forEach((m, idx) => {
                const row = document.createElement('div');
                row.style.display = 'flex'; row.style.gap = '0.5rem'; row.style.marginBottom = '0.5rem';
                let moldesOptions = appData.moldes.filter(md => md.activo).map(md => `<option value="${md.id}" ${md.id === m.molde_id ? 'selected' : ''}>${md.nombre}</option>`).join('');
                row.innerHTML = `
                    <select class="m-select" data-id="${item.id}" data-idx="${idx}" data-field="molde_id">${moldesOptions}</select>
                    <select class="m-select" data-id="${item.id}" data-idx="${idx}" data-field="tipo_galleta">
                        <option value="maria" ${m.tipo_galleta === 'maria' ? 'selected' : ''}>María</option>
                        <option value="oreo" ${m.tipo_galleta === 'oreo' ? 'selected' : ''}>Oreo</option>
                    </select>
                    <input type="number" class="m-inp" data-id="${item.id}" data-idx="${idx}" min="1" value="${m.cantidad_moldes}" style="width: 70px;">
                    <button class="btn btn-outline m-del" data-id="${item.id}" data-idx="${idx}">x</button>
                `;
                moldesCont.appendChild(row);
            });

            moldesCont.querySelectorAll('.m-select, .m-inp').forEach(inp => {
                inp.addEventListener('change', (e) => {
                    const idx = parseInt(e.target.getAttribute('data-idx'));
                    const cartItem = uiState.cart.find(c => c.id === item.id);
                    if(e.target.classList.contains('m-inp')){
                        cartItem.baseGalleta.moldes[idx].cantidad_moldes = parseInt(e.target.value) || 1;
                    } else {
                        const field = e.target.getAttribute('data-field');
                        cartItem.baseGalleta.moldes[idx][field] = e.target.value;
                    }
                });
            });
            moldesCont.querySelectorAll('.m-del').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const idx = parseInt(e.target.getAttribute('data-idx'));
                    const cartItem = uiState.cart.find(c => c.id === item.id);
                    cartItem.baseGalleta.moldes.splice(idx, 1);
                    renderCart();
                });
            });
        }
    });
}

function addMoldeToCartItem(cartId) {
    const cartItem = uiState.cart.find(c => c.id === cartId);
    const m_def = appData.moldes.find(m => m.activo);
    if(m_def) {
        cartItem.baseGalleta.moldes.push({
            molde_id: m_def.id,
            tipo_galleta: 'maria',
            cantidad_moldes: 1
        });
        renderCart();
    }
}


// ================= RESULTS UI =================

function generarProduccion() {
    if(uiState.cart.length === 0) return;
    
    document.getElementById('resultado-container').classList.remove('hidden');
    const container = document.getElementById('ingredientes-resultado');
    const texto = document.getElementById('resumen-texto');
    container.innerHTML = '';
    
    const modoHuevo = appData.config_app?.huevo_modo || 'junto';
    const ingDB = appData.ingredientes;
    
    let resumenHtml = '<ul>';

    uiState.cart.forEach(item => {
        const cat = item.categoria;
        const rec = item.receta;
        
        const postreDiv = document.createElement('div');
        postreDiv.className = 'postre-result';
        
        let headerTitle = `${cat.nombre} - ${rec.nombre}`;
        
        if (cat.nombre === 'Tres Leches') {
            let descStr = `${item.cantidades.pan}kg Pan`;
            if (item.cantidades.incluirJarabe) {
                descStr += `, ${item.cantidades.jarabe} recetas Jarabe`;
            }
            resumenHtml += `<li>${headerTitle}: ${descStr}</li>`;
            postreDiv.innerHTML = `<h3>${headerTitle}</h3>`;
            
            const recetaJarabe = appData.recetas.find(r => r.receta_padre_id === rec.id && r.subtipo === 'jarabe');
            const ingsPan = ingDB.filter(i => i.receta_id === rec.id);
            const ingsJarabe = recetaJarabe ? ingDB.filter(i => i.receta_id === recetaJarabe.id) : [];

            const batidorasActivas = appData.batidoras.filter(b => b.activo);
            const dist = distribuirBatidoras(item.cantidades.pan, batidorasActivas);
            
            if (dist.sugerencia && dist.sugerencia.length > 1) {
                let parts = dist.sugerencia.map(b => `${b.kilos}kg en ${b.batidora.nombre}`);
                postreDiv.innerHTML += `<div class="sugerencia-card"><h4>Distribución de Batidoras (Pan):</h4><p>${parts.join(' | ')}</p></div>`;
                
                dist.sugerencia.forEach((b, i) => {
                    const calcPan = escalar(ingsPan, b.kilos, modoHuevo);
                    postreDiv.appendChild(createAccordion(`Pan - Batidora ${i+1} (${b.kilos}kg - ${b.batidora.nombre})`, calcPan, true));
                });
            } else {
                const calcPan = escalar(ingsPan, item.cantidades.pan, modoHuevo);
                postreDiv.appendChild(createAccordion(`Pan (Total: ${item.cantidades.pan}kg)`, calcPan, true));
            }

            if (item.cantidades.incluirJarabe) {
                const calcJarabe = escalar(ingsJarabe, item.cantidades.jarabe, modoHuevo);
                postreDiv.appendChild(createAccordion(`Jarabe (${item.cantidades.jarabe} recetas)`, calcJarabe, true));
            }
            
        } else if (cat.nombre === 'Cheesecake') {
            resumenHtml += `<li>${headerTitle}: ${item.cantidades.recetas} recetas</li>`;
            postreDiv.innerHTML = `<h3>${headerTitle}</h3>`;
            
            const ingsMasa = ingDB.filter(i => i.receta_id === rec.id);
            const res = calcularCheesecake(ingsMasa, item.cantidades.recetas, item.baseGalleta.moldes, appData.bases_galleta, modoHuevo);
            
            postreDiv.appendChild(createAccordion(`Masa (${item.cantidades.recetas} recetas)`, res.masa, true));
            res.bases.forEach((b, i) => {
                const moldeNombre = appData.moldes.find(m => m.id === b.molde_id)?.nombre || 'Molde';
                postreDiv.appendChild(createAccordion(`Base: ${moldeNombre} (${b.cantidad_moldes}x)`, b.ingredientes, true));
            });
            
        } else if (cat.nombre === 'Flan Napolitano') {
            resumenHtml += `<li>${headerTitle}: ${item.cantidades.recetas} recetas</li>`;
            postreDiv.innerHTML = `<h3>${headerTitle}</h3>`;
            
            const recetaCaramelo = appData.recetas.find(r => r.receta_padre_id === rec.id && r.subtipo === 'caramelo');
            const ingsFlan = ingDB.filter(i => i.receta_id === rec.id);
            const ingsCaramelo = recetaCaramelo ? ingDB.filter(i => i.receta_id === recetaCaramelo.id) : [];

            const res = calcularFlan(ingsFlan, ingsCaramelo, item.cantidades.recetas, modoHuevo);
            postreDiv.appendChild(createAccordion(`Flan (${item.cantidades.recetas} recetas)`, res.flan, true));
            postreDiv.appendChild(createAccordion(`Caramelo`, res.caramelo, true));
            
        } else if (cat.tipo === 'batidora') {
            resumenHtml += `<li>${headerTitle}: ${item.cantidades.kilos}kg</li>`;
            postreDiv.innerHTML = `<h3>${headerTitle}</h3>`;
            
            const ingsMasa = ingDB.filter(i => i.receta_id === rec.id);
            const batidorasActivas = appData.batidoras.filter(b => b.activo);
            const dist = distribuirBatidoras(item.cantidades.kilos, batidorasActivas);
            
            if (dist.sugerencia && dist.sugerencia.length > 1) {
                let parts = dist.sugerencia.map(b => `${b.kilos}kg en ${b.batidora.nombre}`);
                postreDiv.innerHTML += `<div class="sugerencia-card"><h4>Distribución de Batidoras:</h4><p>${parts.join(' | ')}</p></div>`;
                
                dist.sugerencia.forEach((b, i) => {
                    const calc = escalar(ingsMasa, b.kilos, modoHuevo);
                    postreDiv.appendChild(createAccordion(`Batidora ${i+1} (${b.kilos}kg - ${b.batidora.nombre})`, calc, true));
                });
            } else {
                const calc = escalar(ingsMasa, item.cantidades.kilos, modoHuevo);
                postreDiv.appendChild(createAccordion(`Total (${item.cantidades.kilos}kg)`, calc, true));
            }
        } else {
            // General "receta" fallback
            resumenHtml += `<li>${headerTitle}: ${item.cantidades.recetas} recetas</li>`;
            postreDiv.innerHTML = `<h3>${headerTitle}</h3>`;
            const ings = ingDB.filter(i => i.receta_id === rec.id);
            const calc = escalar(ings, item.cantidades.recetas, modoHuevo);
            postreDiv.appendChild(createAccordion(`Ingredientes (${item.cantidades.recetas} recetas)`, calc, true));
        }
        
        container.appendChild(postreDiv);
    });
    
    resumenHtml += '</ul>';
    texto.innerHTML = resumenHtml;
    
    document.getElementById('resultado-container').scrollIntoView({ behavior: 'smooth' });
}

function createAccordion(title, ingredientes, open = false) {
    const acc = document.createElement('div');
    acc.className = 'accordion';
    const header = document.createElement('div');
    header.className = 'accordion-header';
    header.innerHTML = `<span>${title}</span> <span>${open ? '▲' : '▼'}</span>`;
    const body = document.createElement('div');
    body.className = `accordion-body ${open ? 'open' : ''}`;
    
    if (ingredientes.length === 0) {
        body.innerHTML = '<p class="text-muted">No hay ingredientes registrados.</p>';
    } else {
        ingredientes.forEach(ing => {
            const row = document.createElement('div');
            row.className = 'ingrediente-row';
            let notaHtml = ing.notas ? `<span class="ing-note">${ing.notas}</span>` : '';
            row.innerHTML = `
                <label class="ing-checkbox-label">
                    <input type="checkbox" class="ing-chk">
                    <div class="ing-content">
                        <div>
                            <span class="ing-name">${ing.nombre}</span>
                            ${notaHtml}
                        </div>
                        <span class="ing-qty">${ing.cantidad} ${ing.unidad}</span>
                    </div>
                </label>
            `;
            body.appendChild(row);
        });
    }

    header.addEventListener('click', () => {
        const isOpen = body.classList.contains('open');
        body.classList.toggle('open', !isOpen);
        header.innerHTML = `<span>${title}</span> <span>${!isOpen ? '▲' : '▼'}</span>`;
    });

    acc.appendChild(header);
    acc.appendChild(body);
    return acc;
}

// ==========================================
// ADMIN / AJUSTES LOGIC
// ==========================================
function loginAdmin() {
    const pin = document.getElementById('input-pin').value;
    sha256(pin).then(hash => {
        if (hash === appData.config_app.password_hash) {
            document.getElementById('pin-modal').classList.remove('active');
            document.getElementById('admin-dashboard').classList.remove('hidden');
            
            const cmbHuevo = document.getElementById('select-huevo-modo');
            if (cmbHuevo) cmbHuevo.value = appData.config_app.huevo_modo || 'junto';
        } else {
            document.getElementById('pin-error').classList.remove('hidden');
        }
    });
}

function saveConfig() {
    appData.config_app.huevo_modo = document.getElementById('select-huevo-modo').value;
    saveToLocalStorage();
    showToast("Configuración guardada correctamente");
}

// ================= INIT =================
window.addEventListener('DOMContentLoaded', async () => {
    loadFromLocalStorage();
    initUI();
});
