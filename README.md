# Breiner - Sistema de Gestión de Corte

Este proyecto es una aplicación full-stack construida con React (Vite), Ant Design y Supabase.

## Requisitos Previos
1. **Node.js**: Asegúrate de tener instalado Node.js (v18 o superior).
2. **Supabase**: Necesitas una cuenta y un proyecto en [Supabase](https://supabase.com).

## Configuración Inicial

### 1. Base de Datos
Ejecuta el contenido del archivo `supabase_schema.sql` en el SQL Editor de tu panel de Supabase. Esto creará las tablas y los datos de prueba.

### 2. Variables de Entorno
Crea un archivo `.env` en la raíz del proyecto y añade tus credenciales:
```env
VITE_SUPABASE_URL=tu_url_de_supabase
VITE_SUPABASE_ANON_KEY=tu_anon_key_de_supabase
```

### 3. Instalación de Dependencias
Abre una terminal en la carpeta del proyecto y ejecuta:
```bash
npm install
```

## Ejecución
Para iniciar el servidor de desarrollo:
```bash
npm run dev
```

## Estructura del Proyecto
- `src/App.jsx`: Lógica principal del sistema de corte y asignación.
- `src/lib/supabase.js`: Cliente de conexión a la base de datos.
- `supabase_schema.sql`: Definición de tablas y semillas de datos.
- `index_standalone.html`: Versión de validación rápida (no requiere Node.js).
