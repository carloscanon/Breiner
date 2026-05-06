import React, { useState, useEffect, useMemo } from 'react';
import { 
  Layout, 
  Menu, 
  Breadcrumb, 
  Card, 
  Col, 
  Row, 
  Table, 
  Button, 
  Tabs, 
  Form, 
  Input, 
  InputNumber, 
  Select, 
  Badge, 
  Tag, 
  Space, 
  Progress,
  message,
  Typography,
  ConfigProvider
} from 'antd';
import { 
  DashboardOutlined, 
  ScissorOutlined, 
  TruckOutlined, 
  DatabaseOutlined, 
  PrinterOutlined
} from '@ant-design/icons';
import { supabase } from './lib/supabase';
import MastersManager from './components/MastersManager';
import Dashboard from './components/Dashboard';

const { Header, Content, Sider } = Layout;
const { Title, Text } = Typography;

export default function App() {
  const [mainNav, setMainNav] = useState('orders');
  const [orderTab, setOrderTab] = useState('1');
  const [orderStatus, setOrderStatus] = useState('DRAFT');
  const [orderInfo, setOrderInfo] = useState({ number: '293891989', yield: 3.5, length: 8.31 });
  const [baseConfig, setBaseConfig] = useState([]);
  const [orderColors, setOrderColors] = useState([]);
  const [assignments, setAssignments] = useState([]);

  // Master Data State
  const [allModels, setAllModels] = useState([]);
  const [allSizes, setAllSizes] = useState([]);
  const [allColors, setAllColors] = useState([]);
  const [allWorkshops, setAllWorkshops] = useState([]);
  const [selectedModels, setSelectedModels] = useState([]);

  useEffect(() => {
    const fetchMasters = async () => {
      const [{ data: models }, { data: sizes }, { data: colors }, { data: workshops }] = await Promise.all([
        supabase.from('models').select('*').order('name'),
        supabase.from('sizes').select('*').order('display_order'),
        supabase.from('colors').select('*').order('name'),
        supabase.from('workshops').select('*').order('name')
      ]);
      setAllModels(models || []);
      setAllSizes(sizes || []);
      setAllColors(colors || []);
      setAllWorkshops(workshops || []);
    };
    fetchMasters();
  }, []);

  useEffect(() => {
    if (!allModels.length || !allSizes.length) return;

    const selectedModelNames = selectedModels.map(id => allModels.find(m => m.id === id)?.name).filter(Boolean);
    
    setBaseConfig(prevConfig => {
      const nextConfig = [];
      selectedModelNames.forEach(m => {
        allSizes.forEach(s => {
          const key = `${m}-${s.name}`;
          const existing = prevConfig.find(p => p.key === key);
          nextConfig.push(existing || { 
            key, 
            model: m, 
            size: s.name, 
            pieces: (m === 'LILI' && s.name === 'LXL') ? 2 : 1 
          });
        });
      });
      return nextConfig;
    });
  }, [selectedModels, allModels, allSizes]);

  useEffect(() => {
    setOrderColors(prevColors => {
      const baseColors = prevColors.length > 0 ? prevColors : allColors.map(c => ({
        key: `color-${c.id}`,
        name: c.name,
        stock: 500, // Placeholder stock
        layers: 0,
        detail: []
      }));

      return baseColors.map(c => {
        const newDetail = baseConfig.map(bc => {
          const existing = c.detail?.find(d => d.key === bc.key);
          return existing ? { ...existing } : { ...bc };
        });
        return { ...c, detail: newDetail };
      });
    });
  }, [allColors, baseConfig]);

  const totalCutPerCombo = useMemo(() => {
    const totals = {};
    orderColors.forEach(c => {
      c.detail.forEach(d => {
        const key = `${d.model}-${d.size}`;
        totals[key] = (totals[key] || 0) + (d.pieces * (c.layers || 0));
      });
    });
    return totals;
  }, [orderColors]);

  const assignedPerCombo = useMemo(() => {
    const totals = {};
    assignments.forEach(a => {
      a.details.forEach(d => {
        const key = `${d.model}-${d.size}`;
        totals[key] = (totals[key] || 0) + (d.qty || 0);
      });
    });
    return totals;
  }, [assignments]);

  const handleConfirm = () => {
    setOrderStatus('CONFIRMED');
    message.success('Orden confirmada e inventario comprometido.');
  };

  const renderContent = () => {
    if (mainNav === 'masters') return <MastersManager />;
    if (mainNav === 'dash') return <Dashboard />;
    
    return (
      <>
        <Tabs activeKey={orderTab} onChange={setOrderTab} items={[
          {
            key: '1',
            label: '1. Configuración Base',
            children: (
              <Row gutter={24}>
                <Col span={8}>
                  <Card title="Datos Generales">
                    <Form layout="vertical">
                      <Form.Item label="Orden #"><Input value={orderInfo.number} disabled /></Form.Item>
                      <Form.Item label="Modelos a Incluir">
                        <Select 
                          mode="multiple" 
                          placeholder="Seleccionar modelos" 
                          value={selectedModels} 
                          onChange={setSelectedModels}
                          style={{ width: '100%' }}
                        >
                          {allModels.map(m => (
                            <Select.Option key={m.id} value={m.id}>{m.name}</Select.Option>
                          ))}
                        </Select>
                      </Form.Item>
                      <Form.Item label="Rendimiento (m/kg)"><InputNumber style={{width:'100%'}} value={orderInfo.yield} onChange={v => setOrderInfo({...orderInfo, yield: v})} /></Form.Item>
                      <Form.Item label="Largo Trazo (m)"><InputNumber style={{width:'100%'}} value={orderInfo.length} onChange={v => setOrderInfo({...orderInfo, length: v})} /></Form.Item>
                    </Form>
                  </Card>
                </Col>
                <Col span={16}>
                  <Card title="Piezas por Capa (Estándar)">
                    <Table 
                      dataSource={baseConfig} 
                      pagination={false} 
                      size="small" 
                      columns={[
                        { title: 'Modelo', dataIndex: 'model' },
                        { title: 'Talla', dataIndex: 'size' },
                        { title: 'Piezas', render: (_, r, i) => <InputNumber min={0} value={r.pieces} onChange={v => {
                          const next = [...baseConfig]; next[i].pieces = v; setBaseConfig(next);
                        }} /> }
                      ]}
                    />
                  </Card>
                </Col>
              </Row>
            )
          },
          {
            key: '2',
            label: '2. Colores y Personalización',
            children: (
              <Table 
                dataSource={orderColors}
                pagination={{ pageSize: 7 }}
                size="middle"
                expandable={{
                  expandedRowRender: (record, idx) => (
                    <Table 
                      dataSource={record.detail} 
                      pagination={false} 
                      size="small"
                      columns={[
                        { title: 'Modelo', dataIndex: 'model' },
                        { title: 'Talla', dataIndex: 'size' },
                        { title: 'Piezas/Capa', render: (_, r, ri) => <InputNumber value={r.pieces} onChange={v => {
                          const next = [...orderColors];
                          const realIdx = orderColors.findIndex(oc => oc.key === record.key);
                          next[realIdx].detail[ri].pieces = v; 
                          setOrderColors(next);
                        }} /> }
                      ]}
                    />
                  )
                }}
                columns={[
                  { title: 'Color', dataIndex: 'name', sorter: (a, b) => a.name.localeCompare(b.name) },
                  { title: 'Capas', render: (_, r, i) => <InputNumber value={r.layers} onChange={v => {
                    const next = [...orderColors];
                    const realIdx = orderColors.findIndex(oc => oc.key === r.key);
                    next[realIdx].layers = v; 
                    setOrderColors(next);
                  }} /> },
                  { title: 'Consumo (kg)', render: (_, r) => <Text strong>{((orderInfo.length * (r.layers || 0)) / orderInfo.yield).toFixed(2)}</Text> },
                  { title: 'Balance Stock', render: (_, r) => {
                    const cons = (orderInfo.length * (r.layers || 0)) / orderInfo.yield;
                    const rem = r.stock - cons;
                    return <Tag color={rem < 0 ? 'red' : 'green'}>{rem.toFixed(2)} kg</Tag>;
                  }}
                ]}
              />
            )
          },
          {
            key: '3',
            label: '3. Asignación a Talleres',
            disabled: orderStatus === 'DRAFT',
            children: (
              <Space direction="vertical" style={{ width: '100%' }}>
                <Select placeholder="Seleccionar Taller para asignar piezas" style={{ width: 400 }} onChange={val => {
                  const t = allWorkshops.find(w => w.id === val);
                  const details = Object.entries(totalCutPerCombo).map(([k, v]) => ({ key: k, model: k.split('-')[0], size: k.split('-')[1], qty: 0 }));
                  setAssignments([...assignments, { workshopId: val, name: t.name, details }]);
                }}>
                  {allWorkshops.map(w => <Select.Option key={w.id} value={w.id} disabled={!w.is_enabled}>{w.name}</Select.Option>)}
                </Select>
                {assignments.map((a, ai) => (
                  <Card key={a.workshopId} title={a.name} size="small" extra={<Button type="link" danger onClick={() => setAssignments(assignments.filter((_, idx) => idx !== ai))}>Eliminar</Button>}>
                    <Table 
                      dataSource={a.details} 
                      pagination={false} 
                      size="small"
                      columns={[
                        { title: 'Modelo', dataIndex: 'model' },
                        { title: 'Talla', dataIndex: 'size' },
                        { title: 'Total Cortado', render: (_, r) => <Badge count={totalCutPerCombo[`${r.model}-${r.size}`]} color="blue" /> },
                        { title: 'Cantidad a Enviar', render: (_, r, ri) => <InputNumber min={0} value={r.qty} onChange={v => {
                          const next = [...assignments];
                          const combo = `${r.model}-${r.size}`;
                          if (v + (assignedPerCombo[combo] - r.qty) > totalCutPerCombo[combo]) {
                            message.error('Supera el total cortado para este modelo/talla'); return;
                          }
                          next[ai].details[ri].qty = v; setAssignments(next);
                        }} /> },
                        { title: 'Estado de Envío', render: (_, r) => <Progress percent={Math.round((assignedPerCombo[`${r.model}-${r.size}`] / totalCutPerCombo[`${r.model}-${r.size}`]) * 100)} size="small" strokeColor={assignedPerCombo[`${r.model}-${r.size}`] === totalCutPerCombo[`${r.model}-${r.size}`] ? '#52c41a' : '#1890ff'} /> }
                      ]}
                    />
                  </Card>
                ))}
              </Space>
            )
          }
        ]} />
        {orderStatus === 'DRAFT' && orderTab === '2' && (
          <div style={{ marginTop: 24, textAlign: 'right' }}>
            <Button type="primary" size="large" icon={<ScissorOutlined />} onClick={handleConfirm}>CONFIRMAR Y GENERAR ORDEN DE CORTE</Button>
          </div>
        )}
      </>
    );
  };

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#00b96b',
          borderRadius: 12,
          fontFamily: "'Outfit', sans-serif",
        },
        components: {
          Layout: {
            headerBg: '#ffffff',
            bodyBg: '#f8fafc',
            siderBg: '#1e293b',
          },
          Card: {
            borderRadiusLG: 20,
          }
        }
      }}
    >
      <Layout style={{ minHeight: '100vh' }}>
      <Sider collapsible theme="dark">
        <div style={{ height: 32, margin: 16, color: 'white', fontWeight: 'bold', fontSize: '1.2rem', textAlign: 'center' }}>BREINER</div>
        <Menu 
          theme="dark" 
          selectedKeys={[mainNav]} 
          mode="inline" 
          onClick={({ key }) => setMainNav(key)}
          items={[
            { key: 'dash', icon: <DashboardOutlined />, label: 'Dashboard' },
            { key: 'masters', icon: <DatabaseOutlined />, label: 'Maestros' },
            { key: 'orders', icon: <ScissorOutlined />, label: 'Órdenes de Corte' },
          ]} 
        />
      </Sider>
      <Layout>
        <Header style={{ background: '#fff', padding: '0 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 2px 8px #f0f1f2' }}>
          <Breadcrumb items={[{ title: 'Sistema de Gestión' }, { title: mainNav === 'masters' ? 'Maestros' : 'Órdenes' }]} />
          <Space>
            <Badge status={orderStatus === 'DRAFT' ? 'processing' : 'success'} text={<Tag color={orderStatus === 'DRAFT' ? 'blue' : 'green'}>{orderStatus}</Tag>} />
            <Button icon={<PrinterOutlined />}>Imprimir Reporte</Button>
          </Space>
        </Header>
        <Content style={{ margin: '24px 16px', padding: 24, background: '#fff', borderRadius: 8, overflow: 'initial' }}>
          {renderContent()}
        </Content>
      </Layout>
    </Layout>
  </ConfigProvider>
  );
}
