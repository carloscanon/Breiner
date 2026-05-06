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
          <Form.Item name="stock_initial_kg" label="Stock Inicial (kg)"><InputNumber style={{width:'100%'}} min={0} step={0.1} /></Form.Item>
          <Form.Item name="is_active" label="Activo" valuePropName="checked" initialValue={true}>
            <Switch defaultChecked />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

// --- Model Master (dedicated) ---
function ModelMaster() {
  const [data, setData] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();
  const [editingId, setEditingId] = useState(null);

  const fetchData = async () => {
    const { data: items } = await supabase.from('models').select('*').order('name');
    setData(items || []);
  };
  useEffect(() => { fetchData(); }, []);

  const handleSave = async (values) => {
    const { error } = editingId
      ? await supabase.from('models').update(values).eq('id', editingId)
      : await supabase.from('models').insert([values]);
    if (!error) { fetchData(); setIsModalOpen(false); message.success('Modelo guardado'); }
    else message.error('Error al guardar');
  };

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'flex-end' }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingId(null); form.resetFields(); setIsModalOpen(true); }}>Agregar Modelo</Button>
      </div>
      <Table dataSource={data} rowKey="id" columns={[
        { title: 'Nombre', dataIndex: 'name' },
        { title: 'Código Ref.', dataIndex: 'reference_code', render: v => v || '-' },
        { title: 'Descripción', dataIndex: 'description', render: v => v || '-' },
        { title: 'Estado', dataIndex: 'is_active', render: v => v !== false ? <Tag color="green">Activo</Tag> : <Tag color="red">Inactivo</Tag> },
        { title: 'Acciones', render: (_, r) => <Button icon={<EditOutlined />} onClick={() => { setEditingId(r.id); form.setFieldsValue(r); setIsModalOpen(true); }} /> }
      ]} />
      <Modal title="Modelo" open={isModalOpen} onCancel={() => setIsModalOpen(false)} onOk={() => form.submit()}>
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Form.Item name="name" label="Nombre" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="reference_code" label="Código de Referencia"><Input placeholder="Ej: LLI-001" /></Form.Item>
          <Form.Item name="description" label="Descripción"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item name="is_active" label="Activo" valuePropName="checked" initialValue={true}><Switch defaultChecked /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

function SizeMaster() {
  const [data, setData] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();
  const [editingId, setEditingId] = useState(null);

  const fetchData = async () => {
    const { data: items } = await supabase.from('sizes').select('*').order('display_order');
    setData(items || []);
  };
  useEffect(() => { fetchData(); }, []);

  const handleSave = async (values) => {
    const { error } = editingId
      ? await supabase.from('sizes').update(values).eq('id', editingId)
      : await supabase.from('sizes').insert([values]);
    if (!error) { fetchData(); setIsModalOpen(false); message.success('Talla guardada'); }
    else message.error('Error al guardar');
  };

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'flex-end' }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingId(null); form.resetFields(); setIsModalOpen(true); }}>Agregar Talla</Button>
      </div>
      <Table dataSource={data} rowKey="id" columns={[
        { title: 'Nombre', dataIndex: 'name' },
        { title: 'Orden', dataIndex: 'display_order' },
        { title: 'Estado', dataIndex: 'is_active', render: v => v !== false ? <Tag color="green">Activa</Tag> : <Tag color="red">Inactiva</Tag> },
        { title: 'Acciones', render: (_, r) => <Button icon={<EditOutlined />} onClick={() => { setEditingId(r.id); form.setFieldsValue(r); setIsModalOpen(true); }} /> }
      ]} />
      <Modal title="Talla" open={isModalOpen} onCancel={() => setIsModalOpen(false)} onOk={() => form.submit()}>
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Form.Item name="name" label="Nombre" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="display_order" label="Orden de visualización"><InputNumber style={{width:'100%'}} /></Form.Item>
          <Form.Item name="is_active" label="Activa" valuePropName="checked" initialValue={true}><Switch defaultChecked /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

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
          <Form.Item name="nit" label="NIT"><Input placeholder="Ej: 900.123.456-7" /></Form.Item>
          <Form.Item name="contact_info" label="Contacto"><Input /></Form.Item>
          <Form.Item name="phone" label="Teléfono"><Input /></Form.Item>
          <Form.Item name="email" label="Correo Electrónico"><Input type="email" /></Form.Item>
          <Form.Item name="address" label="Dirección"><Input /></Form.Item>
          <Form.Item name="max_capacity_pcs" label="Capacidad Máxima (piezas)"><InputNumber style={{width:'100%'}} min={0} /></Form.Item>
          <Form.Item name="is_enabled" label="Habilitado" valuePropName="checked"><Switch /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
