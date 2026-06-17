-- schema.sql
-- Ejecuta este script en el editor SQL de Supabase para crear las tablas y datos semilla.

-- 1. Tablas
CREATE TABLE IF NOT EXISTS categorias (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre text NOT NULL,
    tipo text NOT NULL,
    orden integer,
    activo boolean DEFAULT true
);

CREATE TABLE IF NOT EXISTS recetas (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    categoria_id uuid REFERENCES categorias(id),
    nombre text NOT NULL,
    subtipo text NULL,
    es_principal boolean DEFAULT true,
    receta_padre_id uuid REFERENCES recetas(id),
    unidad_base text NOT NULL,
    descripcion text NULL,
    activo boolean DEFAULT true
);

CREATE TABLE IF NOT EXISTS ingredientes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    receta_id uuid REFERENCES recetas(id),
    nombre text NOT NULL,
    cantidad numeric NOT NULL,
    unidad text NOT NULL,
    es_huevo boolean DEFAULT false,
    orden integer,
    notas text NULL
);

CREATE TABLE IF NOT EXISTS batidoras (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre text NOT NULL,
    cap_nominal numeric NOT NULL,
    cap_max numeric NOT NULL,
    cap_min numeric NOT NULL,
    activo boolean DEFAULT true
);

CREATE TABLE IF NOT EXISTS moldes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre text NOT NULL,
    descripcion text NULL,
    activo boolean DEFAULT true
);

CREATE TABLE IF NOT EXISTS bases_galleta (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    molde_id uuid REFERENCES moldes(id),
    tipo_galleta text NOT NULL,
    gramos_galleta numeric NOT NULL,
    gramos_margarina numeric NOT NULL,
    notas text NULL
);

CREATE TABLE IF NOT EXISTS config_app (
    clave text PRIMARY KEY,
    valor text NOT NULL
);

-- 2. Seed Data

-- Configuración Inicial (PIN por defecto: 1234 -> Hash SHA-256)
INSERT INTO config_app (clave, valor) VALUES
('huevo_modo', '"junto"'),
('password_hash', '"03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4"'), 
('nombre_negocio', '"Arjé Pastelería"'),
('version', '"1.0"');

-- Categorías (UUIDs estáticos para relacionar fácilmente en el seed)
INSERT INTO categorias (id, nombre, tipo, orden) VALUES
('11111111-1111-1111-1111-111111111111', 'Tres Leches', 'batidora', 1),
('22222222-2222-2222-2222-222222222222', 'Pastel Mantequilla', 'batidora', 2),
('33333333-3333-3333-3333-333333333333', 'Cheesecake', 'receta', 3),
('44444444-4444-4444-4444-444444444444', 'Flan Napolitano', 'flan', 4),
('55555555-5555-5555-5555-555555555555', 'Gelatina', 'gelatina', 5);

-- Recetas
INSERT INTO recetas (id, categoria_id, nombre, subtipo, es_principal, receta_padre_id, unidad_base) VALUES
-- Tres Leches
('11111111-1111-1111-1111-000000000001', '11111111-1111-1111-1111-111111111111', 'Vainilla', 'pan', true, NULL, 'kilo'),
('11111111-1111-1111-1111-000000000002', '11111111-1111-1111-1111-111111111111', 'Vainilla', 'jarabe', false, '11111111-1111-1111-1111-000000000001', 'receta'),
('11111111-1111-1111-1111-000000000003', '11111111-1111-1111-1111-111111111111', 'Moka', 'pan', true, NULL, 'kilo'),
('11111111-1111-1111-1111-000000000004', '11111111-1111-1111-1111-111111111111', 'Moka', 'jarabe', false, '11111111-1111-1111-1111-000000000003', 'receta'),
('11111111-1111-1111-1111-000000000005', '11111111-1111-1111-1111-111111111111', 'Chocolate', 'pan', true, NULL, 'kilo'),
('11111111-1111-1111-1111-000000000006', '11111111-1111-1111-1111-111111111111', 'Chocolate', 'jarabe', false, '11111111-1111-1111-1111-000000000005', 'receta'),

-- Pastel Mantequilla
('22222222-2222-2222-2222-000000000001', '22222222-2222-2222-2222-222222222222', 'Vainilla', NULL, true, NULL, 'kilo'),
('22222222-2222-2222-2222-000000000002', '22222222-2222-2222-2222-222222222222', 'Chocolate', NULL, true, NULL, 'kilo'),
('22222222-2222-2222-2222-000000000003', '22222222-2222-2222-2222-222222222222', 'Red Velvet', NULL, true, NULL, 'kilo'),
('22222222-2222-2222-2222-000000000004', '22222222-2222-2222-2222-222222222222', 'Zanahoria', NULL, true, NULL, 'kilo'),

-- Cheesecake
('33333333-3333-3333-3333-000000000001', '33333333-3333-3333-3333-333333333333', 'Horneado', 'masa', true, NULL, 'receta'),
('33333333-3333-3333-3333-000000000002', '33333333-3333-3333-3333-333333333333', 'Frío Oreo Nutella', 'masa', true, NULL, 'receta'),

-- Flan Napolitano
('44444444-4444-4444-4444-000000000001', '44444444-4444-4444-4444-444444444444', 'Flan Napolitano', 'flan', true, NULL, 'receta'),
('44444444-4444-4444-4444-000000000002', '44444444-4444-4444-4444-444444444444', 'Flan Napolitano', 'caramelo', false, '44444444-4444-4444-4444-000000000001', 'receta');

-- Ingredientes (Ejemplo básico para Tres Leches Vainilla Pan y Jarabe)
INSERT INTO ingredientes (receta_id, nombre, cantidad, unidad, es_huevo, orden) VALUES
('11111111-1111-1111-1111-000000000001', 'Harina', 300, 'g', false, 1),
('11111111-1111-1111-1111-000000000001', 'Azúcar', 300, 'g', false, 2),
('11111111-1111-1111-1111-000000000001', 'Huevo', 10, 'pieza', true, 3),
('11111111-1111-1111-1111-000000000001', 'Vainilla', 1, 'cda', false, 4),

('11111111-1111-1111-1111-000000000002', 'Leche Evaporada', 1, 'lata', false, 1),
('11111111-1111-1111-1111-000000000002', 'Leche Condensada', 1, 'lata', false, 2),
('11111111-1111-1111-1111-000000000002', 'Media Crema', 1, 'lata', false, 3),
('11111111-1111-1111-1111-000000000002', 'Vainilla', 1, 'cda', false, 4);

-- Batidoras
INSERT INTO batidoras (nombre, cap_nominal, cap_max, cap_min) VALUES
('Batidora 2kg', 2, 2, 0.5),
('Batidora 3.5kg A', 3.5, 4, 0.5),
('Batidora 3.5kg B', 3.5, 4, 0.5),
('Batidora 5.5kg', 5.5, 6, 0.5);

-- Moldes y Bases
INSERT INTO moldes (id, nombre, descripcion) VALUES
('66666666-6666-6666-6666-666666666661', 'Molde 15cm', 'Para pasteles chicos'),
('66666666-6666-6666-6666-666666666662', 'Molde 20cm', 'Estándar');

INSERT INTO bases_galleta (molde_id, tipo_galleta, gramos_galleta, gramos_margarina) VALUES
('66666666-6666-6666-6666-666666666661', 'maria', 200, 115),
('66666666-6666-6666-6666-666666666661', 'oreo', 200, 85),
('66666666-6666-6666-6666-666666666662', 'maria', 300, 150),
('66666666-6666-6666-6666-666666666662', 'oreo', 300, 120);


-- ==========================================
-- DATOS SEMILLA (Pruebas)
-- ==========================================

INSERT INTO config_app (clave, valor, descripcion) VALUES ('huevo_modo', 'junto', 'huevo_modo') ON CONFLICT (clave) DO NOTHING;
INSERT INTO config_app (clave, valor, descripcion) VALUES ('password_hash', '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4', 'password_hash') ON CONFLICT (clave) DO NOTHING;
INSERT INTO config_app (clave, valor, descripcion) VALUES ('nombre_negocio', 'Arjé Pastelería', 'nombre_negocio') ON CONFLICT (clave) DO NOTHING;
INSERT INTO config_app (clave, valor, descripcion) VALUES ('version', '1.0', 'version') ON CONFLICT (clave) DO NOTHING;

INSERT INTO categorias (id, nombre, tipo, orden, activo) VALUES ('c1', 'Tres Leches', 'batidora', 1, true) ON CONFLICT (id) DO NOTHING;
INSERT INTO categorias (id, nombre, tipo, orden, activo) VALUES ('c2', 'Pastel Mantequilla', 'batidora', 2, true) ON CONFLICT (id) DO NOTHING;
INSERT INTO categorias (id, nombre, tipo, orden, activo) VALUES ('c3', 'Cheesecake', 'receta', 3, true) ON CONFLICT (id) DO NOTHING;
INSERT INTO categorias (id, nombre, tipo, orden, activo) VALUES ('c4', 'Flan Napolitano', 'flan', 4, true) ON CONFLICT (id) DO NOTHING;
INSERT INTO categorias (id, nombre, tipo, orden, activo) VALUES ('c5', 'Gelatina', 'receta', 5, true) ON CONFLICT (id) DO NOTHING;

INSERT INTO recetas (id, categoria_id, nombre, subtipo, es_principal, receta_padre_id, activo, unidad_base) VALUES ('r1_1_p', 'c1', 'Vainilla', 'pan', true, NULL, true, 'kilo') ON CONFLICT (id) DO NOTHING;
INSERT INTO recetas (id, categoria_id, nombre, subtipo, es_principal, receta_padre_id, activo, unidad_base) VALUES ('r1_1_j', 'c1', 'Vainilla', 'jarabe', false, 'r1_1_p', true, 'receta') ON CONFLICT (id) DO NOTHING;
INSERT INTO recetas (id, categoria_id, nombre, subtipo, es_principal, receta_padre_id, activo, unidad_base) VALUES ('r1_2_p', 'c1', 'Moka', 'pan', true, NULL, true, 'kilo') ON CONFLICT (id) DO NOTHING;
INSERT INTO recetas (id, categoria_id, nombre, subtipo, es_principal, receta_padre_id, activo, unidad_base) VALUES ('r1_2_j', 'c1', 'Moka', 'jarabe', false, 'r1_2_p', true, 'receta') ON CONFLICT (id) DO NOTHING;
INSERT INTO recetas (id, categoria_id, nombre, subtipo, es_principal, receta_padre_id, activo, unidad_base) VALUES ('r1_3_p', 'c1', 'Chocolate', 'pan', true, NULL, true, 'kilo') ON CONFLICT (id) DO NOTHING;
INSERT INTO recetas (id, categoria_id, nombre, subtipo, es_principal, receta_padre_id, activo, unidad_base) VALUES ('r1_3_j', 'c1', 'Chocolate', 'jarabe', false, 'r1_3_p', true, 'receta') ON CONFLICT (id) DO NOTHING;
INSERT INTO recetas (id, categoria_id, nombre, subtipo, es_principal, receta_padre_id, activo, unidad_base) VALUES ('r2_1', 'c2', 'Vainilla', 'pan', true, NULL, true, 'kilo') ON CONFLICT (id) DO NOTHING;
INSERT INTO recetas (id, categoria_id, nombre, subtipo, es_principal, receta_padre_id, activo, unidad_base) VALUES ('r2_2', 'c2', 'Chocolate', 'pan', true, NULL, true, 'kilo') ON CONFLICT (id) DO NOTHING;
INSERT INTO recetas (id, categoria_id, nombre, subtipo, es_principal, receta_padre_id, activo, unidad_base) VALUES ('r2_3', 'c2', 'Red Velvet', 'pan', true, NULL, true, 'kilo') ON CONFLICT (id) DO NOTHING;
INSERT INTO recetas (id, categoria_id, nombre, subtipo, es_principal, receta_padre_id, activo, unidad_base) VALUES ('r2_4', 'c2', 'Zanahoria', 'pan', true, NULL, true, 'kilo') ON CONFLICT (id) DO NOTHING;
INSERT INTO recetas (id, categoria_id, nombre, subtipo, es_principal, receta_padre_id, activo, unidad_base) VALUES ('r3_1', 'c3', 'Horneado', 'masa', true, NULL, true, 'receta') ON CONFLICT (id) DO NOTHING;
INSERT INTO recetas (id, categoria_id, nombre, subtipo, es_principal, receta_padre_id, activo, unidad_base) VALUES ('r3_2', 'c3', 'Frío Oreo Nutella', 'masa', true, NULL, true, 'receta') ON CONFLICT (id) DO NOTHING;
INSERT INTO recetas (id, categoria_id, nombre, subtipo, es_principal, receta_padre_id, activo, unidad_base) VALUES ('r4_1_f', 'c4', 'Flan Napolitano', 'flan', true, NULL, true, 'receta') ON CONFLICT (id) DO NOTHING;
INSERT INTO recetas (id, categoria_id, nombre, subtipo, es_principal, receta_padre_id, activo, unidad_base) VALUES ('r4_1_c', 'c4', 'Flan Napolitano', 'caramelo', false, 'r4_1_f', true, 'receta') ON CONFLICT (id) DO NOTHING;
INSERT INTO recetas (id, categoria_id, nombre, subtipo, es_principal, receta_padre_id, activo, unidad_base) VALUES ('r5_1', 'c5', 'Base de color', 'gelatina', true, NULL, true, 'receta') ON CONFLICT (id) DO NOTHING;

INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_0', 'r1_1_p', 'Harina', 900, 'g', false, NULL, 1) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_1', 'r1_1_p', 'Azúcar blanca o refinada', 450, 'g', false, NULL, 2) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_2', 'r1_1_p', 'Royal', 4, 'cdas', false, NULL, 3) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_3', 'r1_1_p', 'Bicarbonato', 0.5, 'cda', false, NULL, 4) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_4', 'r1_1_p', 'Blanquillos', 38, 'pieza', true, NULL, 5) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_5', 'r1_1_p', 'Leche Nutri', 500, 'ml', false, NULL, 6) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_6', 'r1_1_j', 'Leche condensada', 0.666, 'lata', false, NULL, 1) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_7', 'r1_1_j', 'Media crema', 1, 'pieza', false, NULL, 2) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_8', 'r1_1_j', 'Leche clavel Carnation', 1, 'lata', false, NULL, 3) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_9', 'r1_1_j', 'Leche Santa Clara', 1, 'L', false, NULL, 4) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_10', 'r1_1_j', 'Grenetina', 5, 'g', false, NULL, 5) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_11', 'r1_1_j', 'Rompope', 2, 'cdas', false, NULL, 6) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_12', 'r1_1_j', 'Vodka', 2, 'cdas', false, NULL, 7) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_13', 'r1_1_j', 'Vainilla', 1, 'cda', false, NULL, 8) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_14', 'r1_2_p', 'Harina', 900, 'g', false, NULL, 1) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_15', 'r1_2_p', 'Azúcar morena o estándar', 450, 'g', false, NULL, 2) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_16', 'r1_2_p', 'Royal', 4, 'cdas', false, NULL, 3) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_17', 'r1_2_p', 'Bicarbonato', 0.5, 'cda', false, NULL, 4) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_18', 'r1_2_p', 'Blanquillos', 38, 'pieza', true, NULL, 5) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_19', 'r1_2_p', 'Cocoa para red', 64, 'g', false, NULL, 6) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_20', 'r1_2_p', 'Leche Nutri', 500, 'ml', false, NULL, 7) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_21', 'r1_2_j', 'Leche condensada', 0.666, 'lata', false, NULL, 1) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_22', 'r1_2_j', 'Media crema', 1, 'pieza', false, NULL, 2) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_23', 'r1_2_j', 'Leche clavel Carnation', 1, 'lata', false, NULL, 3) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_24', 'r1_2_j', 'Leche Santa Clara', 1, 'L', false, NULL, 4) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_25', 'r1_2_j', 'Café', 20, 'g', false, NULL, 5) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_26', 'r1_2_j', 'Sabor color y aroma chocolate', 3, 'cdas', false, NULL, 6) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_27', 'r1_2_j', 'Grenetina', 5, 'g', false, NULL, 7) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_28', 'r1_2_j', 'Vodka', 2, 'cdas', false, NULL, 8) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_29', 'r1_2_j', 'Vainilla', 1, 'cda', false, NULL, 9) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_30', 'r1_3_p', 'Harina', 900, 'g', false, NULL, 1) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_31', 'r1_3_p', 'Azúcar morena o estándar', 450, 'g', false, NULL, 2) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_32', 'r1_3_p', 'Royal', 4, 'cdas', false, NULL, 3) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_33', 'r1_3_p', 'Bicarbonato', 0.5, 'cda', false, NULL, 4) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_34', 'r1_3_p', 'Blanquillos', 38, 'pieza', true, NULL, 5) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_35', 'r1_3_p', 'Cocoa para red', 64, 'g', false, NULL, 6) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_36', 'r1_3_p', 'Leche Nutri', 500, 'ml', false, NULL, 7) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_37', 'r1_3_j', 'Leche condensada', 0.666, 'lata', false, NULL, 1) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_38', 'r1_3_j', 'Media crema', 1, 'pieza', false, NULL, 2) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_39', 'r1_3_j', 'Leche clavel Carnation', 1, 'lata', false, NULL, 3) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_40', 'r1_3_j', 'Leche Santa Clara', 1, 'L', false, NULL, 4) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_41', 'r1_3_j', 'Sabor color y aroma chocolate', 3, 'cdas', false, NULL, 5) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_42', 'r1_3_j', 'Grenetina', 5, 'g', false, NULL, 6) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_43', 'r1_3_j', 'Vodka', 2, 'cdas', false, NULL, 7) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_44', 'r1_3_j', 'Vainilla', 1, 'cda', false, NULL, 8) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_45', 'r2_1', 'Ralladura de naranja verde', 1, 'pieza', false, NULL, 1) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_46', 'r2_1', 'Azúcar blanca o refinada', 700, 'g', false, NULL, 2) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_47', 'r2_1', 'Margarina San Antonio', 500, 'g', false, NULL, 3) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_48', 'r2_1', 'Mantequilla Gloria', 500, 'g', false, NULL, 4) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_49', 'r2_1', 'Blanquillos', 16, 'pieza', true, NULL, 5) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_50', 'r2_1', 'Harina', 1100, 'g', false, NULL, 6) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_51', 'r2_1', 'Royal', 4.5, 'cdas', false, NULL, 7) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_52', 'r2_1', 'Bicarbonato', 0.5, 'cda', false, NULL, 8) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_53', 'r2_1', 'Sal', 1, 'pizca', false, NULL, 9) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_54', 'r2_1', 'Vodka', 4, 'cdas', false, NULL, 10) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_55', 'r2_1', 'Vainilla blanca', 4, 'cdas', false, NULL, 11) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_56', 'r2_1', 'Leche Nutri', 400, 'ml', false, NULL, 12) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_57', 'r2_2', 'Azúcar morena o estándar', 1000, 'g', false, NULL, 1) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_58', 'r2_2', 'Margarina San Antonio', 500, 'g', false, NULL, 2) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_59', 'r2_2', 'Mantequilla Gloria', 500, 'g', false, NULL, 3) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_60', 'r2_2', 'Blanquillos', 20, 'pieza', true, NULL, 4) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_61', 'r2_2', 'Harina', 1125, 'g', false, NULL, 5) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_62', 'r2_2', 'Royal', 4.5, 'cdas', false, NULL, 6) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_63', 'r2_2', 'Bicarbonato', 0.5, 'cda', false, NULL, 7) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_64', 'r2_2', 'Sal', 1, 'pizca', false, NULL, 8) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_65', 'r2_2', 'Vodka', 5, 'cdas', false, NULL, 9) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_66', 'r2_2', 'Vainilla oscura', 5, 'cdas', false, NULL, 10) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_67', 'r2_2', 'Leche Nutri', 500, 'ml', false, NULL, 11) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_68', 'r2_2', 'Cocoa Alpezzi', 250, 'g', false, NULL, 12) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_69', 'r2_3', 'Azúcar morena o estándar', 800, 'g', false, NULL, 1) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_70', 'r2_3', 'Margarina San Antonio', 500, 'g', false, NULL, 2) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_71', 'r2_3', 'Mantequilla Gloria', 500, 'g', false, NULL, 3) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_72', 'r2_3', 'Blanquillos', 16, 'pieza', true, NULL, 4) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_73', 'r2_3', 'Harina', 1100, 'g', false, NULL, 5) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_74', 'r2_3', 'Cocoa para red velvet', 64, 'g', false, NULL, 6) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_75', 'r2_3', 'Royal', 4.5, 'cdas', false, NULL, 7) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_76', 'r2_3', 'Bicarbonato', 0.5, 'cda', false, NULL, 8) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_77', 'r2_3', 'Sal', 1, 'pizca', false, NULL, 9) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_78', 'r2_3', 'Vainilla oscura', 6, 'cdas', false, NULL, 10) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_79', 'r2_3', 'Sabor color aroma fresa', 4, 'cdas', false, NULL, 11) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_80', 'r2_3', 'Colorante super red', 1.5, 'cdas', false, NULL, 12) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_81', 'r2_3', 'Leche Nutri', 300, 'ml', false, NULL, 13) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_82', 'r2_3', 'Jugo de limón', 100, 'ml', false, NULL, 14) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_83', 'r2_4', 'Azúcar blanca o refinada', 800, 'g', false, NULL, 1) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_84', 'r2_4', 'Margarina San Antonio', 500, 'g', false, NULL, 2) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_85', 'r2_4', 'Mantequilla Gloria', 500, 'g', false, NULL, 3) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_86', 'r2_4', 'Blanquillos', 16, 'pieza', true, NULL, 4) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_87', 'r2_4', 'Harina', 1150, 'g', false, NULL, 5) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_88', 'r2_4', 'Royal', 4.5, 'cdas', false, NULL, 6) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_89', 'r2_4', 'Canela en polvo', 2, 'cdas', false, NULL, 7) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_90', 'r2_4', 'Nuez moscada', 2, 'pizcas', false, NULL, 8) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_91', 'r2_4', 'Bicarbonato', 2, 'cdas', false, NULL, 9) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_92', 'r2_4', 'Sal', 1, 'pizca', false, NULL, 10) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_93', 'r2_4', 'Vainilla oscura', 4, 'cdas', false, NULL, 11) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_94', 'r2_4', 'Jengibre', 4, 'pizcas', false, NULL, 12) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_95', 'r2_4', 'Piña ya colada', 1, 'taza', false, NULL, 13) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_96', 'r2_4', 'Coco rayado', 2, 'tazas', false, NULL, 14) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_97', 'r2_4', 'Zanahoria rallada', 1000, 'g', false, NULL, 15) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_98', 'r2_4', 'Pasitas', 1, 'taza', false, NULL, 16) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_99', 'r2_4', 'Vodka', 0.5, 'caballito', false, NULL, 17) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_100', 'r3_1', 'Queso', 500, 'g', false, NULL, 1) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_101', 'r3_1', 'Azúcar blanca o refinada', 120, 'g', false, NULL, 2) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_102', 'r3_1', 'Blanquillos', 6, 'pieza', true, NULL, 3) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_103', 'r3_1', 'Vainilla blanca', 1, 'cda', false, NULL, 4) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_104', 'r3_1', 'Ralladura de limón', 1, 'pieza', false, 'Limón grande o 2 chicos', 5) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_105', 'r3_1', 'Jugo de limón', 1, 'pieza', false, 'Limón grande o 2 chicos', 6) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_106', 'r3_1', 'Maizena', 6, 'cdas', false, NULL, 7) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_107', 'r3_1', 'Chantilly', 350, 'ml', false, NULL, 8) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_108', 'r3_2', 'Queso', 450, 'g', false, NULL, 1) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_109', 'r3_2', 'Leche condensada', 1, 'lata', false, NULL, 2) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_110', 'r3_2', 'Media crema', 1, 'pieza', false, NULL, 3) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_111', 'r3_2', 'Chantilly', 300, 'ml', false, NULL, 4) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_112', 'r3_2', 'Agua', 1.25, 'tazas', false, NULL, 5) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_113', 'r3_2', 'Grenetina', 30, 'g', false, NULL, 6) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_114', 'r3_2', 'Vainilla oscura', 1, 'cda', false, NULL, 7) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_115', 'r4_1_c', 'Azúcar morena', 48, 'cdas', false, NULL, 1) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_116', 'r4_1_c', 'Vainilla oscura', 8, 'cdas', false, NULL, 2) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_117', 'r4_1_f', 'Queso', 120, 'g', false, NULL, 1) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_118', 'r4_1_f', 'Blanquillos', 6, 'pieza', true, NULL, 2) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_119', 'r4_1_f', 'Maizena', 1, 'cda', false, NULL, 3) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_120', 'r4_1_f', 'Leche condensada', 0.5, 'lata', false, '+ 2 cdas adicionales', 4) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_121', 'r4_1_f', 'Leche clavel Carnation', 0.666, 'taza', false, NULL, 5) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_122', 'r4_1_f', 'Leche Nutri', 0.666, 'taza', false, NULL, 6) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_123', 'r4_1_f', 'Vainilla oscura', 2, 'cdas', false, NULL, 7) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_124', 'r5_1', 'Gelatina de sabor', 1, 'sobre', false, NULL, 1) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_125', 'r5_1', 'Agua caliente', 450, 'ml', false, NULL, 2) ON CONFLICT (id) DO NOTHING;
INSERT INTO ingredientes (id, receta_id, nombre, cantidad, unidad, es_huevo, notas, orden) VALUES ('ing_126', 'r5_1', 'Agua templada', 450, 'ml', false, NULL, 3) ON CONFLICT (id) DO NOTHING;

INSERT INTO batidoras (id, nombre, cap_nominal, cap_max, cap_min, activo) VALUES ('b1', 'Batidora 2kg', 2, 2, 0.5, true) ON CONFLICT (id) DO NOTHING;
INSERT INTO batidoras (id, nombre, cap_nominal, cap_max, cap_min, activo) VALUES ('b2', 'Batidora 3.5kg', 3.5, 4, 0.5, true) ON CONFLICT (id) DO NOTHING;
INSERT INTO batidoras (id, nombre, cap_nominal, cap_max, cap_min, activo) VALUES ('b3', 'Batidora 5.5kg', 5.5, 6, 0.5, true) ON CONFLICT (id) DO NOTHING;

INSERT INTO moldes (id, nombre, activo) VALUES ('m1', 'Molde 15cm', true) ON CONFLICT (id) DO NOTHING;
INSERT INTO moldes (id, nombre, activo) VALUES ('m2', 'Molde 20cm', true) ON CONFLICT (id) DO NOTHING;

INSERT INTO bases_galleta (id, molde_id, tipo_galleta, gramos_galleta, gramos_margarina) VALUES ('bg_0', 'm1', 'maria', 200, 115) ON CONFLICT (id) DO NOTHING;
INSERT INTO bases_galleta (id, molde_id, tipo_galleta, gramos_galleta, gramos_margarina) VALUES ('bg_1', 'm1', 'oreo', 200, 85) ON CONFLICT (id) DO NOTHING;
INSERT INTO bases_galleta (id, molde_id, tipo_galleta, gramos_galleta, gramos_margarina) VALUES ('bg_2', 'm2', 'maria', 300, 150) ON CONFLICT (id) DO NOTHING;
INSERT INTO bases_galleta (id, molde_id, tipo_galleta, gramos_galleta, gramos_margarina) VALUES ('bg_3', 'm2', 'oreo', 300, 120) ON CONFLICT (id) DO NOTHING;

