-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- --- TABLES ---

CREATE TABLE IF NOT EXISTS public.fabrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    yield_m_kg NUMERIC NOT NULL DEFAULT 3.5,
    width NUMERIC,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.colors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    fabric_id UUID REFERENCES public.fabrics(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    hex_code TEXT
);

CREATE TABLE IF NOT EXISTS public.models (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.sizes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    display_order INT DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.workshops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    is_enabled BOOLEAN DEFAULT TRUE,
    contact_info TEXT,
    phone TEXT,
    address TEXT
);

CREATE TABLE IF NOT EXISTS public.cutting_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number TEXT NOT NULL UNIQUE,
    date DATE DEFAULT CURRENT_DATE,
    layout_length NUMERIC NOT NULL,
    yield_used NUMERIC NOT NULL,
    status TEXT CHECK (status IN ('DRAFT', 'CONFIRMED', 'CUT')) DEFAULT 'DRAFT',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.order_config_base (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES public.cutting_orders(id) ON DELETE CASCADE,
    model_id UUID REFERENCES public.models(id),
    size_id UUID REFERENCES public.sizes(id),
    pieces_per_layer INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.order_detalle_piezas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES public.cutting_orders(id) ON DELETE CASCADE,
    color_id UUID REFERENCES public.colors(id) ON DELETE CASCADE,
    model_id UUID REFERENCES public.models(id),
    size_id UUID REFERENCES public.sizes(id),
    pieces_per_layer INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.order_colors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES public.cutting_orders(id) ON DELETE CASCADE,
    color_id UUID REFERENCES public.colors(id),
    layers INT NOT NULL DEFAULT 0,
    initial_stock_kg NUMERIC,
    consumption_kg NUMERIC
);

CREATE TABLE IF NOT EXISTS public.order_taller (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES public.cutting_orders(id) ON DELETE CASCADE,
    workshop_id UUID REFERENCES public.workshops(id),
    status TEXT CHECK (status IN ('PENDING', 'SENT', 'RECEIVED')) DEFAULT 'PENDING',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.order_taller_detalle (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_taller_id UUID REFERENCES public.order_taller(id) ON DELETE CASCADE,
    model_id UUID REFERENCES public.models(id),
    size_id UUID REFERENCES public.sizes(id),
    quantity_assigned INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.inventory_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    color_id UUID REFERENCES public.colors(id) ON DELETE CASCADE,
    quantity NUMERIC NOT NULL,
    type TEXT CHECK (type IN ('INCOME', 'CONSUMPTION', 'ADJUSTMENT')),
    order_id UUID REFERENCES public.cutting_orders(id),
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- --- RLS POLICIES (FULL CRUD FOR PUBLIC/ANON) ---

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
        -- Enable RLS
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
        
        -- Drop existing to avoid conflicts
        EXECUTE format('DROP POLICY IF EXISTS "Public Full Access" ON public.%I', tbl);
        EXECUTE format('DROP POLICY IF EXISTS "Allow public select" ON public.%I', tbl);
        
        -- Create Full Access Policy (SELECT, INSERT, UPDATE, DELETE)
        EXECUTE format('CREATE POLICY "Public Full Access" ON public.%I FOR ALL USING (true) WITH CHECK (true)', tbl);
    END LOOP;
END $$;

-- --- SEED DATA ---
-- (Keeping previous seeds for consistency)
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
DECLARE
    fab_id UUID;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.fabrics WHERE name = 'JABON') THEN
        INSERT INTO public.fabrics (name, yield_m_kg) VALUES ('JABON', 3.5) RETURNING id INTO fab_id;

        INSERT INTO public.colors (fabric_id, name, hex_code) VALUES 
        (fab_id, 'NEGRO', '#000000'), (fab_id, 'CREMA', '#FFFDD0'), (fab_id, 'BLANCO', '#FFFFFF'),
        (fab_id, 'ROJO', '#FF0000'), (fab_id, 'TERRACOTA', '#E2725B'), (fab_id, 'VINO', '#800000'),
        (fab_id, 'AZUL OSCURO', '#000080'), (fab_id, 'AZUL BEBE', '#89CFF0'), (fab_id, 'VERDE MILITAR', '#4B5320'),
        (fab_id, 'VERDE OLIVA', '#808000'), (fab_id, 'CAFÉ', '#6F4E37'), (fab_id, 'PIEL / CAMEL', '#C19A6B'),
        (fab_id, 'AMARILLO', '#FFFF00');
    END IF;
END $$;
