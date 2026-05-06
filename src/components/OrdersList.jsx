import React, { useState, useEffect } from 'react';
import { Table, Button, Tag, Space, Card, Row, Col, Typography, Statistic, Popconfirm, message } from 'antd';
import { PlusOutlined, EyeOutlined, DeleteOutlined, ScissorOutlined } from '@ant-design/icons';
import { supabase } from '../lib/supabase';

const { Title, Text } = Typography;
const STATUS_COLOR = { DRAFT: 'blue', CONFIRMED: 'orange', CUT: 'green' };
const STATUS_LABEL = { DRAFT: 'Borrador', CONFIRMED: 'Confirmada', CUT: 'Cortada' };

export default function OrdersList({ onNewOrder, onOpenOrder }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchOrders = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('cutting_orders')
      .select('*, fabrics(name)')
      .order('created_at', { ascending: false });
    setOrders(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchOrders(); }, []);

  const handleDelete = async (id) => {
    const { error } = await supabase.from('cutting_orders').delete().eq('id', id);
    if (!error) { message.success('Orden eliminada'); fetchOrders(); }
    else message.error('Error al eliminar');
  };

  const handleMarkCut = async (id) => {
    await supabase.from('cutting_orders').update({ status: 'CUT' }).eq('id', id);
    message.success('Orden marcada como Cortada');
    fetchOrders();
  };

  const stats = {
    total: orders.length,
    draft: orders.filter(o => o.status === 'DRAFT').length,
    confirmed: orders.filter(o => o.status === 'CONFIRMED').length,
    cut: orders.filter(o => o.status === 'CUT').length,
  };

  const statCards = [
    { title: 'Total Órdenes', value: stats.total, color: '#1e293b' },
    { title: 'Borradores', value: stats.draft, color: '#1890ff' },
    { title: 'Confirmadas', value: stats.confirmed, color: '#fa8c16' },
    { title: 'Cortadas', value: stats.cut, color: '#52c41a' },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>Órdenes de Corte</Title>
        <Button type="primary" size="large" icon={<PlusOutlined />} onClick={onNewOrder}>
          Nueva Orden
        </Button>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {statCards.map(s => (
          <Col span={6} key={s.title}>
            <Card style={{ borderTop: `3px solid ${s.color}`, borderRadius: 12 }}>
              <Statistic title={s.title} value={s.value} valueStyle={{ color: s.color, fontWeight: 700 }} />
            </Card>
          </Col>
        ))}
      </Row>

      <Card style={{ borderRadius: 12 }}>
        <Table
          dataSource={orders}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 10 }}
          columns={[
            {
              title: 'Orden #', dataIndex: 'order_number',
              render: v => <Text strong code>{v}</Text>
            },
            { title: 'Fecha', dataIndex: 'date' },
            { title: 'Tela', render: (_, r) => r.fabrics?.name || <Text type="secondary">-</Text> },
            { title: 'Largo Trazo', dataIndex: 'layout_length', render: v => `${v} m` },
            { title: 'Rendim.', dataIndex: 'yield_used', render: v => `${v} m/kg` },
            { title: 'Cortador', dataIndex: 'cut_by', render: v => v || '-' },
            {
              title: 'Estado', dataIndex: 'status',
              render: v => <Tag color={STATUS_COLOR[v]}>{STATUS_LABEL[v]}</Tag>
            },
            {
              title: 'Acciones',
              render: (_, r) => (
                <Space>
                  <Button size="small" icon={<EyeOutlined />} onClick={() => onOpenOrder(r.id)}>
                    Abrir
                  </Button>
                  {r.status === 'CONFIRMED' && (
                    <Button size="small" type="primary" icon={<ScissorOutlined />} onClick={() => handleMarkCut(r.id)}>
                      Cortada
                    </Button>
                  )}
                  {r.status === 'DRAFT' && (
                    <Popconfirm title="¿Eliminar esta orden?" onConfirm={() => handleDelete(r.id)}>
                      <Button size="small" danger icon={<DeleteOutlined />} />
                    </Popconfirm>
                  )}
                </Space>
              )
            }
          ]}
        />
      </Card>
    </div>
  );
}
