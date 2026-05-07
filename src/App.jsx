import React, { useState, useEffect, useMemo } from 'react';
import {
  Layout, Menu, Breadcrumb, Card, Col, Row, Table, Button,
  Tabs, Form, Input, InputNumber, Select, Badge, Tag, Space,
  Progress, message, Typography, ConfigProvider, Spin
} from 'antd';
import {
  DashboardOutlined, ScissorOutlined, TruckOutlined,
  DatabaseOutlined, PrinterOutlined, BarChartOutlined, ArrowLeftOutlined
} from '@ant-design/icons';
import { supabase } from './lib/supabase';
import MastersManager  from './components/MastersManager';
import Dashboard       from './components/Dashboard';
import OrdersList      from './components/OrdersList';
import InventoryManager from './components/InventoryManager';

const { Header, Content, Sider } = Layout;
const { Title, Text } = Typography;

const genOrderNumber = () => {
  const d = new Date();
  return `OC-${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}-${String(d.getHours()).padStart(2,'0')}${String(d.getMinutes()).padStart(2,'0')}`;
};

export default function App() {
  const [mainNav, setMainNav]         = useState('orders');
  const [orderTab, setOrderTab]       = useState('1');
  const [orderStatus, setOrderStatus] = useState('DRAFT');
  const [currentOrderId, setCurrentOrderId] = useState(null); // null = list, 'new' = creating, uuid = existing
  const [saving, setSaving]           = useState(false);

  const [orderInfo, setOrderInfo]     = useState({ number: '', yield: 3.5, length: 8.31, fabricId: null, cutBy: '' });
  const [baseConfig, setBaseConfig]   = useState([]);
  const [orderColors, setOrderColors] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [selectedModels, setSelectedModels] = useState([]);

  // Master data
  const [allFabrics, setAllFabrics]     = useState([]);
  const [allModels, setAllModels]       = useState([]);
  const [allSizes, setAllSizes]         = useState([]);
  const [allColors, setAllColors]       = useState([]);
  const [allWorkshops, setAllWorkshops] = useState([]);

  // Tracking State
  const [trackingOrders, setTrackingOrders] = useState([]);
  const [isTrackModalOpen, setIsTrackModalOpen] = useState(false);
  const [currentTrack, setCurrentTrack] = useState(null);

  const fetchTracking = async () => {
    const { data, error } = await supabase
      .from('order_taller')
      .select(`
        id, status, sent_date, expected_return_date, received_date, notes,
        cutting_orders ( order_number, date ),
        workshops ( name )
      `)
      .order('created_at', { ascending: false });
    if (!error) setTrackingOrders(data || []);
  };

  useEffect(() => {
    const fetchMasters = async () => {
      const [{ data: models }, { data: sizes }, { data: colors }, { data: workshops }, { data: fabrics }] = await Promise.all([
        supabase.from('models').select('*').order('name'),
        supabase.from('sizes').select('*').order('display_order'),
        supabase.from('colors').select('*').order('name'),
        supabase.from('workshops').select('*').order('name'),
        supabase.from('fabrics').select('*').order('name'),
      ]);
      setAllModels(models || []);
      setAllSizes(sizes || []);
      setAllColors(colors || []);
      setAllWorkshops(workshops || []);
      setAllFabrics(fabrics || []);
      fetchTracking();
    };
    fetchMasters();
  }, []);

  // Rebuild baseConfig when selected models/sizes change
  useEffect(() => {
    if (!allModels.length || !allSizes.length) return;
    const selectedNames = selectedModels.map(id => allModels.find(m => m.id === id)?.name).filter(Boolean);
    setBaseConfig(prev => {
      const next = [];
      selectedNames.forEach(m => {
        allSizes.forEach(s => {
          const key = `${m}-${s.name}`;
          const existing = prev.find(p => p.key === key);
          next.push(existing || { key, model: m, size: s.name, pieces: 1 });
        });
      });
      return next;
    });
  }, [selectedModels, allModels, allSizes]);

  // Rebuild orderColors when fabric or baseConfig changes
  useEffect(() => {
    if (!allColors.length) return;
    const filtered = orderInfo.fabricId
      ? allColors.filter(c => c.fabric_id === orderInfo.fabricId)
      : allColors;
    setOrderColors(prev => {
      return filtered.map(c => {
        const existing = prev.find(p => p.key === `color-${c.id}`);
        const newDetail = baseConfig.map(bc => {
          const ed = existing?.detail?.find(d => d.key === bc.key);
          return ed ? { ...ed } : { ...bc };
        });
        return existing
          ? { ...existing, detail: newDetail }
          : { key: `color-${c.id}`, colorId: c.id, name: c.name, hex_code: c.hex_code, stock: c.stock_initial_kg ?? 0, layers: 0, detail: newDetail };
      });
    });
  }, [allColors, baseConfig, orderInfo.fabricId]);

  const totalCutPerCombo = useMemo(() => {
    const t = {};
    orderColors.forEach(c => {
      c.detail.forEach(d => {
        const key = `${d.model}-${d.size}`;
        t[key] = (t[key] || 0) + (d.pieces * (c.layers || 0));
      });
    });
    return t;
  }, [orderColors]);

  const assignedPerCombo = useMemo(() => {
    const t = {};
    assignments.forEach(a => {
      a.details.forEach(d => {
        const key = `${d.model}-${d.size}`;
        t[key] = (t[key] || 0) + (d.qty || 0);
      });
    });
    return t;
  }, [assignments]);

  // ---- NEW ORDER ----
  const startNewOrder = () => {
    setCurrentOrderId('new');
    setOrderStatus('DRAFT');
    setOrderTab('1');
    setOrderInfo({ number: genOrderNumber(), yield: 3.5, length: 8.31, fabricId: null, cutBy: '' });
    setBaseConfig([]);
    setOrderColors([]);
    setAssignments([]);
    setSelectedModels([]);
  };

  // ---- LOAD EXISTING ORDER ----
  const openOrder = async (orderId) => {
    setSaving(true);
    const [{ data: order }, { data: cfg }, { data: oc }, { data: ot }] = await Promise.all([
      supabase.from('cutting_orders').select('*').eq('id', orderId).single(),
      supabase.from('order_config_base').select('*, models(name), sizes(name)').eq('order_id', orderId),
      supabase.from('order_colors').select('*, colors(name, hex_code, stock_initial_kg)').eq('order_id', orderId),
      supabase.from('order_taller').select('*, workshops(name), order_taller_detalle(*, models(name), sizes(name))').eq('order_id', orderId),
    ]);

    setOrderInfo({ number: order.order_number, yield: order.yield_used, length: order.layout_length, fabricId: order.fabric_id, cutBy: order.cut_by || '' });
    setOrderStatus(order.status);
    setCurrentOrderId(orderId);

    if (cfg && cfg.length > 0) {
      const modelNames = [...new Set(cfg.map(r => r.models?.name).filter(Boolean))];
      const modelIds   = modelNames.map(n => allModels.find(m => m.name === n)?.id).filter(Boolean);
      setSelectedModels(modelIds);
      setBaseConfig(cfg.map(r => ({ key: `${r.models?.name}-${r.sizes?.name}`, model: r.models?.name, size: r.sizes?.name, pieces: r.pieces_per_layer })));
    }

    if (oc && oc.length > 0) {
      setOrderColors(oc.map(r => ({
        key: `color-${r.color_id}`,
        colorId: r.color_id,
        name: r.colors?.name,
        hex_code: r.colors?.hex_code,
        stock: r.colors?.stock_initial_kg ?? 0,
        layers: r.layers,
        detail: [],
      })));
    }

    if (ot && ot.length > 0) {
      setAssignments(ot.map(t => ({
        workshopId: t.workshop_id,
        orderTallerId: t.id,
        name: t.workshops?.name,
        details: (t.order_taller_detalle || []).map(d => ({
          key: `${d.models?.name}-${d.sizes?.name}`,
          model: d.models?.name,
          size: d.sizes?.name,
          qty: d.quantity_assigned,
        })),
      })));
    }
    setSaving(false);
    setOrderTab('1');
  };

  // ---- CONFIRM & SAVE ORDER ----
  const handleConfirm = async () => {
    if (!orderInfo.fabricId) { message.warning('Selecciona una tela antes de confirmar'); return; }
    setSaving(true);
    try {
      let savedOrderId = currentOrderId !== 'new' ? currentOrderId : null;

      const orderPayload = {
        order_number: orderInfo.number,
        date: new Date().toISOString().split('T')[0],
        fabric_id: orderInfo.fabricId,
        layout_length: orderInfo.length,
        yield_used: orderInfo.yield,
        cut_by: orderInfo.cutBy || null,
        status: 'CONFIRMED',
        confirmed_at: new Date().toISOString(),
      };

      if (savedOrderId) {
        await supabase.from('cutting_orders').update(orderPayload).eq('id', savedOrderId);
        // Clear old sub-records
        await supabase.from('order_config_base').delete().eq('order_id', savedOrderId);
        await supabase.from('order_colors').delete().eq('order_id', savedOrderId);
      } else {
        const { data: newOrder, error } = await supabase.from('cutting_orders').insert([orderPayload]).select().single();
        if (error) throw error;
        savedOrderId = newOrder.id;
      }

      // Save config base
      const cfgRows = baseConfig.map(bc => {
        const model = allModels.find(m => m.name === bc.model);
        const size  = allSizes.find(s  => s.name === bc.size);
        return { order_id: savedOrderId, model_id: model?.id, size_id: size?.id, pieces_per_layer: bc.pieces };
      }).filter(r => r.model_id && r.size_id);
      if (cfgRows.length) await supabase.from('order_config_base').insert(cfgRows);

      // Save order colors
      const colorRows = orderColors.filter(c => c.layers > 0).map(c => ({
        order_id: savedOrderId,
        color_id: c.colorId,
        layers: c.layers,
        initial_stock_kg: c.stock,
        consumption_kg: parseFloat(((orderInfo.length * c.layers) / orderInfo.yield).toFixed(4)),
      }));
      if (colorRows.length) await supabase.from('order_colors').insert(colorRows);

      setCurrentOrderId(savedOrderId);
      setOrderStatus('CONFIRMED');
      message.success('✅ Orden confirmada y guardada en Supabase');
    } catch (err) {
      message.error('Error al guardar: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  // ---- SAVE ASSIGNMENTS ----
  const handleSaveAssignments = async () => {
    if (!currentOrderId || currentOrderId === 'new') { message.warning('Confirma la orden primero'); return; }
    setSaving(true);
    try {
      // Delete existing
      await supabase.from('order_taller').delete().eq('order_id', currentOrderId);
      for (const a of assignments) {
        const { data: ot } = await supabase.from('order_taller').insert([{ order_id: currentOrderId, workshop_id: a.workshopId, status: 'PENDING', sent_date: new Date().toISOString() }]).select().single();
        const details = a.details.filter(d => d.qty > 0).map(d => {
          const model = allModels.find(m => m.name === d.model);
          const size  = allSizes.find(s  => s.name === d.size);
          return { order_taller_id: ot.id, model_id: model?.id, size_id: size?.id, quantity_assigned: d.qty };
        }).filter(r => r.model_id && r.size_id);
        if (details.length) await supabase.from('order_taller_detalle').insert(details);
      }
      message.success('✅ Asignaciones a talleres guardadas');
      fetchTracking();
    } catch (err) {
      message.error('Error al guardar asignaciones: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  // ---- PRINT ----
  const handlePrint = () => window.print();

  // ---- RENDER ----
  const renderOrderForm = () => (
    <>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => setCurrentOrderId(null)}>Volver a lista</Button>
        <Space>
          <Tag color={orderStatus === 'DRAFT' ? 'blue' : orderStatus === 'CONFIRMED' ? 'orange' : 'green'}>{orderStatus}</Tag>
          {currentOrderId && currentOrderId !== 'new' && <Text type="secondary" style={{ fontSize: 12 }}>ID: {currentOrderId.slice(0, 12)}…</Text>}
        </Space>
      </div>
      <Tabs activeKey={orderTab} onChange={setOrderTab} items={[
        {
          key: '1', label: '1. Configuración Base',
          children: (
            <Row gutter={24}>
              <Col span={8}>
                <Card title="Datos Generales">
                  <Form layout="vertical">
                    <Form.Item label="Orden #"><Input value={orderInfo.number} onChange={e => setOrderInfo({...orderInfo, number: e.target.value})} /></Form.Item>
                    <Form.Item label="Tela">
                      <Select
                        placeholder="Seleccionar tela"
                        value={orderInfo.fabricId}
                        onChange={v => {
                          const selectedFabric = allFabrics.find(f => f.id === v);
                          setOrderInfo({
                            ...orderInfo, 
                            fabricId: v,
                            yield: selectedFabric ? selectedFabric.yield_m_kg : 3.5
                          });
                        }}
                        style={{ width: '100%' }}
                        allowClear
                      >
                        {allFabrics.filter(f => f.is_active !== false).map(f => (
                          <Select.Option key={f.id} value={f.id}>{f.name}</Select.Option>
                        ))}
                      </Select>
                    </Form.Item>
                    <Form.Item label="Modelos a Incluir">
                      <Select mode="multiple" placeholder="Seleccionar modelos" value={selectedModels} onChange={setSelectedModels} style={{ width: '100%' }}>
                        {allModels.filter(m => m.is_active !== false).map(m => (
                          <Select.Option key={m.id} value={m.id}>{m.name}</Select.Option>
                        ))}
                      </Select>
                    </Form.Item>
                    <Form.Item label="Rendimiento (m/kg)"><InputNumber style={{width:'100%'}} disabled value={orderInfo.yield} onChange={v => setOrderInfo({...orderInfo, yield: v})} /></Form.Item>
                    <Form.Item label="Largo Trazo (m)"><InputNumber style={{width:'100%'}} value={orderInfo.length} onChange={v => setOrderInfo({...orderInfo, length: v})} /></Form.Item>
                    <Form.Item label="Cortador Responsable"><Input value={orderInfo.cutBy} onChange={e => setOrderInfo({...orderInfo, cutBy: e.target.value})} placeholder="Nombre del cortador" /></Form.Item>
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
                      { title: 'Talla',  dataIndex: 'size' },
                      { title: 'Piezas/Capa', render: (_, r, i) => (
                        <InputNumber min={0} value={r.pieces} onChange={v => {
                          const next = [...baseConfig]; next[i].pieces = v; setBaseConfig(next);
                        }} />
                      )},
                    ]}
                  />
                </Card>
              </Col>
            </Row>
          )
        },
        {
          key: '2', label: '2. Colores y Capas',
          children: (
            <>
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
                        { title: 'Talla',  dataIndex: 'size' },
                        { title: 'Piezas/Capa', render: (_, r, ri) => (
                          <InputNumber value={r.pieces} onChange={v => {
                            const next = [...orderColors];
                            const realIdx = orderColors.findIndex(oc => oc.key === record.key);
                            next[realIdx].detail[ri].pieces = v;
                            setOrderColors(next);
                          }} />
                        )},
                      ]}
                    />
                  )
                }}
                columns={[
                  { title: 'Color', dataIndex: 'name', sorter: (a, b) => a.name.localeCompare(b.name) },
                  { title: 'Stock Inicial (kg)', dataIndex: 'stock' },
                  { title: 'Capas', render: (_, r) => (
                    <InputNumber value={r.layers} min={0} onChange={v => {
                      const next = [...orderColors];
                      const i = orderColors.findIndex(oc => oc.key === r.key);
                      next[i].layers = v;
                      setOrderColors(next);
                    }} />
                  )},
                  { title: 'Consumo (kg)', render: (_, r) => (
                    <Text strong>{((orderInfo.length * (r.layers || 0)) / orderInfo.yield).toFixed(2)}</Text>
                  )},
                  { title: 'Balance Stock', render: (_, r) => {
                    const cons = (orderInfo.length * (r.layers || 0)) / orderInfo.yield;
                    const rem  = r.stock - cons;
                    return <Tag color={rem < 0 ? 'red' : 'green'}>{rem.toFixed(2)} kg</Tag>;
                  }},
                ]}
              />
              {orderStatus === 'DRAFT' && (
                <div style={{ marginTop: 16, textAlign: 'right' }}>
                  <Button type="primary" size="large" icon={<ScissorOutlined />} loading={saving} onClick={handleConfirm}>
                    CONFIRMAR Y GUARDAR ORDEN
                  </Button>
                </div>
              )}
            </>
          )
        },
        {
          key: '3', label: '3. Asignación a Talleres',
          disabled: orderStatus === 'DRAFT',
          children: (
            <Space direction="vertical" style={{ width: '100%' }}>
              <Select placeholder="Agregar taller" style={{ width: 400 }} onChange={val => {
                if (assignments.find(a => a.workshopId === val)) { message.warning('Taller ya agregado'); return; }
                const t = allWorkshops.find(w => w.id === val);
                const details = Object.entries(totalCutPerCombo).map(([k]) => ({ key: k, model: k.split('-')[0], size: k.split('-')[1], qty: 0 }));
                setAssignments([...assignments, { workshopId: val, name: t.name, details }]);
              }}>
                {allWorkshops.filter(w => w.is_enabled).map(w => (
                  <Select.Option key={w.id} value={w.id}>{w.name}</Select.Option>
                ))}
              </Select>
              {assignments.map((a, ai) => (
                <Card key={a.workshopId} title={a.name} size="small"
                  extra={<Button type="link" danger onClick={() => setAssignments(assignments.filter((_, idx) => idx !== ai))}>Eliminar</Button>}
                >
                  <Table
                    dataSource={a.details}
                    pagination={false}
                    size="small"
                    columns={[
                      { title: 'Modelo', dataIndex: 'model' },
                      { title: 'Talla',  dataIndex: 'size' },
                      { title: 'Total Cortado', render: (_, r) => <Badge count={totalCutPerCombo[`${r.model}-${r.size}`]} color="blue" /> },
                      { title: 'Cantidad a Enviar', render: (_, r, ri) => (
                        <InputNumber min={0} value={r.qty} onChange={v => {
                          const next = [...assignments];
                          const combo = `${r.model}-${r.size}`;
                          if ((v + (assignedPerCombo[combo] || 0) - (r.qty || 0)) > (totalCutPerCombo[combo] || 0)) {
                            message.error('Supera el total cortado'); return;
                          }
                          next[ai].details[ri].qty = v;
                          setAssignments(next);
                        }} />
                      )},
                      { title: 'Progreso', render: (_, r) => (
                        <Progress
                          percent={Math.round(((assignedPerCombo[`${r.model}-${r.size}`] || 0) / (totalCutPerCombo[`${r.model}-${r.size}`] || 1)) * 100)}
                          size="small"
                          strokeColor="#00b96b"
                        />
                      )},
                    ]}
                  />
                </Card>
              ))}
              {assignments.length > 0 && (
                <div style={{ textAlign: 'right' }}>
                  <Button type="primary" loading={saving} icon={<TruckOutlined />} onClick={handleSaveAssignments}>
                    Guardar Asignaciones
                  </Button>
                </div>
              )}
            </Space>
          )
        },
      ]} />
    </>
  );

  const renderTracking = () => (
    <div style={{ height: '100%', overflowY: 'auto' }}>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ margin: 0 }}>Seguimiento de Talleres</Title>
        <Text type="secondary">Monitorea el estado y las fechas de las órdenes enviadas a talleres.</Text>
      </div>
      <Card style={{ borderRadius: 16 }}>
        <Table dataSource={trackingOrders} pagination={{pageSize: 10}} columns={[
          { title: 'Orden Nº', dataIndex: ['cutting_orders', 'order_number'], render: (v) => <strong>{v}</strong> },
          { title: 'Taller', dataIndex: ['workshops', 'name'] },
          { title: 'Fecha Envío', dataIndex: 'sent_date', render: (v) => v ? new Date(v).toLocaleDateString() : '-' },
          { title: 'Fecha Esperada', dataIndex: 'expected_return_date', render: (v) => v ? new Date(v).toLocaleDateString() : '-' },
          { title: 'Estado', dataIndex: 'status', render: (v) => {
            const colors = { PENDING: 'orange', SENT: 'blue', RECEIVED: 'green' };
            const labels = { PENDING: 'Pendiente', SENT: 'Enviado', RECEIVED: 'Recibido' };
            return <Tag color={colors[v] || 'default'}>{labels[v] || v}</Tag>;
          }},
          { title: 'Observaciones', dataIndex: 'notes', render: (v) => v ? <span style={{color: '#666', fontSize: '0.8rem'}}>{v.substring(0,30)}...</span> : <span style={{color: '#ccc'}}>-</span> },
          { title: 'Acciones', render: (_, r) => <Button type="link" onClick={() => { setCurrentTrack(r); setIsTrackModalOpen(true); }}>Gestionar</Button> }
        ]} />
      </Card>

      <Modal 
        title={`Gestionar Asignación - Orden ${currentTrack?.cutting_orders?.order_number}`} 
        open={isTrackModalOpen} 
        onOk={async () => {
          if (!currentTrack) return;
          const { error } = await supabase.from('order_taller').update({
            status: currentTrack.status,
            expected_return_date: currentTrack.expected_return_date,
            received_date: currentTrack.received_date,
            notes: currentTrack.notes
          }).eq('id', currentTrack.id);
          if (error) return message.error('Error: ' + error.message);
          message.success('Seguimiento actualizado');
          setIsTrackModalOpen(false);
          fetchTracking();
        }} 
        onCancel={() => setIsTrackModalOpen(false)}
      >
        {currentTrack && (
          <Form layout="vertical">
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item label="Estado actual">
                  <Select value={currentTrack.status} onChange={v => setCurrentTrack({...currentTrack, status: v})}>
                    <Select.Option value="PENDING">Pendiente de Envío</Select.Option>
                    <Select.Option value="SENT">Enviado al Taller</Select.Option>
                    <Select.Option value="RECEIVED">Recibido (Terminado)</Select.Option>
                  </Select>
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="Fecha Esperada">
                  <Input type="date" value={currentTrack.expected_return_date ? currentTrack.expected_return_date.split('T')[0] : ''} onChange={e => setCurrentTrack({...currentTrack, expected_return_date: e.target.value})} />
                </Form.Item>
              </Col>
            </Row>
            {currentTrack.status === 'RECEIVED' && (
              <Form.Item label="Fecha de Recepción">
                <Input type="date" value={currentTrack.received_date ? currentTrack.received_date.split('T')[0] : ''} onChange={e => setCurrentTrack({...currentTrack, received_date: e.target.value})} />
              </Form.Item>
            )}
            <Form.Item label="Observaciones (Novedades)">
              <Input.TextArea rows={4} value={currentTrack.notes || ''} onChange={e => setCurrentTrack({...currentTrack, notes: e.target.value})} placeholder="Escribe aquí cualquier observación del taller, demoras, daños, etc." />
            </Form.Item>
          </Form>
        )}
      </Modal>
    </div>
  );

  const renderContent = () => {
    if (mainNav === 'masters')   return <MastersManager />;
    if (mainNav === 'dash')      return <Dashboard />;
    if (mainNav === 'inventory') return <InventoryManager />;
    if (mainNav === 'tracking')  return renderTracking();
    if (mainNav === 'orders') {
      if (!currentOrderId) return <OrdersList onNewOrder={startNewOrder} onOpenOrder={openOrder} />;
      if (saving && currentOrderId !== 'new') return <div style={{ textAlign: 'center', padding: 80 }}><Spin size="large" tip="Cargando orden…" /></div>;
      return renderOrderForm();
    }
  };

  return (
    <ConfigProvider theme={{
      token: { colorPrimary: '#00b96b', borderRadius: 12, fontFamily: "'Outfit', sans-serif" },
      components: {
        Layout:  { headerBg: '#ffffff', bodyBg: '#f8fafc', siderBg: '#1e293b' },
        Card:    { borderRadiusLG: 20 },
      }
    }}>
      <Layout style={{ minHeight: '100vh' }}>
        <Sider collapsible theme="dark">
          <div style={{ height: 32, margin: 16, color: 'white', fontWeight: 'bold', fontSize: '1.2rem', textAlign: 'center' }}>BREINER</div>
          <Menu
            theme="dark"
            selectedKeys={[mainNav]}
            mode="inline"
            onClick={({ key }) => { setMainNav(key); if (key === 'orders') setCurrentOrderId(null); }}
            items={[
              { key: 'dash',      icon: <DashboardOutlined />, label: 'Dashboard' },
              { key: 'orders',    icon: <ScissorOutlined />,   label: 'Órdenes de Corte' },
              { key: 'inventory', icon: <BarChartOutlined />,   label: 'Inventario' },
              { key: 'masters',   icon: <DatabaseOutlined />,  label: 'Maestros' },
              { key: 'tracking',  icon: <TruckOutlined />,     label: 'Seguimiento' },
            ]}
          />
        </Sider>
        <Layout>
          <Header style={{ background: '#fff', padding: '0 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 2px 8px #f0f1f2' }}>
            <Breadcrumb items={[
              { title: 'Sistema de Gestión' },
              { title: mainNav === 'masters' ? 'Maestros' : mainNav === 'dash' ? 'Dashboard' : mainNav === 'inventory' ? 'Inventario' : 'Órdenes' },
              ...(mainNav === 'orders' && currentOrderId ? [{ title: currentOrderId === 'new' ? 'Nueva Orden' : orderInfo.number }] : []),
            ]} />
            <Space>
              {mainNav === 'orders' && currentOrderId && (
                <Badge status={orderStatus === 'DRAFT' ? 'processing' : 'success'} text={
                  <Tag color={orderStatus === 'DRAFT' ? 'blue' : orderStatus === 'CONFIRMED' ? 'orange' : 'green'}>{orderStatus}</Tag>
                } />
              )}
              <Button icon={<PrinterOutlined />} onClick={handlePrint}>Imprimir</Button>
            </Space>
          </Header>
          <Content style={{ margin: '24px 16px', padding: 24, background: '#fff', borderRadius: 8 }}>
            {renderContent()}
          </Content>
        </Layout>
      </Layout>
    </ConfigProvider>
  );
}
