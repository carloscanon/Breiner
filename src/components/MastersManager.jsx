import React, { useState, useEffect } from 'react';
import { 
  Table, 
  Button, 
  Modal, 
  Form, 
  Input, 
  Select, 
  Space, 
  Tag, 
  Switch, 
  Tabs, 
  message,
  Popconfirm,
  InputNumber
} from 'antd';
import { 
  PlusOutlined, 
  EditOutlined, 
  DeleteOutlined,
  BgColorsOutlined,
  SkinOutlined,
  FontSizeOutlined,
  ShopOutlined,
  ExperimentOutlined
} from '@ant-design/icons';
import { supabase } from '../lib/supabase';

export default function MastersManager() {
  return (
    <Tabs 
      defaultActiveKey="fabrics"
      items={[
        { key: 'fabrics', label: <span><ExperimentOutlined /> Telas</span>, children: <FabricMaster /> },
        { key: 'colors', label: <span><BgColorsOutlined /> Colores</span>, children: <ColorMaster /> },
        { key: 'models', label: <span><SkinOutlined /> Modelos</span>, children: <ModelMaster /> },
        { key: 'sizes', label: <span><FontSizeOutlined /> Tallas</span>, children: <SizeMaster /> },
        { key: 'workshops', label: <span><ShopOutlined /> Talleres</span>, children: <WorkshopMaster /> },
      ]}
    />
  );
}

// --- Fabric Master ---
function FabricMaster() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();
  const [editingId, setEditingId] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    const { data: fabrics, error } = await supabase.from('fabrics').select('*').order('name');
    if (error) message.error('Error al cargar telas');
    else setData(fabrics);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleSave = async (values) => {
    const { error } = editingId 
      ? await supabase.from('fabrics').update(values).eq('id', editingId)
      : await supabase.from('fabrics').insert([values]);

    if (error) message.error('Error al guardar');
    else {
      message.success('Guardado correctamente');
      setIsModalOpen(false);
      fetchData();
    }
  };

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'flex-end' }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingId(null); form.resetFields(); setIsModalOpen(true); }}>
          Agregar Tela
        </Button>
      </div>
      <Table 
        dataSource={data} 
        loading={loading} 
        rowKey="id"
        columns={[
          { title: 'Nombre', dataIndex: 'name', key: 'name' },
          { title: 'Rendimiento (m/kg)', dataIndex: 'yield_m_kg', key: 'yield' },
          { title: 'Ancho (m)', dataIndex: 'width', key: 'width' },
          { 
            title: 'Acciones', 
            render: (_, record) => (
              <Space>
                <Button icon={<EditOutlined />} onClick={() => { setEditingId(record.id); form.setFieldsValue(record); setIsModalOpen(true); }} />
              </Space>
            )
          }
        ]}
      />
      <Modal 
        title={editingId ? 'Editar Tela' : 'Nueva Tela'} 
        open={isModalOpen} 
        onCancel={() => setIsModalOpen(false)}
        onOk={() => form.submit()}
      >
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Form.Item name="name" label="Nombre" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="yield_m_kg" label="Rendimiento (m/kg)" rules={[{ required: true }]}><Input type="number" step="0.01" /></Form.Item>
          <Form.Item name="width" label="Ancho (m)"><Input type="number" step="0.01" /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

// --- Color Master ---
function ColorMaster() {
  const [data, setData] = useState([]);
  const [fabrics, setFabrics] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();
  const [editingId, setEditingId] = useState(null);

  const fetchData = async () => {
    const { data: colors } = await supabase.from('colors').select('*, fabrics(name)').order('name');
    const { data: fabs } = await supabase.from('fabrics').select('id, name');
    setData(colors || []);
    setFabrics(fabs || []);
  };

  useEffect(() => { fetchData(); }, []);

  const handleSave = async (values) => {
    const { error } = editingId 
      ? await supabase.from('colors').update(values).eq('id', editingId)
      : await supabase.from('colors').insert([values]);

    if (error) message.error('Error al guardar');
    else { fetchData(); setIsModalOpen(false); message.success('Color guardado'); }
  };

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'flex-end' }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingId(null); form.resetFields(); setIsModalOpen(true); }}>
          Agregar Color
        </Button>
      </div>
      <Table 
        dataSource={data} 
        rowKey="id"
        columns={[
          { title: 'Color', dataIndex: 'name' },
          { title: 'Tela Asociada', render: (_, r) => r.fabrics?.name || 'N/A' },
          { title: 'Código Hex', dataIndex: 'hex_code', render: (val) => <Tag color={val}>{val}</Tag> },
          { title: 'Acciones', render: (_, r) => <Button icon={<EditOutlined />} onClick={() => { setEditingId(r.id); form.setFieldsValue(r); setIsModalOpen(true); }} /> }
        ]}
      />
      <Modal title="Color" open={isModalOpen} onCancel={() => setIsModalOpen(false)} onOk={() => form.submit()}>
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Form.Item name="name" label="Nombre" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="fabric_id" label="Tela" rules={[{ required: true }]}>
            <Select>
              {fabrics.map(f => <Select.Option key={f.id} value={f.id}>{f.name}</Select.Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="hex_code" label="Código Hex (#000000)"><Input /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

// --- Simple Masters (Models, Sizes) ---
function GenericMaster({ tableName, label, icon }) {
  const [data, setData] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();
  const [editingId, setEditingId] = useState(null);

  const fetchData = async () => {
    const { data: items } = await supabase.from(tableName).select('*').order(tableName === 'sizes' ? 'display_order' : 'name');
    setData(items || []);
  };

  useEffect(() => { fetchData(); }, []);

  const handleSave = async (values) => {
    const { error } = editingId 
      ? await supabase.from(tableName).update(values).eq('id', editingId)
      : await supabase.from(tableName).insert([values]);
    if (!error) { fetchData(); setIsModalOpen(false); message.success(`${label} guardado`); }
  };

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'flex-end' }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingId(null); form.resetFields(); setIsModalOpen(true); }}>
          Agregar {label}
        </Button>
      </div>
      <Table 
        dataSource={data} 
        rowKey="id"
        columns={[
          { title: 'Nombre', dataIndex: 'name' },
          ...(tableName === 'sizes' ? [{ title: 'Orden', dataIndex: 'display_order' }] : []),
          { title: 'Acciones', render: (_, r) => <Button icon={<EditOutlined />} onClick={() => { setEditingId(r.id); form.setFieldsValue(r); setIsModalOpen(true); }} /> }
        ]}
      />
      <Modal title={label} open={isModalOpen} onCancel={() => setIsModalOpen(false)} onOk={() => form.submit()}>
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Form.Item name="name" label="Nombre" rules={[{ required: true }]}><Input /></Form.Item>
          {tableName === 'sizes' && <Form.Item name="display_order" label="Orden de visualización"><InputNumber /></Form.Item>}
        </Form>
      </Modal>
    </div>
  );
}

function ModelMaster() { return <GenericMaster tableName="models" label="Modelo" icon={<SkinOutlined />} />; }
function SizeMaster() { return <GenericMaster tableName="sizes" label="Talla" icon={<FontSizeOutlined />} />; }

// --- Workshop Master ---
function WorkshopMaster() {
  const [data, setData] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();
  const [editingId, setEditingId] = useState(null);

  const fetchData = async () => {
    const { data: items } = await supabase.from('workshops').select('*').order('name');
    setData(items || []);
  };

  useEffect(() => { fetchData(); }, []);

  const handleSave = async (values) => {
    const { error } = editingId 
      ? await supabase.from('workshops').update(values).eq('id', editingId)
      : await supabase.from('workshops').insert([values]);
    if (!error) { fetchData(); setIsModalOpen(false); message.success('Taller guardado'); }
  };

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'flex-end' }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingId(null); form.resetFields(); setIsModalOpen(true); }}>
          Agregar Taller
        </Button>
      </div>
      <Table 
        dataSource={data} 
        rowKey="id"
        columns={[
          { title: 'Nombre', dataIndex: 'name' },
          { title: 'Estado', dataIndex: 'is_enabled', render: (val) => val ? <Tag color="green">Habilitado</Tag> : <Tag color="red">Deshabilitado</Tag> },
          { title: 'Contacto', dataIndex: 'contact_info' },
          { title: 'Teléfono', dataIndex: 'phone' },
          { title: 'Acciones', render: (_, r) => <Button icon={<EditOutlined />} onClick={() => { setEditingId(r.id); form.setFieldsValue(r); setIsModalOpen(true); }} /> }
        ]}
      />
      <Modal title="Taller" open={isModalOpen} onCancel={() => setIsModalOpen(false)} onOk={() => form.submit()}>
        <Form form={form} layout="vertical" initialValues={{ is_enabled: true }} onFinish={handleSave}>
          <Form.Item name="name" label="Nombre" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="contact_info" label="Contacto"><Input /></Form.Item>
          <Form.Item name="phone" label="Teléfono"><Input /></Form.Item>
          <Form.Item name="address" label="Dirección"><Input /></Form.Item>
          <Form.Item name="is_enabled" label="Habilitado" valuePropName="checked"><Switch /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
