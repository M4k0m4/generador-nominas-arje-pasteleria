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