import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Select, InputNumber, Input, Tag, Card, Row, Col, Statistic, Typography, message } from 'antd';
import { PlusOutlined, ArrowUpOutlined, ArrowDownOutlined, SwapOutlined } from '@ant-design/icons';
import { supabase } from '../lib/supabase';

const { Title, Text } = Typography;

const TYPE_CONFIG = {
  INCOME:      { label: 'Entrada',  color: 'green',  sign: '+' },
  CONSUMPTION: { label: 'Consumo',  color: 'red',    sign: '-' },
  ADJUSTMENT:  { label: 'Ajuste',   color: 'orange', sign: '±' },
};

export default function InventoryManager() {
  const [movements, setMovements] = useState([]);
  const [colors, setColors]       = useState([]);
  const [stock, setStock]         = useState([]);
  const [loading, setLoading]     = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();

  const fetchData = async () => {
    setLoading(true);
    const [{ data: movs }, { data: cols }] = await Promise.all([
      supabase.from('inventory_movements')
        .select('*, colors(name, stock_initial_kg, fabrics(name))')
        .order('created_at', { ascending: false }),
      supabase.from('colors')
        .select('*, fabrics(name)')
        .order('name'),
    ]);
    const movList  = movs  || [];
    const colList  = cols  || [];
    setMovements(movList);
    setColors(colList);

    // Calculate running stock per color
    const stockMap = {};
    colList.forEach(c => {
      stockMap[c.id] = { id: c.id, name: c.name, fabric: c.fabrics?.name, balance: c.stock_initial_kg || 0 };
    });
    movList.forEach(m => {
      if (!stockMap[m.color_id]) return;
      const delta = m.type === 'CONSUMPTION' ? -m.quantity : m.quantity;
      stockMap[m.color_id].balance += delta;
    });
    setStock(Object.values(stockMap));
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleSave = async (values) => {
    const { error } = await supabase.from('inventory_movements').insert([values]);
    if (!error) {
      message.success('Movimiento registrado');
      setIsModalOpen(false);
      form.resetFields();
      fetchData();
    } else {
      message.error('Error al registrar: ' + error.message);
    }
  };

  const totalKg = stock.reduce((s, c) => s + (c.balance || 0), 0);
  const lowStock = stock.filter(c => c.balance < 50).length;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>Gestión de Inventario</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { form.resetFields(); setIsModalOpen(true); }}>
          Registrar Movimiento
        </Button>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col span={8}>
          <Card style={{ borderTop: '3px solid #00b96b', borderRadius: 12 }}>
            <Statistic title="Stock Total (kg)" value={totalKg.toFixed(2)} suffix="kg" valueStyle={{ color: '#00b96b' }} />
          </Card>
        </Col>
        <Col span={8}>
          <Card style={{ borderTop: '3px solid #fa8c16', borderRadius: 12 }}>
            <Statistic title="Colores con Stock Bajo (<50kg)" value={lowStock} valueStyle={{ color: '#fa8c16' }} />
          </Card>
        </Col>
        <Col span={8}>
          <Card style={{ borderTop: '3px solid #1890ff', borderRadius: 12 }}>
            <Statistic title="Total Movimientos" value={movements.length} valueStyle={{ color: '#1890ff' }} />
          </Card>
        </Col>
      </Row>

      <Card title="Stock Actual por Color" style={{ borderRadius: 12, marginBottom: 24 }}>
        <Table
          dataSource={stock}
          rowKey="id"
          size="small"
          pagination={{ pageSize: 8 }}
          columns={[
            { title: 'Color', dataIndex: 'name' },
            { title: 'Tela', dataIndex: 'fabric', render: v => v || '-' },
            {
              title: 'Balance (kg)', dataIndex: 'balance',
              sorter: (a, b) => a.balance - b.balance,
              render: v => {
                const val = parseFloat(v || 0).toFixed(2);
                const color = v < 0 ? 'red' : v < 50 ? 'orange' : 'green';
                return <Tag color={color}>{val} kg</Tag>;
              }
            },
          ]}
        />
      </Card>

      <Card title="Historial de Movimientos" style={{ borderRadius: 12 }}>
        <Table
          dataSource={movements}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 10 }}
          columns={[
            { title: 'Fecha', dataIndex: 'created_at', render: v => new Date(v).toLocaleDateString('es-CO') },
            { title: 'Color', render: (_, r) => r.colors?.name || '-' },
            { title: 'Tela',  render: (_, r) => r.colors?.fabrics?.name || '-' },
            {
              title: 'Tipo', dataIndex: 'type',
              render: v => { const c = TYPE_CONFIG[v]; return <Tag color={c?.color}>{c?.label}</Tag>; }
            },
            {
              title: 'Cantidad', dataIndex: 'quantity',
              render: (v, r) => {
                const cfg = TYPE_CONFIG[r.type];
                const color = r.type === 'CONSUMPTION' ? '#ff4d4f' : '#52c41a';
                return <Text strong style={{ color }}>{cfg?.sign}{v} kg</Text>;
              }
            },
            { title: 'Descripción',   dataIndex: 'description',   render: v => v || '-' },
            { title: 'Doc. Referencia', dataIndex: 'reference_doc', render: v => v || '-' },
            { title: 'Registrado por', dataIndex: 'created_by',    render: v => v || '-' },
          ]}
        />
      </Card>

      <Modal
        title="Registrar Movimiento de Inventario"
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={() => form.submit()}
      >
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Form.Item name="color_id" label="Color" rules={[{ required: true }]}>
            <Select showSearch optionFilterProp="children" placeholder="Seleccionar color">
              {colors.map(c => (
                <Select.Option key={c.id} value={c.id}>{c.name} — {c.fabrics?.name}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="type" label="Tipo de Movimiento" rules={[{ required: true }]}>
            <Select>
              <Select.Option value="INCOME"><ArrowUpOutlined style={{ color: 'green' }} /> Entrada de Stock</Select.Option>
              <Select.Option value="CONSUMPTION"><ArrowDownOutlined style={{ color: 'red' }} /> Consumo</Select.Option>
              <Select.Option value="ADJUSTMENT"><SwapOutlined style={{ color: 'orange' }} /> Ajuste</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="quantity" label="Cantidad (kg)" rules={[{ required: true }]}>
            <InputNumber style={{ width: '100%' }} min={0.01} step={0.1} />
          </Form.Item>
          <Form.Item name="description" label="Descripción">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item name="reference_doc" label="Documento de Referencia">
            <Input placeholder="Ej: Factura #001, Remisión #045" />
          </Form.Item>
          <Form.Item name="created_by" label="Registrado por">
            <Input placeholder="Nombre del responsable" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
