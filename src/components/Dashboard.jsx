import React from 'react';
import { 
  Row, 
  Col, 
  Card, 
  Typography, 
  Table, 
  Tag, 
  Avatar, 
  Progress, 
  Space, 
  Badge,
  Button
} from 'antd';
import { 
  ArrowUpOutlined, 
  CalendarOutlined, 
  BellOutlined, 
  MoreOutlined,
  PlayCircleOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined
} from '@ant-design/icons';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

const { Title, Text } = Typography;

// --- Mock Data for Charts ---
const lineData = [
  { name: 'Ene', income: 4000, expenses: 2400 },
  { name: 'Feb', income: 3000, expenses: 1398 },
  { name: 'Mar', income: 2000, expenses: 9800 },
  { name: 'Abr', income: 2780, expenses: 3908 },
  { name: 'May', income: 1890, expenses: 4800 },
  { name: 'Jun', income: 6620, expenses: 4458 },
  { name: 'Jul', income: 3490, expenses: 4300 },
];

const pieData = [
  { name: 'Completado', value: 32012 },
  { name: 'Pendiente', value: 16800 },
];
const COLORS = ['#00b96b', '#f5f5f5'];

export default function Dashboard() {
  return (
    <div style={{ background: '#f8fafc', padding: '24px', borderRadius: '16px' }}>
      {/* Header Section */}
      <Row gutter={[24, 24]} align="middle" style={{ marginBottom: 32 }}>
        <Col span={12}>
          <Title level={2} style={{ margin: 0, fontSize: '2.5rem', fontWeight: 800 }}>Gestión de Producción</Title>
          <Text type="secondary">Resumen estratégico de corte y confección</Text>
        </Col>
        <Col span={12} style={{ textAlign: 'right' }}>
          <Space size="large">
            <Badge count={5}><Button shape="circle" icon={<BellOutlined />} /></Badge>
            <Avatar size="large" src="https://api.dicebear.com/7.x/avataaars/svg?seed=Anthony" />
            <div style={{ textAlign: 'left' }}>
              <Text strong block>Admin Breiner</Text>
              <Text type="secondary" size="small">Jefe de Producción</Text>
            </div>
          </Space>
        </Col>
      </Row>

      {/* Top Stats */}
      <Row gutter={[24, 24]}>
        <Col span={16}>
          <Card 
            title={<Space><Text strong>Análisis de Producción</Text><Tag color="blue">Mes Actual</Tag></Space>}
            extra={<Button type="text" icon={<MoreOutlined />} />}
            className="premium-card"
          >
            <div style={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={lineData}>
                  <defs>
                    <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00b96b" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#00b96b" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" axisLine={false} tickLine={false} />
                  <YAxis hide />
                  <Tooltip />
                  <Area type="monotone" dataKey="income" stroke="#00b96b" fillOpacity={1} fill="url(#colorIncome)" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>
        <Col span={8}>
          <Row gutter={[0, 24]}>
            <Col span={24}>
              <Card className="premium-card highlight-green">
                <Space direction="vertical">
                  <Text style={{ color: 'white' }}>Órdenes Activas</Text>
                  <Title level={2} style={{ color: 'white', margin: 0 }}>140 <ArrowUpOutlined style={{ fontSize: '1rem' }} /> <Text style={{ fontSize: '0.8rem', color: '#ccf0e1' }}>+12%</Text></Title>
                </Space>
              </Card>
            </Col>
            <Col span={24}>
              <Card className="premium-card">
                <Space direction="vertical">
                  <Text type="secondary">Total Cortado (kg)</Text>
                  <Title level={2} style={{ margin: 0 }}>52 <ArrowUpOutlined style={{ fontSize: '1rem', color: '#00b96b' }} /> <Text style={{ fontSize: '0.8rem', color: '#00b96b' }}>+12%</Text></Title>
                </Space>
              </Card>
            </Col>
          </Row>
        </Col>
      </Row>

      {/* Middle Section */}
      <Row gutter={[24, 24]} style={{ marginTop: 24 }}>
        <Col span={6}>
          <Card title="Metas" className="premium-card" style={{ height: '100%' }}>
            <div style={{ height: 200, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div style={{ position: 'absolute', textAlign: 'center' }}>
                <Title level={4} style={{ margin: 0 }}>32,012</Title>
                <Text type="secondary">Piezas</Text>
              </div>
            </div>
          </Card>
        </Col>
        <Col span={6}>
          <Card title="Recordatorios" className="premium-card" style={{ height: '100%' }}>
            <Space direction="vertical" style={{ width: '100%' }}>
              <div className="reminder-item">
                <Avatar icon={<ClockCircleOutlined />} style={{ backgroundColor: '#e6f7ff', color: '#1890ff' }} />
                <div style={{ flex: 1 }}>
                  <Text strong block>Seguimiento Taller</Text>
                  <Text type="secondary" size="small">15 órdenes necesitan revisión</Text>
                </div>
              </div>
              <div className="reminder-item">
                <Avatar icon={<CalendarOutlined />} style={{ backgroundColor: '#f6ffed', color: '#52c41a' }} />
                <div style={{ flex: 1 }}>
                  <Text strong block>Próxima Entrega</Text>
                  <Text type="secondary" size="small">Taller Moda al Día - Mañana</Text>
                </div>
              </div>
            </Space>
          </Card>
        </Col>
        <Col span={12}>
          <Card 
            title="Orden Destacada" 
            className="premium-card featured-order"
            bodyStyle={{ padding: 0 }}
          >
            <div style={{ display: 'flex' }}>
              <div style={{ flex: 1, padding: 24 }}>
                <Title level={4}>LILI - Referencia #29389</Title>
                <Text type="secondary">Estado: En Confección</Text>
                <div style={{ marginTop: 24 }}>
                  <Row gutter={16}>
                    <Col span={8}><Text strong block>185</Text><Text type="secondary" size="small">Cortadas</Text></Col>
                    <Col span={8}><Text strong block>178</Text><Text type="secondary" size="small">Enviadas</Text></Col>
                    <Col span={8}><Text strong block>4k+</Text><Text type="secondary" size="small">Vistas</Text></Col>
                  </Row>
                </div>
                <div style={{ marginTop: 24 }}>
                  <Progress percent={75} strokeColor="#00b96b" />
                  <Text size="small" type="secondary">75% de la producción total asignada</Text>
                </div>
              </div>
              <div style={{ width: 200, background: 'url(https://images.unsplash.com/photo-1524290266577-994f82236560?auto=format&fit=crop&q=80&w=400) center/cover' }}>
              </div>
            </div>
          </Card>
        </Col>
      </Row>

      {/* Active Listings / Recent Orders */}
      <Row gutter={[24, 24]} style={{ marginTop: 24 }}>
        <Col span={24}>
          <Card title="Estado de Órdenes Recientes" className="premium-card">
            <Table 
              pagination={false}
              dataSource={[
                { key: '1', order: 'ORD-001', model: 'LILI', color: 'Negro', qty: 1500, status: 'CORTADA', workshop: 'Confecciones Rápidas' },
                { key: '2', order: 'ORD-002', model: 'FRANCIA', color: 'Crema', qty: 1200, status: 'CONFIRMADA', workshop: 'Moda al Día' },
                { key: '3', order: 'ORD-003', model: 'MANGO', color: 'Blanco', qty: 800, status: 'DRAFT', workshop: 'Pendiente' },
              ]}
              columns={[
                { title: 'Orden', dataIndex: 'order', key: 'order', render: (text) => <Text strong>{text}</Text> },
                { title: 'Modelo', dataIndex: 'model' },
                { title: 'Color', dataIndex: 'color' },
                { title: 'Cantidad', dataIndex: 'qty', render: (val) => val.toLocaleString() },
                { title: 'Taller', dataIndex: 'workshop' },
                { 
                  title: 'Estado', 
                  dataIndex: 'status', 
                  render: (status) => {
                    let color = 'blue';
                    if (status === 'CORTADA') color = 'green';
                    if (status === 'DRAFT') color = 'gray';
                    return <Tag color={color}>{status}</Tag>
                  }
                },
                { title: '', render: () => <Button icon={<MoreOutlined />} type="text" /> }
              ]}
            />
          </Card>
        </Col>
      </Row>

      <style dangerouslySetInnerHTML={{ __html: `
        .premium-card {
          border-radius: 20px;
          border: none;
          box-shadow: 0 4px 20px rgba(0,0,0,0.05);
          overflow: hidden;
        }
        .highlight-green {
          background: linear-gradient(135deg, #00b96b 0%, #008f52 100%);
        }
        .reminder-item {
          display: flex;
          gap: 12px;
          padding: 12px;
          border-radius: 12px;
          background: #fff;
          border: 1px solid #f0f0f0;
          transition: all 0.3s;
        }
        .reminder-item:hover {
          background: #fafafa;
          transform: translateX(5px);
        }
        .featured-order {
          background: #fff;
        }
        .ant-table-thead > tr > th {
          background: #f8fafc !important;
          font-weight: 600 !important;
        }
      `}} />
    </div>
  );
}
