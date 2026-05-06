import React, { useState, useEffect } from 'react';
import { Row, Col, Card, Typography, Table, Tag, Space, Statistic, Spin } from 'antd';
import { ScissorOutlined, CheckCircleOutlined, ClockCircleOutlined, DatabaseOutlined } from '@ant-design/icons';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid } from 'recharts';
import { supabase } from '../lib/supabase';

const { Title, Text } = Typography;

export default function Dashboard() {
  const [loading, setLoading]     = useState(true);
  const [orders, setOrders]       = useState([]);
  const [movements, setMovements] = useState([]);
  const [stock, setStock]         = useState([]);

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      const [{ data: ords }, { data: movs }, { data: cols }] = await Promise.all([
        supabase.from('cutting_orders').select('*, fabrics(name)').order('created_at', { ascending: false }),
        supabase.from('inventory_movements').select('*, colors(name)').order('created_at', { ascending: false }).limit(50),
        supabase.from('colors').select('*, fabrics(name)'),
      ]);
      setOrders(ords || []);
      setMovements(movs || []);

      // Build stock
      const map = {};
      (cols || []).forEach(c => { map[c.id] = { name: c.name, balance: c.stock_initial_kg || 0 }; });
      (movs || []).forEach(m => {
        if (!map[m.color_id]) return;
        map[m.color_id].balance += m.type === 'CONSUMPTION' ? -m.quantity : m.quantity;
      });
      setStock(Object.values(map).sort((a, b) => a.balance - b.balance).slice(0, 6));
      setLoading(false);
    };
    fetchAll();
  }, []);

  if (loading) return <div style={{ textAlign: 'center', padding: 80 }}><Spin size="large" /></div>;

  const totalOrders    = orders.length;
  const draftOrders    = orders.filter(o => o.status === 'DRAFT').length;
  const confirmedOrders = orders.filter(o => o.status === 'CONFIRMED').length;
  const cutOrders      = orders.filter(o => o.status === 'CUT').length;

  // Monthly chart data from orders
  const monthlyMap = {};
  orders.forEach(o => {
    const month = (o.date || o.created_at || '').slice(0, 7);
    if (!month) return;
    if (!monthlyMap[month]) monthlyMap[month] = { month, ordenes: 0 };
    monthlyMap[month].ordenes += 1;
  });
  const chartData = Object.values(monthlyMap).sort((a, b) => a.month.localeCompare(b.month)).slice(-6);

  // Income vs consumption for bar chart
  const incomeTotal     = movements.filter(m => m.type === 'INCOME').reduce((s, m) => s + m.quantity, 0);
  const consumptionTotal = movements.filter(m => m.type === 'CONSUMPTION').reduce((s, m) => s + m.quantity, 0);

  const STATUS_COLOR = { DRAFT: 'blue', CONFIRMED: 'orange', CUT: 'green' };
  const STATUS_LABEL = { DRAFT: 'Borrador', CONFIRMED: 'Confirmada', CUT: 'Cortada' };

  return (
    <div style={{ background: '#f8fafc', borderRadius: 16 }}>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ margin: 0 }}>Dashboard de Producción</Title>
        <Text type="secondary">Resumen en tiempo real del sistema</Text>
      </div>

      {/* KPI Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {[
          { title: 'Total Órdenes',  value: totalOrders,     icon: <DatabaseOutlined />,     color: '#1e293b' },
          { title: 'Borradores',     value: draftOrders,     icon: <ClockCircleOutlined />,   color: '#1890ff' },
          { title: 'Confirmadas',    value: confirmedOrders, icon: <CheckCircleOutlined />,   color: '#fa8c16' },
          { title: 'Cortadas',       value: cutOrders,       icon: <ScissorOutlined />,       color: '#00b96b' },
        ].map(k => (
          <Col span={6} key={k.title}>
            <Card style={{ borderRadius: 16, borderTop: `4px solid ${k.color}` }}>
              <Space>
                <div style={{ fontSize: 28, color: k.color }}>{k.icon}</div>
                <Statistic title={k.title} value={k.value} valueStyle={{ color: k.color, fontWeight: 700 }} />
              </Space>
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {/* Orders over time */}
        <Col span={14}>
          <Card title="Órdenes por Mes" style={{ borderRadius: 16 }}>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="cOrd" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00b96b" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#00b96b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} />
                <YAxis hide />
                <Tooltip />
                <Area type="monotone" dataKey="ordenes" stroke="#00b96b" fill="url(#cOrd)" strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </Card>
        </Col>

        {/* Stock kg balance */}
        <Col span={10}>
          <Card title="Stock por Color (kg)" style={{ borderRadius: 16 }}>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={stock} layout="vertical">
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" width={90} axisLine={false} tickLine={false} style={{ fontSize: 11 }} />
                <Tooltip formatter={v => [`${parseFloat(v).toFixed(1)} kg`]} />
                <Bar dataKey="balance" fill="#00b96b" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>

      {/* Recent orders table */}
      <Card title="Órdenes Recientes" style={{ borderRadius: 16 }}>
        <Table
          dataSource={orders.slice(0, 8)}
          rowKey="id"
          pagination={false}
          size="small"
          columns={[
            { title: 'Orden #', dataIndex: 'order_number', render: v => <Text strong code>{v}</Text> },
            { title: 'Fecha', dataIndex: 'date' },
            { title: 'Tela', render: (_, r) => r.fabrics?.name || '-' },
            { title: 'Largo', dataIndex: 'layout_length', render: v => `${v} m` },
            { title: 'Cortador', dataIndex: 'cut_by', render: v => v || '-' },
            { title: 'Estado', dataIndex: 'status', render: v => <Tag color={STATUS_COLOR[v]}>{STATUS_LABEL[v]}</Tag> },
          ]}
        />
      </Card>
    </div>
  );
}
