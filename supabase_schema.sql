-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ================================================
-- SCHEMA v2.0 — Sistema de Cortes de Tela Breiner
-- ================================================

CREATE TABLE IF NOT EXISTS public.fabrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    yield_m_kg NUMERIC NOT NULL DEFAULT 3.5,
    width NUMERIC,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.colors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    fabric_id UUID NOT NULL REFERENCES public.fabrics(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    hex_code TEXT,
    stock_initial_kg NUMERIC DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS public.models (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    reference_code TEXT,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.sizes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    display_order INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS public.workshops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    is_enabled BOOLEAN DEFAULT TRUE,
    contact_info TEXT,
    phone TEXT,
    address TEXT,
    email TEXT,
    nit TEXT,
    max_capacity_pcs INT
);

CREATE TABLE IF NOT EXISTS public.cutting_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number TEXT NOT NULL UNIQUE,
    date DATE DEFAULT CURRENT_DATE,
    cutting_date DATE,
    fabric_id UUID REFERENCES public.fabrics(id),
    layout_length NUMERIC NOT NULL,
    yield_used NUMERIC NOT NULL,
    status TEXT CHECK (status IN ('DRAFT', 'CONFIRMED', 'CUT')) DEFAULT 'DRAFT',
    notes TEXT,
    total_pieces INT,
    total_kg_consumed NUMERIC,
    confirmed_by TEXT,
    confirmed_at TIMESTAMPTZ,
    cut_by TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.order_config_base (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES public.cutting_orders(id) ON DELETE CASCADE,
    model_id UUID NOT NULL REFERENCES public.models(id),
    size_id UUID NOT NULL REFERENCES public.sizes(id),
    pieces_per_layer INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.order_detalle_piezas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES public.cutting_orders(id) ON DELETE CASCADE,
    color_id UUID NOT NULL REFERENCES public.colors(id) ON DELETE CASCADE,
    model_id UUID NOT NULL REFERENCES public.models(id),
    size_id UUID NOT NULL REFERENCES public.sizes(id),
    pieces_per_layer INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.order_colors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES public.cutting_orders(id) ON DELETE CASCADE,
    color_id UUID NOT NULL REFERENCES public.colors(id),
    layers INT NOT NULL DEFAULT 0,
    initial_stock_kg NUMERIC,
    consumption_kg NUMERIC,
    remaining_stock_kg NUMERIC
);

CREATE TABLE IF NOT EXISTS public.order_taller (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES public.cutting_orders(id) ON DELETE CASCADE,
    workshop_id UUID NOT NULL REFERENCES public.workshops(id),
    status TEXT CHECK (status IN ('PENDING', 'SENT', 'RECEIVED')) DEFAULT 'PENDING',
    sent_date DATE,
    expected_return_date DATE,
    received_date DATE,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.order_taller_detalle (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_taller_id UUID REFERENCES public.order_taller(id) ON DELETE CASCADE,
    model_id UUID NOT NULL REFERENCES public.models(id),
    size_id UUID NOT NULL REFERENCES public.sizes(id),
    quantity_assigned INT NOT NULL DEFAULT 0,
    quantity_received INT DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.inventory_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    color_id UUID NOT NULL REFERENCES public.colors(id) ON DELETE CASCADE,
    quantity NUMERIC NOT NULL,
    type TEXT CHECK (type IN ('INCOME', 'CONSUMPTION', 'ADJUSTMENT')),
    order_id UUID REFERENCES public.cutting_orders(id),
    description TEXT,
    unit TEXT DEFAULT 'kg',
    reference_doc TEXT,
    created_by TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- --- UNIQUE CONSTRAINTS ---
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'colors_fabric_name_unique') THEN
    ALTER TABLE public.colors ADD CONSTRAINT colors_fabric_name_unique UNIQUE (fabric_id, name);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ocb_unique') THEN
    ALTER TABLE public.order_config_base ADD CONSTRAINT ocb_unique UNIQUE (order_id, model_id, size_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'odp_unique') THEN
    ALTER TABLE public.order_detalle_piezas ADD CONSTRAINT odp_unique UNIQUE (order_id, color_id, model_id, size_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'oc_unique') THEN
    ALTER TABLE public.order_colors ADD CONSTRAINT oc_unique UNIQUE (order_id, color_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ot_unique') THEN
    ALTER TABLE public.order_taller ADD CONSTRAINT ot_unique UNIQUE (order_id, workshop_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'otd_unique') THEN
    ALTER TABLE public.order_taller_detalle ADD CONSTRAINT otd_unique UNIQUE (order_taller_id, model_id, size_id);
  END IF;
END $$;

-- --- MIGRATION v2.0 (para bases de datos existentes) ---
ALTER TABLE public.fabrics
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;

ALTER TABLE public.colors
  ADD COLUMN IF NOT EXISTS stock_initial_kg NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;

ALTER TABLE public.models
  ADD COLUMN IF NOT EXISTS reference_code TEXT,
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE public.sizes
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;

ALTER TABLE public.workshops
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS nit TEXT,
  ADD COLUMN IF NOT EXISTS max_capacity_pcs INT;

ALTER TABLE public.cutting_orders
  ADD COLUMN IF NOT EXISTS fabric_id UUID REFERENCES public.fabrics(id),
  ADD COLUMN IF NOT EXISTS cutting_date DATE,
  ADD COLUMN IF NOT EXISTS notes TEXT,
  ADD COLUMN IF NOT EXISTS total_pieces INT,
  ADD COLUMN IF NOT EXISTS total_kg_consumed NUMERIC,
  ADD COLUMN IF NOT EXISTS confirmed_by TEXT,
  ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cut_by TEXT;

ALTER TABLE public.order_colors
  ADD COLUMN IF NOT EXISTS remaining_stock_kg NUMERIC;

ALTER TABLE public.order_taller
  ADD COLUMN IF NOT EXISTS sent_date DATE,
  ADD COLUMN IF NOT EXISTS expected_return_date DATE,
  ADD COLUMN IF NOT EXISTS received_date DATE,
  ADD COLUMN IF NOT EXISTS notes TEXT;

ALTER TABLE public.order_taller_detalle
  ADD COLUMN IF NOT EXISTS quantity_received INT DEFAULT 0;

ALTER TABLE public.inventory_movements
  ADD COLUMN IF NOT EXISTS unit TEXT DEFAULT 'kg',
  ADD COLUMN IF NOT EXISTS reference_doc TEXT,
  ADD COLUMN IF NOT EXISTS created_by TEXT;

-- --- RLS POLICIES ---
DO $$
DECLARE
    tbl TEXT;
    tables TEXT[] := ARRAY[
        'fabrics', 'colors', 'models', 'sizes', 'workshops',
        'cutting_orders', 'order_config_base', 'order_detalle_piezas',
        'order_colors', 'order_taller', 'order_taller_detalle', 'inventory_movements'
    ];
BEGIN
    FOREACH tbl IN ARRAY tables LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
        EXECUTE format('DROP POLICY IF EXISTS "Public Full Access" ON public.%I', tbl);
        EXECUTE format('CREATE POLICY "Public Full Access" ON public.%I FOR ALL USING (true) WITH CHECK (true)', tbl);
    END LOOP;
END $$;

-- --- SEED DATA ---
INSERT INTO public.models (name)
SELECT * FROM (VALUES ('LILI'), ('FRANCIA'), ('MANGO'), ('MANGAS CORTO'), ('CORA')) AS t(name)
WHERE NOT EXISTS (SELECT 1 FROM public.models WHERE name = t.name);

INSERT INTO public.sizes (name, display_order)
SELECT * FROM (VALUES ('SM', 1), ('LXL', 2)) AS t(name, display_order)
WHERE NOT EXISTS (SELECT 1 FROM public.sizes WHERE name = t.name);

INSERT INTO public.workshops (name, is_enabled, contact_info, phone)
SELECT * FROM (VALUES
    ('Confecciones Rápidas', true, 'Juan Pérez', '555-1234'),
    ('Moda al Día', true, 'Ana Gómez', '555-5678'),
    ('Costuras Finas', false, 'Carlos Ruiz', '555-9012')
) AS t(name, is_enabled, contact_info, phone)
WHERE NOT EXISTS (SELECT 1 FROM public.workshops WHERE name = t.name);

DO $$
DECLARE fab_id UUID;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.fabrics WHERE name = 'JABON') THEN
        INSERT INTO public.fabrics (name, yield_m_kg) VALUES ('JABON', 3.5) RETURNING id INTO fab_id;
        INSERT INTO public.colors (fabric_id, name, hex_code, stock_initial_kg) VALUES
        (fab_id, 'NEGRO',        '#000000', 460.1),
        (fab_id, 'CREMA',        '#FFFDD0', 373.6),
        (fab_id, 'BLANCO',       '#FFFFFF', 316.0),
        (fab_id, 'ROJO',         '#FF0000',  93.4),
        (fab_id, 'TERRACOTA',    '#E2725B', 106.7),
        (fab_id, 'VINO',         '#800000', 104.5),
        (fab_id, 'AZUL OSCURO',  '#000080', 178.0),
        (fab_id, 'AZUL BEBE',    '#89CFF0',   0.0),
        (fab_id, 'VERDE MILITAR','#4B5320', 100.2),
        (fab_id, 'VERDE OLIVA',  '#808000', 100.7),
        (fab_id, 'CAFÉ',         '#6F4E37', 142.5),
        (fab_id, 'PIEL / CAMEL', '#C19A6B', 110.5),
        (fab_id, 'AMARILLO',     '#FFFF00',   0.0);
    END IF;
END $$;

-- --- TRIGGERS ---
-- Trigger para descontar inventario cuando una orden pasa a estado 'CUT'
CREATE OR REPLACE FUNCTION process_order_cut_inventory()
RETURNS TRIGGER AS $$
DECLARE
    color_record RECORD;
BEGIN
    -- Verificar si el estado cambió a 'CUT'
    IF NEW.status = 'CUT' AND OLD.status IS DISTINCT FROM 'CUT' THEN
        -- Recorrer todos los colores de la orden
        FOR color_record IN 
            SELECT color_id, consumption_kg 
            FROM public.order_colors 
            WHERE order_id = NEW.id AND consumption_kg > 0
        LOOP
            -- Insertar movimiento de consumo
            INSERT INTO public.inventory_movements (
                color_id, 
                quantity, 
                type, 
                order_id, 
                description, 
                reference_doc,
                created_by
            ) VALUES (
                color_record.color_id,
                color_record.consumption_kg,
                'CONSUMPTION',
                NEW.id,
                'Consumo automático por orden cortada',
                NEW.order_number,
                NEW.cut_by
            );
        END LOOP;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_order_cut_inventory ON public.cutting_orders;
CREATE TRIGGER trigger_order_cut_inventory
AFTER UPDATE ON public.cutting_orders
FOR EACH ROW
EXECUTE FUNCTION process_order_cut_inventory();
