import os
import re

components_dir = "src/components"
app_file = "src/App.jsx"
supabase_file = "src/lib/supabase.js"
output_file = "index.html"

# HTML Template
html_template = """<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Breiner - Gestión Textil Pro</title>
    <!-- React & ReactDOM -->
    <script crossorigin src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
    <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
    <!-- Babel -->
    <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
    <!-- Ant Design -->
    <script src="https://cdnjs.cloudflare.com/ajax/libs/dayjs/1.11.10/dayjs.min.js"></script>
    <script src="https://unpkg.com/antd@5.11.1/dist/antd.min.js"></script>
    <!-- Recharts -->
    <script src="https://unpkg.com/recharts/umd/Recharts.js"></script>
    <!-- Antd Icons -->
    <script src="https://unpkg.com/@ant-design/icons@5.2.6/dist/index.umd.js"></script>
    <!-- Supabase JS -->
    <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
    
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&family=Inter:wght@400;500;600&display=swap');
        :root {
            --primary-green: #00b96b;
            --light-green: #e6f7eb;
            --bg-color: #f8fafc;
            --card-bg: #ffffff;
            --text-main: #1e293b;
            --text-muted: #64748b;
            --border-radius-lg: 20px;
            --border-radius-md: 12px;
        }
        body { margin: 0; padding: 0; background-color: var(--bg-color); font-family: 'Inter', sans-serif; color: var(--text-main); }
        .text-title { font-family: 'Outfit', sans-serif; font-weight: 600; color: var(--text-main); margin-bottom: 4px; }
        .text-subtitle { color: var(--text-muted); font-size: 0.9rem; margin-top: 0; }
        .d-card { border-radius: var(--border-radius-lg) !important; box-shadow: 0 4px 20px rgba(0,0,0,0.03) !important; border: 1px solid rgba(0,0,0,0.02) !important; }
        .ant-layout-sider-children { background: var(--card-bg) !important; }
        .ant-menu-item-selected { background-color: var(--light-green) !important; color: var(--primary-green) !important; font-weight: 600; }
        .ant-menu-item-selected .anticon { color: var(--primary-green) !important; }
        .ant-btn-primary { background-color: var(--primary-green) !important; box-shadow: 0 4px 12px rgba(0, 185, 107, 0.2) !important; }
        .logo { padding: 24px 20px; display: flex; alignItems: center; gap: 12px; font-family: 'Outfit', sans-serif; font-size: 1.5rem; font-weight: 700; color: var(--text-main); letter-spacing: -0.5px; }
    </style>
</head>
<body>
    <div id="root"></div>

    <script type="text/babel">
        const { Layout, Menu, Breadcrumb, theme, Card, Col, Row, Statistic, Table, Button, Tabs, Form, Input, InputNumber, Select, Badge, Tag, Space, Modal, message, Progress, Typography, ConfigProvider, Spin } = antd;
        const { Header, Content, Sider } = Layout;
        const { useState, useEffect, useMemo } = React;
        const { Title, Text } = Typography;
        
        // Recharts
        const { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid } = window.Recharts;
        
        // Antd Icons
        const { DashboardOutlined, ScissorOutlined, TruckOutlined, DatabaseOutlined, PrinterOutlined, BarChartOutlined, ArrowLeftOutlined, CheckCircleOutlined, ClockCircleOutlined, PlusOutlined, EditOutlined, DeleteOutlined, BgColorsOutlined, SkinOutlined, FontSizeOutlined, ShopOutlined, ExperimentOutlined, FireOutlined, ReloadOutlined, EyeOutlined, ArrowUpOutlined, ArrowDownOutlined, SwapOutlined } = icons;

        // Supabase Init
        const SUPABASE_URL = 'https://veucaiwmgtvigeyehutm.supabase.co';
        const SUPABASE_ANON_KEY = 'sb_publishable_rVvGePyy6si9vx_Kdm6ixg_gRQDBJDk';
        const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

        // --- COMPONENTS ---
        __COMPONENTS__

        // --- MAIN APP ---
        __APP__

        const root = ReactDOM.createRoot(document.getElementById('root'));
        root.render(<App />);
    </script>
</body>
</html>
"""

def clean_file(path):
    with open(path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Remove all import statements (including multiline)
    content = re.sub(r'import\s+.*?from\s+[\'\"].*?[\'\"];?\s*', '', content, flags=re.DOTALL)
    content = re.sub(r'import\s+React.*?;\s*', '', content, flags=re.DOTALL)
    
    # Remove export default
    content = re.sub(r'export\s+default\s+', '', content)
    
    # Remove extra const destructuring already handled globally
    content = re.sub(r'const\s*{\s*Title,\s*Text\s*}\s*=\s*Typography;', '', content)
    content = re.sub(r'const\s*{\s*Header,\s*Content,\s*Sider\s*}\s*=\s*Layout;', '', content)
    
    # Remove local supabase imports
    content = content.replace("import { supabase } from '../lib/supabase';", "")
    content = content.replace("import { supabase } from './lib/supabase';", "")
    
    # Dashboard uses window.Recharts now, but we destructured it globally, so it works.
    return content.strip()

components_content = ""
for file in ["Dashboard.jsx", "InventoryManager.jsx", "MastersManager.jsx", "OrdersList.jsx"]:
    components_content += f"// --- {file} ---\n"
    components_content += clean_file(os.path.join(components_dir, file))
    components_content += "\n\n"

app_content = clean_file(app_file)
# Also need to remove the local imports of components in App.jsx
app_content = re.sub(r'^import\s+[A-Za-z0-9_]+\s+from\s+\'.*?\';?\s*$', '', app_content, flags=re.MULTILINE)

final_html = html_template.replace("__COMPONENTS__", components_content).replace("__APP__", app_content)

with open(output_file, 'w', encoding='utf-8') as f:
    f.write(final_html)

print("Consolidación exitosa: index.html generado.")
