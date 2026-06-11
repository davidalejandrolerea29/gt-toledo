import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Image,
  Dimensions,
  useWindowDimensions,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';

// --- Interfaces ---
interface Case {
  id: string;
  title: string;
  location: string;
  source: 'Email' | 'WhatsApp' | 'System';
  urgente: boolean;
  status: 'Inicio' | 'En Proceso' | 'Finalizado';
  technician?: string;
  company: string;
  description: string;
  timeStarted?: string;
  timeFinished?: string;
  closureDetails?: string;
  subcase?: string;
  closurePhotoUri?: string;
  timeElapsedSeconds?: number;
}

// --- Initial Dataset ---
const initialCases: Case[] = [
  {
    id: 'TK-8821',
    title: 'Fallo de Transformador Sector Norte',
    location: 'Distrito Toledo Norte, Subestación 04',
    source: 'Email',
    urgente: true,
    status: 'Inicio',
    company: 'BANCO FORMOSA',
    description: 'El cliente reporta ruido excesivo y humo en la subestación 04.',
  },
  {
    id: 'TK-8822',
    title: 'Mantenimiento Preventivo Bimestral',
    location: 'Polígono Industrial Este, Bomba 02',
    source: 'WhatsApp',
    urgente: false,
    status: 'Inicio',
    company: 'IRU NET',
    description: 'Solicitud de revisión programada para el sistema de bombeo industrial.',
  },
  {
    id: 'TK-8819',
    title: 'Reajuste de Presión Hidráulica',
    location: 'Línea de Montaje B3',
    source: 'Email',
    urgente: false,
    status: 'Inicio',
    company: 'BANCO FORMOSA',
    description: 'Niveles fuera de rango en la línea de montaje B3.',
  },
  {
    id: 'TK-8842',
    title: 'Mantenimiento Generador Subterráneo',
    location: 'Av. Industrial 450, Sector A-2, Toledo',
    source: 'System',
    urgente: false,
    status: 'Inicio',
    technician: 'Mateo S.',
    company: 'IRU NET',
    description: 'Revisión y cambio de bujías en el generador subterráneo auxiliar.',
  },
  {
    id: 'TK-9012',
    title: 'Falla Eléctrica en Panel de Control',
    location: 'Calle Principal 12, Planta Norte',
    source: 'System',
    urgente: false,
    status: 'En Proceso',
    technician: 'Carlos M.',
    timeStarted: '08:30 AM',
    company: 'BANCO FORMOSA',
    description: 'Fallas intermitentes en la pantalla de control principal.',
  },
  {
    id: 'TK-9155',
    title: 'Fuga de Presión en Válvula de Seguridad',
    location: 'Refinería Este, Tanque T-402',
    source: 'System',
    urgente: true,
    status: 'Inicio',
    technician: 'Yo', // Assigned to the logged in Technician for the demo
    company: 'REFSA TELECOMUNICACIONES',
    description: 'Válvula de alivio se activa antes de llegar al límite de presión de seguridad.',
  },
  {
    id: 'TK-8930',
    title: 'Inspección de Equipos de Elevación',
    location: 'Bodega Central G-1, Muelle 4',
    source: 'System',
    urgente: false,
    status: 'Inicio',
    technician: 'Yo',
    company: 'BANCO FORMOSA',
    description: 'Inspección anual del elevador de carga industrial.',
  },
  {
    id: 'TK-8845',
    title: 'Sustitución de Filtros de Aire',
    location: 'Planta Industrial SE-Toledo',
    source: 'System',
    urgente: false,
    status: 'Finalizado',
    technician: 'Jorge L.',
    company: 'IRU NET',
    description: 'Mantenimiento programado de filtros de aire en zona de empaque.',
    closureDetails: 'Se reemplazaron todos los filtros G4 y F7 de la manejadora.',
    subcase: 'Filtros Colmatados',
    timeFinished: '10:45 AM',
    timeElapsedSeconds: 1840,
    closurePhotoUri: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=500&auto=format&fit=crop&q=60',
  },
  {
    id: 'TK-8840',
    title: 'Reparación Fuga Hidráulica',
    location: 'Planta Industrial SE-Toledo, Sector A-4',
    source: 'System',
    urgente: false,
    status: 'Finalizado',
    technician: 'Elena R.',
    company: 'BANCO FORMOSA',
    description: 'Fuga de aceite hidráulico en prensa de extrusión.',
    closureDetails: 'Se sustituyó la manguera de alta presión y se rellenó el nivel de aceite.',
    subcase: 'Manguera Rota',
    timeFinished: '12:15 PM',
    timeElapsedSeconds: 3250,
    closurePhotoUri: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=500&auto=format&fit=crop&q=60',
  }
];

const techniciansList = ['Carlos M.', 'Elena R.', 'Jorge L.', 'Mateo S.', 'Yo'];

const CompanyTag = ({ company }: { company: string }) => (
  <View style={styles.companyTagRow}>
    <MaterialIcons name="business" size={14} color="#6554C0" />
    <Text style={[styles.badge, styles.badgeCompany]}>{company}</Text>
  </View>
);

export default function App() {
  const { width } = useWindowDimensions();
  const isDesktop = width > 768;

  // --- Global App States ---
  const [role, setRole] = useState<'select' | 'admin' | 'tecnico'>('select');
  const [cases, setCases] = useState<Case[]>(initialCases);
  const [notifications, setNotifications] = useState<number>(2);

  // --- Navigation Tabs States ---
  const [adminTab, setAdminTab] = useState<'dashboard' | 'estados'>('dashboard');
  const [tecnicoTab, setTecnicoTab] = useState<'agenda' | 'ejecucion'>('agenda');

  // --- Admin Screens States ---
  const [selectedCaseForAssign, setSelectedCaseForAssign] = useState<Case | null>(null);
  const [assignModalVisible, setAssignModalVisible] = useState<boolean>(false);
  const [newCaseModalVisible, setNewCaseModalVisible] = useState<boolean>(false);
  const [newCaseForm, setNewCaseForm] = useState({ title: '', location: '', description: '', urgente: false });

  // --- Technician Screens States ---
  const [activeCaseId, setActiveCaseId] = useState<string>('TK-9155');
  const [securityChecklist, setSecurityChecklist] = useState({
    epp: false,
    logging: false,
    report: false,
  });

  // --- Stopwatch States ---
  const [timerActive, setTimerActive] = useState<boolean>(false);
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const [timerCaseId, setTimerCaseId] = useState<string | null>(null);

  // --- Form Closure States ---
  const [closurePhase, setClosurePhase] = useState<'start' | 'active' | 'form'>('start');
  const [closureForm, setClosureForm] = useState({ tipo: '', subcaso: '', detalles: '' });
  const [photoUploading, setPhotoUploading] = useState<boolean>(false);
  const [closurePhoto, setClosurePhoto] = useState<string | null>(null);

  // --- Case Detail Modal (Admin or Technician review) ---
  const [selectedCaseForDetail, setSelectedCaseForDetail] = useState<Case | null>(null);

  // Timer Effect
  useEffect(() => {
    let interval: any = null;
    if (timerActive) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (interval) clearInterval(interval);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [timerActive]);

  // Formatter for Stopwatch
  const formatTime = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Assign Technician Action
  const handleAssignTechnician = (techName: string) => {
    if (!selectedCaseForAssign) return;
    setCases((prevCases) =>
      prevCases.map((c) =>
        c.id === selectedCaseForAssign.id
          ? { ...c, technician: techName, status: 'Inicio' }
          : c
      )
    );
    setAssignModalVisible(false);
    setSelectedCaseForAssign(null);
  };

  // Create New Case Action
  const handleCreateCase = () => {
    if (!newCaseForm.title || !newCaseForm.location) return;
    const newId = `TK-${Math.floor(8000 + Math.random() * 2000)}`;
    const newCaseItem: Case = {
      id: newId,
      title: newCaseForm.title,
      location: newCaseForm.location,
      description: newCaseForm.description || 'Sin descripción detallada.',
      source: 'System',
      urgente: newCaseForm.urgente,
      status: 'Inicio',
      company: 'GT TOLEDO',
    };
    setCases((prev) => [newCaseItem, ...prev]);
    setNewCaseForm({ title: '', location: '', description: '', urgente: false });
    setNewCaseModalVisible(false);
  };

  // Start Job (Technician)
  const handleStartTimer = (caseId: string) => {
    setTimerActive(true);
    setTimerSeconds(0);
    setTimerCaseId(caseId);
    setClosurePhase('active');
    // Update main case status to "En Proceso"
    setCases((prev) =>
      prev.map((c) => (c.id === caseId ? { ...c, status: 'En Proceso' } : c))
    );
  };

  // Stop Job (Technician)
  const handleStopTimer = () => {
    setTimerActive(false);
    setClosurePhase('form');
  };

  // Upload Photo Simulation
  const handleSimulatePhotoUpload = () => {
    setPhotoUploading(true);
    setTimeout(() => {
      setPhotoUploading(false);
      setClosurePhoto(
        'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=500&auto=format&fit=crop&q=60'
      );
    }, 1500);
  };

  // Send Closure Report
  const handleSendClosureReport = () => {
    if (!timerCaseId) return;
    const now = new Date();
    const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    setCases((prev) =>
      prev.map((c) =>
        c.id === timerCaseId
          ? {
              ...c,
              status: 'Finalizado',
              timeFinished: timeString,
              closureDetails: closureForm.detalles || 'Reparación completada con éxito.',
              subcase: closureForm.subcaso || 'General',
              closurePhotoUri: closurePhoto || undefined,
              timeElapsedSeconds: timerSeconds,
            }
          : c
      )
    );

    // Reset values
    setClosurePhase('start');
    setClosureForm({ tipo: '', subcaso: '', detalles: '' });
    setClosurePhoto(null);
    setTimerCaseId(null);
    setTimerSeconds(0);
    // Go back to Agenda
    setTecnicoTab('agenda');
  };

  const getUnassignedCases = () => cases.filter((c) => !c.technician);
  const getAssignedCasesForTech = (tech: string) => cases.filter((c) => c.technician === tech);

  // --- RENDER SCREEN: Selector de Rol ---
  if (role === 'select') {
    return (
      <SafeAreaView style={[styles.selectContainer, { backgroundColor: '#fff8f7' }]}>
        <View style={styles.selectHeader}>
          <MaterialIcons name="engineering" size={64} color="#b5000b" />
          <Text style={styles.selectTitle}>GT TOLEDO</Text>
          <Text style={styles.selectSubtitle}>SISTEMA DE GESTIÓN DE CASOS</Text>
        </View>

        <View style={styles.selectButtonContainer}>
          <TouchableOpacity
            style={styles.selectRoleButton}
            onPress={() => setRole('admin')}
            activeOpacity={0.8}
          >
            <MaterialIcons name="shield" size={36} color="#ffffff" />
            <View style={styles.selectButtonTextContainer}>
              <Text style={styles.selectButtonTitle}>ADMINISTRADOR</Text>
              <Text style={styles.selectButtonDesc}>Gestión de operaciones, mapas e informes</Text>
            </View>
            <MaterialIcons name="chevron-right" size={24} color="#ffffff" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.selectRoleButton, { backgroundColor: '#5f5e5e' }]}
            onPress={() => {
              setRole('tecnico');
              setClosurePhase('start');
            }}
            activeOpacity={0.8}
          >
            <MaterialIcons name="assignment-ind" size={36} color="#ffffff" />
            <View style={styles.selectButtonTextContainer}>
              <Text style={styles.selectButtonTitle}>TÉCNICO DE CAMPO</Text>
              <Text style={styles.selectButtonDesc}>Agenda diaria, cronómetro y reporte de cierre</Text>
            </View>
            <MaterialIcons name="chevron-right" size={24} color="#ffffff" />
          </TouchableOpacity>
        </View>

        <Text style={styles.selectFooter}>GT Toledo Telecomunicaciones v1.0.0 • 2026</Text>
      </SafeAreaView>
    );
  }

  // Common Header Components
  const renderHeader = (title: string, subtitle: string, onBack: () => void) => (
    <View style={styles.appHeader}>
      <View style={styles.headerLeft}>
        <TouchableOpacity style={styles.menuButton} onPress={onBack}>
          <MaterialIcons name="arrow-back" size={24} color="#b5000b" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>{title}</Text>
          <Text style={styles.headerSubtitle}>{subtitle}</Text>
        </View>
      </View>
      <View style={styles.headerRight}>
        <TouchableOpacity style={styles.iconButton} onPress={() => setNotifications(0)}>
          <MaterialIcons name="notifications" size={24} color="#5f5e5e" />
          {notifications > 0 && <View style={styles.notificationBadge} />}
        </TouchableOpacity>
        <Image
          source={{
            uri: role === 'admin'
              ? 'https://lh3.googleusercontent.com/aida-public/AB6AXuBVYO9dYoFy2ikG0vHpIIBgomNkyHQr0ztMHLzz0SMjNyAW7cNQ-XIt0KJhPN4x_hroWKbi-UyEfxdTzuMPcQBKZIgYl2BioohV70ONyE947tsQ_41UMYYTbVdHjzCuK7iJ-XOevJnNS4ZhlsTQknWN7USQDyQDzHcXgSdR8rV-4dwJD_9LEPajmI-omeXKQQCkf8PE1H89OrCYzg07keaafpV_zvfcQK4Es6xKsbL0MsOOaNT9-trRxKlC_yZT380N-payvoFs-4s'
              : 'https://lh3.googleusercontent.com/aida-public/AB6AXuBQOIc2c1w7YGr-F-pWyfjwtD_xFk4BKIZ-xFx_sB3qfwzVfUQubRUabeHDXCioOifHTOHthaAfkJlYOS-5Dnxi-4LrWbSsD8ph8MLV6Iv3hX5Mnaaxn3Td4e3o4voA7NCyQrl5dtpyUgakNQddteDy5x7reoeeXrgEGKIasOwXUaI5Ir_fYHhSNpnJaivqot_qEPyOgWA-UYmzJDhXpzTl_P_CTaiwym7h5cKxBVh527lD4QRiFPEgD7pwBuJ0jyRY1drGS97wn3E',
          }}
          style={styles.profilePic}
        />
      </View>
    </View>
  );

  // --- RENDER: ADMINISTRADOR ---
  if (role === 'admin') {
    const renderSidebar = () => (
      <View style={styles.sidebar}>
        <View style={styles.sidebarHeader}>
          <MaterialIcons name="shield" size={40} color="#b5000b" />
          <Text style={styles.sidebarTitle}>Admin Toledo</Text>
          <Text style={styles.sidebarSubtitle}>OPERATIONS HQ</Text>
        </View>
        <View style={styles.sidebarDivider} />
        <TouchableOpacity
          style={[styles.sidebarItem, adminTab === 'dashboard' && styles.sidebarItemActive]}
          onPress={() => setAdminTab('dashboard')}
        >
          <MaterialIcons
            name="dashboard"
            size={22}
            color={adminTab === 'dashboard' ? '#b5000b' : '#5f5e5e'}
          />
          <Text style={[styles.sidebarItemText, adminTab === 'dashboard' && styles.sidebarItemTextActive]}>
            Control de Casos
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.sidebarItem, adminTab === 'estados' && styles.sidebarItemActive]}
          onPress={() => setAdminTab('estados')}
        >
          <MaterialIcons
            name="view-kanban"
            size={22}
            color={adminTab === 'estados' ? '#b5000b' : '#5f5e5e'}
          />
          <Text style={[styles.sidebarItemText, adminTab === 'estados' && styles.sidebarItemTextActive]}>
            Seguimiento de Estados
          </Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }} />
        <TouchableOpacity style={styles.sidebarLogout} onPress={() => setRole('select')}>
          <MaterialIcons name="logout" size={20} color="#b5000b" />
          <Text style={styles.sidebarLogoutText}>Cambiar de Rol</Text>
        </TouchableOpacity>
      </View>
    );

    return (
      <SafeAreaView style={styles.mainSafeContainer}>
        {renderHeader('GT TOLEDO', 'Admin Dashboard', () => setRole('select'))}
        <View style={{ flex: 1, flexDirection: 'row' }}>
          {isDesktop && renderSidebar()}
          <View style={{ flex: 1, backgroundColor: '#fff8f7' }}>
            {adminTab === 'dashboard' ? (
              <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* Stats Grid */}
                <View style={styles.bentoGrid}>
                  <View style={styles.bentoItem}>
                    <MaterialIcons name="people" size={24} color="#0052cc" />
                    <Text style={styles.bentoNumber}>12</Text>
                    <Text style={styles.bentoLabel}>TÉCNICOS ACTIVOS</Text>
                  </View>
                  <View style={styles.bentoItem}>
                    <MaterialIcons name="pending-actions" size={24} color="#ffab00" />
                    <Text style={styles.bentoNumber}>
                      {cases.filter((c) => c.status === 'En Proceso').length.toString().padStart(2, '0')}
                    </Text>
                    <Text style={styles.bentoLabel}>EN PROCESO</Text>
                  </View>
                  <View style={styles.bentoItem}>
                    <MaterialIcons name="task-alt" size={24} color="#36b37e" />
                    <Text style={styles.bentoNumber}>
                      {cases.filter((c) => c.status === 'Finalizado').length.toString().padStart(2, '0')}
                    </Text>
                    <Text style={styles.bentoLabel}>COMPLETADOS HOY</Text>
                  </View>
                  <View style={[styles.bentoItem, { borderLeftWidth: 4, borderLeftColor: '#b5000b' }]}>
                    <MaterialIcons name="speed" size={24} color="#b5000b" />
                    <Text style={[styles.bentoNumber, { color: '#b5000b' }]}>22m</Text>
                    <Text style={styles.bentoLabel}>RESPUESTA MEDIA</Text>
                  </View>
                </View>

                {/* Main Dashboard Layout */}
                <View style={styles.adminMainLayout}>
                  {/* Left Column: Incoming Cases */}
                  <View style={styles.adminColumnLeft}>
                    <View style={styles.sectionHeader}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <MaterialIcons name="assignment-late" size={22} color="#b5000b" />
                        <Text style={styles.sectionTitle}>Casos Entrantes</Text>
                      </View>
                      <TouchableOpacity
                        style={styles.addButton}
                        onPress={() => setNewCaseModalVisible(true)}
                      >
                        <MaterialIcons name="add" size={18} color="#ffffff" />
                        <Text style={styles.addButtonText}>NUEVO CASO</Text>
                      </TouchableOpacity>
                    </View>

                    {getUnassignedCases().length === 0 ? (
                      <View style={styles.emptyContainer}>
                        <MaterialIcons name="check-circle" size={48} color="#36b37e" />
                        <Text style={styles.emptyText}>No hay nuevos casos por asignar.</Text>
                      </View>
                    ) : (
                      getUnassignedCases().map((item) => (
                        <View key={item.id} style={styles.industrialCard}>
                          <View style={styles.cardHeader}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                              <Text
                                style={[
                                  styles.badge,
                                  item.source === 'Email' ? styles.badgeBlue : styles.badgeGreen,
                                ]}
                              >
                                {item.source}
                              </Text>
                              {item.urgente && (
                                <Text style={[styles.badge, styles.badgeRed]}>URGENTE</Text>
                              )}
                            </View>
                            <Text style={styles.cardTicketId}>{item.id}</Text>
                          </View>
                          <Text style={styles.cardTitle}>{item.title}</Text>
                          <CompanyTag company={item.company} />
                          <Text style={styles.cardDescription}>{item.description}</Text>
                          <View style={styles.cardMeta}>
                            <MaterialIcons name="location-on" size={16} color="#5f5e5e" />
                            <Text style={styles.cardMetaText}>{item.location}</Text>
                          </View>
                          <TouchableOpacity
                            style={styles.cardActionButton}
                            onPress={() => {
                              setSelectedCaseForAssign(item);
                              setAssignModalVisible(true);
                            }}
                          >
                            <Text style={styles.cardActionButtonText}>ASIGNAR TÉCNICO</Text>
                            <MaterialIcons name="engineering" size={16} color="#ffffff" />
                          </TouchableOpacity>
                        </View>
                      ))
                    )}
                  </View>

                  {/* Right Column: Interactive Map & Upload Plan */}
                  <View style={styles.adminColumnRight}>
                    <Text style={styles.sectionTitle}>Ubicación y Logística (Toledo)</Text>

                    {/* Styled Vector Map Placeholder */}
                    <View style={styles.mapContainer}>
                      <Image
                        source={{
                          uri: 'https://lh3.googleusercontent.com/aida-public/AB6AXuD1CRj-zBO-HA-b_o3vTmzHzku1O5yBT-bvWmyINiCxdDLoWJ5C3cZIxBCP-qjoSqbVV5p8-m8jxLXzciOyRFwVkJZtm4D90aR_UwmCPcJVbr9xX6IFBI-ikgkkXmOcjwzf62D__7WEXObksvrG8F4GuBeGdhLbmjuQ7Y8p9A_9ZPJPiKMlhhbiiyOFWnp-0fJJMqRDNRcA4fucFhm10uCOT22q5F7BPj8SCwCq9lypWw62Jml9EjmqXc3ecPbCAaYN71L4oSQk7vI',
                        }}
                        style={styles.mapImage}
                      />
                      {/* Pulsating hotspot overlay markers */}
                      <View style={[styles.mapMarker, { top: '35%', left: '40%' }]}>
                        <View style={styles.mapMarkerRing} />
                        <View style={styles.mapMarkerDot} />
                      </View>
                      <View
                        style={[
                          styles.mapMarker,
                          { top: '65%', left: '70%', backgroundColor: '#0052cc' },
                        ]}
                      >
                        <View style={[styles.mapMarkerRing, { borderColor: '#0052cc' }]} />
                        <View style={[styles.mapMarkerDot, { backgroundColor: '#0052cc' }]} />
                      </View>

                      <View style={styles.mapControls}>
                        <TouchableOpacity style={styles.mapCtrlBtn}>
                          <MaterialIcons name="zoom-in" size={20} color="#5f5e5e" />
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.mapCtrlBtn}>
                          <MaterialIcons name="zoom-out" size={20} color="#5f5e5e" />
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.mapCtrlBtn}>
                          <MaterialIcons name="layers" size={20} color="#5f5e5e" />
                        </TouchableOpacity>
                      </View>
                    </View>

                    {/* Upload Blueprint Card */}
                    <View style={[styles.industrialCard, { marginTop: 16, backgroundColor: '#ffffff' }]}>
                      <Text style={styles.cardTitle}>Cargar Plano de Planta</Text>
                      <TouchableOpacity style={styles.uploadBox} activeOpacity={0.7}>
                        <MaterialIcons name="cloud-upload" size={32} color="#5f5e5e" />
                        <Text style={styles.uploadText}>Seleccionar archivo PDF o DWG</Text>
                      </TouchableOpacity>
                      <View style={styles.recentFiles}>
                        <Text style={styles.recentFilesLabel}>Recientes:</Text>
                        <View style={{ flexDirection: 'row', gap: 6 }}>
                          <View style={styles.recentFileTag}>
                            <Text style={styles.recentFileText}>PLANO_S04.PDF</Text>
                          </View>
                          <View style={styles.recentFileTag}>
                            <Text style={styles.recentFileText}>PLAN_E12.DWG</Text>
                          </View>
                        </View>
                      </View>
                    </View>
                  </View>
                </View>
              </ScrollView>
            ) : (
              /* TAB: ESTADOS (KANBAN) */
              <View style={{ flex: 1 }}>
                <Text style={[styles.sectionTitle, { marginHorizontal: 16, marginTop: 16 }]}>
                  Seguimiento de Estados
                </Text>
                <View style={styles.kanbanLayout}>
                  {/* Inicio Column */}
                  <View style={styles.kanbanColumn}>
                    <View style={styles.kanbanColHeader}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <View style={[styles.statusDot, { backgroundColor: '#0052cc' }]} />
                        <Text style={styles.kanbanColTitle}>INICIO</Text>
                      </View>
                      <Text style={styles.kanbanCount}>
                        {cases.filter((c) => c.status === 'Inicio' && c.technician).length}
                      </Text>
                    </View>
                    <ScrollView style={styles.kanbanCardList}>
                      {cases
                        .filter((c) => c.status === 'Inicio' && c.technician)
                        .map((c) => (
                          <TouchableOpacity
                            key={c.id}
                            style={styles.kanbanCard}
                            onPress={() => setSelectedCaseForDetail(c)}
                          >
                            <View style={styles.cardHeader}>
                              <Text style={[styles.badge, styles.badgeBlue]}>RECEIVED</Text>
                              <Text style={styles.kanbanCardId}>{c.id}</Text>
                            </View>
                            <Text style={styles.kanbanCardTitle}>{c.title}</Text>
                            <CompanyTag company={c.company} />
                            <Text style={styles.kanbanCardMeta}>
                              Asignado a: <Text style={{ fontWeight: 'bold' }}>{c.technician}</Text>
                            </Text>
                          </TouchableOpacity>
                        ))}
                    </ScrollView>
                  </View>

                  {/* En Proceso Column */}
                  <View style={styles.kanbanColumn}>
                    <View style={styles.kanbanColHeader}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <View style={[styles.statusDot, { backgroundColor: '#ffab00' }]} />
                        <Text style={styles.kanbanColTitle}>EN PROCESO</Text>
                      </View>
                      <Text style={styles.kanbanCount}>
                        {cases.filter((c) => c.status === 'En Proceso').length}
                      </Text>
                    </View>
                    <ScrollView style={styles.kanbanCardList}>
                      {cases
                        .filter((c) => c.status === 'En Proceso')
                        .map((c) => (
                          <TouchableOpacity
                            key={c.id}
                            style={styles.kanbanCard}
                            onPress={() => setSelectedCaseForDetail(c)}
                          >
                            <View style={styles.cardHeader}>
                              <Text style={[styles.badge, styles.badgeAmber]}>IN PROCESS</Text>
                              <Text style={styles.kanbanCardId}>{c.id}</Text>
                            </View>
                            <Text style={styles.kanbanCardTitle}>{c.title}</Text>
                            <CompanyTag company={c.company} />
                            <View style={styles.progressBarBg}>
                              <View style={[styles.progressBarFill, { width: '65%' }]} />
                            </View>
                            <Text style={styles.kanbanCardMeta}>
                              Técnico: <Text style={{ fontWeight: 'bold' }}>{c.technician}</Text>
                            </Text>
                          </TouchableOpacity>
                        ))}
                    </ScrollView>
                  </View>

                  {/* Finalizado Column */}
                  <View style={styles.kanbanColumn}>
                    <View style={styles.kanbanColHeader}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <View style={[styles.statusDot, { backgroundColor: '#36b37e' }]} />
                        <Text style={styles.kanbanColTitle}>FINALIZADO</Text>
                      </View>
                      <Text style={styles.kanbanCount}>
                        {cases.filter((c) => c.status === 'Finalizado').length}
                      </Text>
                    </View>
                    <ScrollView style={styles.kanbanCardList}>
                      {cases
                        .filter((c) => c.status === 'Finalizado')
                        .map((c) => (
                          <TouchableOpacity
                            key={c.id}
                            style={styles.kanbanCard}
                            onPress={() => setSelectedCaseForDetail(c)}
                          >
                            <View style={styles.cardHeader}>
                              <Text style={[styles.badge, styles.badgeGreen]}>FINISHED</Text>
                              <Text style={styles.kanbanCardId}>{c.id}</Text>
                            </View>
                            <Text style={styles.kanbanCardTitle}>{c.title}</Text>
                            <CompanyTag company={c.company} />
                            <Text style={styles.kanbanCardMeta}>
                              Completado por: <Text style={{ fontWeight: 'bold' }}>{c.technician}</Text>
                            </Text>
                            <TouchableOpacity
                              style={styles.viewDetailBtn}
                              onPress={() => setSelectedCaseForDetail(c)}
                            >
                              <Text style={styles.viewDetailBtnText}>Ver Reporte de Cierre</Text>
                            </TouchableOpacity>
                          </TouchableOpacity>
                        ))}
                    </ScrollView>
                  </View>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Mobile Tab Bar for Admin */}
        {!isDesktop && (
          <View style={styles.mobileTabBar}>
            <TouchableOpacity
              style={styles.mobileTabItem}
              onPress={() => setAdminTab('dashboard')}
            >
              <MaterialIcons
                name="dashboard"
                size={24}
                color={adminTab === 'dashboard' ? '#b5000b' : '#5f5e5e'}
              />
              <Text
                style={[
                  styles.mobileTabText,
                  adminTab === 'dashboard' && styles.mobileTabTextActive,
                ]}
              >
                Dashboard
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.mobileTabItem}
              onPress={() => setAdminTab('estados')}
            >
              <MaterialIcons
                name="view-kanban"
                size={24}
                color={adminTab === 'estados' ? '#b5000b' : '#5f5e5e'}
              />
              <Text
                style={[
                  styles.mobileTabText,
                  adminTab === 'estados' && styles.mobileTabTextActive,
                ]}
              >
                Estados
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.mobileTabItem} onPress={() => setRole('select')}>
              <MaterialIcons name="cached" size={24} color="#5f5e5e" />
              <Text style={styles.mobileTabText}>Roles</Text>
            </TouchableOpacity>
          </View>
        )}
      </SafeAreaView>
    );
  }

  // --- RENDER: TÉCNICO DE CAMPO ---
  if (role === 'tecnico') {
    const activeCase = cases.find((c) => c.id === activeCaseId) || cases[0];

    return (
      <SafeAreaView style={styles.mainSafeContainer}>
        {renderHeader('MI AGENDA', 'GT Toledo Técnico', () => setRole('select'))}

        <View style={{ flex: 1, backgroundColor: '#fff8f7' }}>
          {tecnicoTab === 'agenda' ? (
            <ScrollView contentContainerStyle={styles.scrollContent}>
              <View style={styles.technicianWelcome}>
                <Text style={styles.techWelcomeTitle}>Casos Asignados</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <MaterialIcons name="calendar-today" size={16} color="#5f5e5e" />
                  <Text style={styles.techWelcomeDate}>
                    Hoy — {getAssignedCasesForTech('Yo').length} tareas
                  </Text>
                </View>
              </View>

              {/* Stats Bar */}
              <View style={styles.statsRow}>
                <View style={styles.statsRowItem}>
                  <Text style={styles.statsRowNumber}>
                    {getAssignedCasesForTech('Yo').filter((c) => c.urgente).length.toString().padStart(2, '0')}
                  </Text>
                  <Text style={styles.statsRowLabel}>Urgentes</Text>
                </View>
                <View style={styles.statsRowItem}>
                  <Text style={styles.statsRowNumber}>
                    {
                      getAssignedCasesForTech('Yo').filter((c) => c.status === 'Inicio').length.toString()
                        .padStart(2, '0')
                    }
                  </Text>
                  <Text style={styles.statsRowLabel}>Asignados</Text>
                </View>
                <View style={styles.statsRowItem}>
                  <Text style={styles.statsRowNumber}>
                    {
                      getAssignedCasesForTech('Yo').filter((c) => c.status === 'En Proceso').length.toString()
                        .padStart(2, '0')
                    }
                  </Text>
                  <Text style={styles.statsRowLabel}>En Proceso</Text>
                </View>
                <View style={styles.statsRowItem}>
                  <Text style={styles.statsRowNumber}>
                    {
                      getAssignedCasesForTech('Yo').filter((c) => c.status === 'Finalizado').length.toString()
                        .padStart(2, '0')
                    }
                  </Text>
                  <Text style={styles.statsRowLabel}>Cerrados</Text>
                </View>
              </View>

              {/* Cases List */}
              <View style={{ marginTop: 16 }}>
                {getAssignedCasesForTech('Yo').length === 0 ? (
                  <View style={styles.emptyContainer}>
                    <MaterialIcons name="assignment-turned-in" size={48} color="#36b37e" />
                    <Text style={styles.emptyText}>No tienes tareas asignadas para hoy.</Text>
                  </View>
                ) : (
                  getAssignedCasesForTech('Yo').map((item) => (
                    <View
                      key={item.id}
                      style={[
                        styles.industrialCard,
                        item.urgente && { borderColor: '#b5000b', borderWidth: 2 },
                      ]}
                    >
                      <View style={styles.cardHeader}>
                        <Text
                          style={[
                            styles.badge,
                            item.status === 'Inicio'
                              ? styles.badgeBlue
                              : item.status === 'En Proceso'
                              ? styles.badgeAmber
                              : styles.badgeGreen,
                          ]}
                        >
                          {item.status}
                        </Text>
                        <Text style={styles.cardTicketId}>{item.id}</Text>
                      </View>
                      <Text style={styles.cardTitle}>{item.title}</Text>
                      <CompanyTag company={item.company} />
                      <View style={[styles.cardMeta, { marginBottom: 16 }]}>
                        <MaterialIcons name="location-on" size={16} color="#5f5e5e" />
                        <Text style={styles.cardMetaText}>{item.location}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        <TouchableOpacity
                          style={[styles.actionButtonSecondary, { flex: 1 }]}
                          onPress={() => {
                            setActiveCaseId(item.id);
                            setTecnicoTab('ejecucion');
                          }}
                        >
                          <Text style={styles.actionButtonSecondaryText}>
                            {item.status === 'Finalizado'
                              ? 'Ver Detalles'
                              : item.status === 'En Proceso'
                              ? 'Continuar Arreglo'
                              : 'Iniciar Arreglo'}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.actionButtonMap}>
                          <MaterialIcons name="map" size={20} color="#b5000b" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))
                )}
              </View>

              {/* Safety Protocol Checklist */}
              <View style={styles.safetyBox}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <MaterialIcons name="security" size={24} color="#b5000b" />
                  <Text style={styles.safetyBoxTitle}>Protocolo de Seguridad</Text>
                </View>
                <TouchableOpacity
                  style={styles.safetyCheckRow}
                  onPress={() => setSecurityChecklist((p) => ({ ...p, epp: !p.epp }))}
                >
                  <MaterialIcons
                    name={securityChecklist.epp ? 'check-box' : 'check-box-outline-blank'}
                    size={22}
                    color="#b5000b"
                  />
                  <Text style={styles.safetyCheckText}>
                    Uso obligatorio de EPP en todas las instalaciones.
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.safetyCheckRow}
                  onPress={() => setSecurityChecklist((p) => ({ ...p, logging: !p.logging }))}
                >
                  <MaterialIcons
                    name={securityChecklist.logging ? 'check-box' : 'check-box-outline-blank'}
                    size={22}
                    color="#b5000b"
                  />
                  <Text style={styles.safetyCheckText}>
                    Registrar hora de entrada y salida en la aplicación.
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.safetyCheckRow}
                  onPress={() => setSecurityChecklist((p) => ({ ...p, report: !p.report }))}
                >
                  <MaterialIcons
                    name={securityChecklist.report ? 'check-box' : 'check-box-outline-blank'}
                    size={22}
                    color="#b5000b"
                  />
                  <Text style={styles.safetyCheckText}>
                    Reportar cualquier incidente de seguridad de inmediato.
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          ) : (
            /* TAB: EJECUCIÓN */
            <ScrollView contentContainerStyle={styles.scrollContent}>
              {/* Active Ticket Header */}
              <View style={styles.activeCaseHeader}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginBottom: 8 }}>
                  <Text
                    style={[
                      styles.badge,
                      activeCase.status === 'Inicio'
                        ? styles.badgeBlue
                        : activeCase.status === 'En Proceso'
                        ? styles.badgeAmber
                        : styles.badgeGreen,
                    ]}
                  >
                    {activeCase.status}
                  </Text>
                  <Text style={styles.cardTicketId}>{activeCase.id}</Text>
                </View>
                <Text style={styles.activeCaseTitle}>{activeCase.title}</Text>
                <CompanyTag company={activeCase.company} />
                <Text style={styles.activeCaseDesc}>{activeCase.location}</Text>
              </View>

              {/* Destination Map Section */}
              <View style={styles.destinationMapContainer}>
                <Image
                  source={{
                    uri: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDZOHra0K4ctdU7z0R49zk3r0lm-ShSeUTg4GE9tFRGu3m3T73RrQsMkzeWiBze-yVrwn9hkDDlJrdxUPmHva_ejLw0U0tSs41acRB2Xh85tmFquNfIrI3yrobCI3-lHGmC6WF-IQ1vuQadenWy2BR1l5WwXnWSe4e08sVUBhWNGk0RR2z37t1jLj_qaBy8TKIXMjSxRui0mnDWzeUIQgATAeRBXvA3GV9TZfLD9BZzwqwqp2bX3Ge_7U1xCafxWN6Hfm4GGW0-GEo',
                  }}
                  style={styles.mapImage}
                />
                <View style={styles.mapOverlay}>
                  <View style={styles.mapCtrlRow}>
                    <TouchableOpacity style={styles.mapCtrlRound}>
                      <MaterialIcons name="layers" size={20} color="#2a1714" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.mapCtrlRound}>
                      <MaterialIcons name="my-location" size={20} color="#2a1714" />
                    </TouchableOpacity>
                  </View>
                  <View style={styles.pinWrapper}>
                    <View style={styles.pinBubble}>
                      <Text style={styles.pinBubbleText}>DESTINO</Text>
                    </View>
                    <MaterialIcons name="location-on" size={32} color="#b5000b" />
                  </View>
                  <View style={styles.mapMetaBottom}>
                    <Text style={styles.mapMetaBottomText}>Distancia: 500m / Tiempo: 2 min</Text>
                  </View>
                </View>
              </View>

              {/* Execution Action Flow */}
              {activeCase.status === 'Finalizado' ? (
                <View style={styles.completedReportBox}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                    <MaterialIcons name="check-circle" size={24} color="#36b37e" />
                    <Text style={styles.completedReportTitle}>REPORTE DE TRABAJO COMPLETADO</Text>
                  </View>
                  <Text style={styles.reportDetailLabel}>Categoría / Subcaso:</Text>
                  <Text style={styles.reportDetailText}>{activeCase.subcase || 'General'}</Text>

                  <Text style={styles.reportDetailLabel}>Detalles del Cierre:</Text>
                  <Text style={styles.reportDetailText}>
                    {activeCase.closureDetails || 'Ninguno especificado.'}
                  </Text>

                  {activeCase.timeElapsedSeconds && (
                    <>
                      <Text style={styles.reportDetailLabel}>Tiempo Registrado:</Text>
                      <Text style={styles.reportDetailText}>
                        {formatTime(activeCase.timeElapsedSeconds)}
                      </Text>
                    </>
                  )}

                  {activeCase.closurePhotoUri && (
                    <View style={{ marginTop: 12 }}>
                      <Text style={styles.reportDetailLabel}>Foto de Comprobación:</Text>
                      <Image
                        source={{ uri: activeCase.closurePhotoUri }}
                        style={styles.completedReportPhoto}
                      />
                    </View>
                  )}
                </View>
              ) : (
                <View style={styles.flowContainer}>
                  {closurePhase === 'start' && (
                    <TouchableOpacity
                      style={styles.bigActionButton}
                      onPress={() => handleStartTimer(activeCase.id)}
                      activeOpacity={0.8}
                    >
                      <MaterialIcons name="play-arrow" size={28} color="#ffffff" />
                      <Text style={styles.bigActionButtonText}>INICIAR ARREGLO</Text>
                    </TouchableOpacity>
                  )}

                  {closurePhase === 'active' && (
                    <View style={styles.stopwatchContainer}>
                      <View style={styles.timerCard}>
                        <Text style={styles.timerTitle}>TIEMPO TRANSCURRIDO</Text>
                        <Text style={styles.timerDisplay}>{formatTime(timerSeconds)}</Text>
                      </View>
                      <TouchableOpacity
                        style={[styles.bigActionButton, { backgroundColor: '#5f5e5e' }]}
                        onPress={handleStopTimer}
                        activeOpacity={0.8}
                      >
                        <MaterialIcons name="stop" size={28} color="#ffffff" />
                        <Text style={styles.bigActionButtonText}>FINALIZAR TRABAJO</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {closurePhase === 'form' && (
                    <View style={styles.closureReportForm}>
                      <View style={styles.closureFormHeader}>
                        <MaterialIcons name="assignment-turned-in" size={24} color="#b5000b" />
                        <Text style={styles.closureFormTitle}>REPORTE DE CIERRE</Text>
                      </View>

                      <View style={styles.formGroup}>
                        <Text style={styles.formLabel}>Tipo de caso</Text>
                        <TextInput
                          style={styles.formInput}
                          placeholder="Ej. Correctivo, Preventivo, Instalación"
                          value={closureForm.tipo}
                          onChangeText={(t) => setClosureForm((p) => ({ ...p, tipo: t }))}
                        />
                      </View>

                      <View style={styles.formGroup}>
                        <Text style={styles.formLabel}>Subcaso</Text>
                        <TextInput
                          style={styles.formInput}
                          placeholder="Ej. Falla en Rodamiento, Fuga Presión"
                          value={closureForm.subcaso}
                          onChangeText={(t) => setClosureForm((p) => ({ ...p, subcaso: t }))}
                        />
                      </View>

                      <View style={styles.formGroup}>
                        <Text style={styles.formLabel}>Detalles del Trabajo</Text>
                        <TextInput
                          style={[styles.formInput, { height: 100, textAlignVertical: 'top' }]}
                          placeholder="Describa la solución técnica implementada..."
                          multiline
                          numberOfLines={4}
                          value={closureForm.detalles}
                          onChangeText={(t) => setClosureForm((p) => ({ ...p, detalles: t }))}
                        />
                      </View>

                      <View style={styles.formGroup}>
                        <Text style={styles.formLabel}>Documentación Visual</Text>
                        {photoUploading ? (
                          <View style={styles.cameraBox}>
                            <ActivityIndicator size="small" color="#b5000b" />
                            <Text style={styles.cameraText}>Cargando imagen...</Text>
                          </View>
                        ) : closurePhoto ? (
                          <View style={styles.cameraPhotoPreviewContainer}>
                            <Image source={{ uri: closurePhoto }} style={styles.cameraPhotoPreview} />
                            <TouchableOpacity
                              style={styles.retakeBtn}
                              onPress={() => setClosurePhoto(null)}
                            >
                              <MaterialIcons name="close" size={20} color="#ffffff" />
                            </TouchableOpacity>
                          </View>
                        ) : (
                          <TouchableOpacity style={styles.cameraBox} onPress={handleSimulatePhotoUpload}>
                            <MaterialIcons name="add-a-photo" size={36} color="#5f5e5e" />
                            <Text style={styles.cameraText}>Subir Foto de Comprobación</Text>
                          </TouchableOpacity>
                        )}
                      </View>

                      <TouchableOpacity
                        style={styles.submitReportButton}
                        onPress={handleSendClosureReport}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.submitReportText}>ENVIAR REPORTE</Text>
                        <MaterialIcons name="send" size={20} color="#ffffff" />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}
            </ScrollView>
          )}
        </View>

        {/* Mobile Tab Bar for Technician */}
        <View style={styles.mobileTabBar}>
          <TouchableOpacity
            style={styles.mobileTabItem}
            onPress={() => setTecnicoTab('agenda')}
          >
            <MaterialIcons
              name="assignment"
              size={24}
              color={tecnicoTab === 'agenda' ? '#b5000b' : '#5f5e5e'}
            />
            <Text
              style={[
                styles.mobileTabText,
                tecnicoTab === 'agenda' && styles.mobileTabTextActive,
              ]}
            >
              Mi Agenda
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.mobileTabItem}
            onPress={() => setTecnicoTab('ejecucion')}
          >
            <MaterialIcons
              name="build"
              size={24}
              color={tecnicoTab === 'ejecucion' ? '#b5000b' : '#5f5e5e'}
            />
            <Text
              style={[
                styles.mobileTabText,
                tecnicoTab === 'ejecucion' && styles.mobileTabTextActive,
              ]}
            >
              Ejecución
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.mobileTabItem} onPress={() => setRole('select')}>
            <MaterialIcons name="cached" size={24} color="#5f5e5e" />
            <Text style={styles.mobileTabText}>Roles</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return null;
}

// --- MODALS AND HELPER POPUPS RENDERED IN ROOT IF NEEDED ---

// --- STYLES SYSTEM ---
const styles = StyleSheet.create({
  // Selector de Rol Styles
  selectContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  selectHeader: {
    alignItems: 'center',
    marginBottom: 48,
  },
  selectTitle: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 36,
    color: '#b5000b',
    letterSpacing: -1,
    marginTop: 12,
  },
  selectSubtitle: {
    fontFamily: 'IBMPlexSans-SemiBold',
    fontSize: 14,
    color: '#2a1714',
    letterSpacing: 1.5,
    marginTop: 4,
    opacity: 0.8,
  },
  selectButtonContainer: {
    width: '100%',
    maxWidth: 400,
    gap: 16,
  },
  selectRoleButton: {
    backgroundColor: '#b5000b',
    paddingVertical: 20,
    paddingHorizontal: 24,
    borderRadius: 4,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1a1a1a',
  },
  selectButtonTextContainer: {
    flex: 1,
    marginLeft: 16,
  },
  selectButtonTitle: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 16,
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  selectButtonDesc: {
    fontFamily: 'IBMPlexSans-Regular',
    fontSize: 12,
    color: '#ffe9e6',
    marginTop: 2,
    opacity: 0.9,
  },
  selectFooter: {
    fontFamily: 'IBMPlexSans-Regular',
    fontSize: 12,
    color: '#5f5e5e',
    position: 'absolute',
    bottom: 24,
  },

  // Main Safe Containers
  mainSafeContainer: {
    flex: 1,
    backgroundColor: '#fff8f7',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },

  // App Bar Header Styles
  appHeader: {
    height: 64,
    backgroundColor: '#fff8f7',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(26, 26, 26, 0.1)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuButton: {
    padding: 6,
  },
  headerTitle: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 20,
    color: '#b5000b',
    textTransform: 'uppercase',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontFamily: 'IBMPlexSans-Regular',
    fontSize: 12,
    color: '#5f5e5e',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  iconButton: {
    position: 'relative',
    padding: 6,
  },
  notificationBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#b5000b',
  },
  profilePic: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(26, 26, 26, 0.2)',
  },

  // Desktop Navigation Drawer (Sidebar) Styles
  sidebar: {
    width: 260,
    backgroundColor: '#fff8f7',
    borderRightWidth: 1,
    borderRightColor: 'rgba(26, 26, 26, 0.1)',
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  sidebarHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  sidebarTitle: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 18,
    color: '#b5000b',
    marginTop: 8,
  },
  sidebarSubtitle: {
    fontFamily: 'IBMPlexSans-SemiBold',
    fontSize: 10,
    color: '#5f5e5e',
    letterSpacing: 1,
    marginTop: 2,
  },
  sidebarDivider: {
    height: 1,
    backgroundColor: 'rgba(26, 26, 26, 0.1)',
    marginBottom: 20,
  },
  sidebarItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 4,
    marginBottom: 8,
  },
  sidebarItemActive: {
    backgroundColor: '#ffe9e6',
  },
  sidebarItemText: {
    fontFamily: 'IBMPlexSans-SemiBold',
    fontSize: 14,
    color: '#5f5e5e',
  },
  sidebarItemTextActive: {
    color: '#b5000b',
  },
  sidebarLogout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  sidebarLogoutText: {
    fontFamily: 'IBMPlexSans-SemiBold',
    fontSize: 14,
    color: '#b5000b',
  },

  // Bento Statistics Grid
  bentoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  bentoItem: {
    flex: 1,
    minWidth: 140,
    backgroundColor: '#F2F2F2',
    borderWidth: 1,
    borderColor: 'rgba(26, 26, 26, 0.1)',
    borderRadius: 4,
    padding: 16,
  },
  bentoNumber: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 28,
    color: '#2a1714',
    marginVertical: 4,
  },
  bentoLabel: {
    fontFamily: 'IBMPlexSans-SemiBold',
    fontSize: 10,
    color: '#5f5e5e',
    letterSpacing: 0.5,
  },

  // Layout Columns
  adminMainLayout: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
  },
  adminColumnLeft: {
    flex: 2,
    minWidth: 320,
  },
  adminColumnRight: {
    flex: 1,
    minWidth: 300,
  },

  // Section Headers
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 20,
    color: '#2a1714',
    marginBottom: 16,
  },
  addButton: {
    backgroundColor: '#b5000b',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addButtonText: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 11,
    color: '#ffffff',
    letterSpacing: 0.5,
  },

  // Industrial Cards
  industrialCard: {
    backgroundColor: '#F2F2F2',
    borderWidth: 1,
    borderColor: 'rgba(26, 26, 26, 0.1)',
    borderRadius: 4,
    padding: 16,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badge: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 2,
    color: '#ffffff',
    textTransform: 'uppercase',
  },
  badgeBlue: {
    backgroundColor: '#0052cc',
  },
  badgeGreen: {
    backgroundColor: '#36b37e',
  },
  badgeAmber: {
    backgroundColor: '#ffab00',
    color: '#2a1714',
  },
  badgeRed: {
    backgroundColor: '#b5000b',
  },
  badgeCompany: {
    backgroundColor: '#6554C0',
    fontSize: 11,
    letterSpacing: 0.5,
  },
  companyTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  cardTicketId: {
    fontFamily: 'IBMPlexSans-SemiBold',
    fontSize: 12,
    color: '#5f5e5e',
  },
  cardTitle: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 16,
    color: '#2a1714',
    marginBottom: 6,
  },
  cardDescription: {
    fontFamily: 'IBMPlexSans-Regular',
    fontSize: 14,
    color: '#2a1714',
    opacity: 0.8,
    marginBottom: 12,
  },
  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardMetaText: {
    fontFamily: 'IBMPlexSans-Regular',
    fontSize: 13,
    color: '#5f5e5e',
  },
  cardActionButton: {
    backgroundColor: '#b5000b',
    height: 40,
    borderRadius: 4,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
  },
  cardActionButtonText: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 12,
    color: '#ffffff',
    letterSpacing: 0.5,
  },

  // Map Container
  mapContainer: {
    height: 250,
    backgroundColor: '#e5e9ec',
    borderRadius: 4,
    position: 'relative',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(26, 26, 26, 0.1)',
  },
  mapImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  mapOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapMarker: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#b5000b',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapMarkerRing: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#b5000b',
    opacity: 0.6,
  },
  mapMarkerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ffffff',
  },
  mapControls: {
    position: 'absolute',
    top: 12,
    right: 12,
    gap: 8,
  },
  mapCtrlBtn: {
    width: 36,
    height: 36,
    backgroundColor: '#ffffff',
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000000',
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 2,
  },

  // Destination Map layout inside Technician Execution view
  destinationMapContainer: {
    height: 200,
    borderRadius: 4,
    position: 'relative',
    overflow: 'hidden',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(26, 26, 26, 0.15)',
  },
  mapCtrlRow: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    gap: 8,
  },
  mapCtrlRound: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  pinWrapper: {
    alignItems: 'center',
  },
  pinBubble: {
    backgroundColor: '#ffffff',
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#b5000b',
    marginBottom: -2,
  },
  pinBubbleText: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 10,
    color: '#b5000b',
  },
  mapMetaBottom: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: '#ffffff',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: 'rgba(26, 26, 26, 0.1)',
  },
  mapMetaBottomText: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 10,
    color: '#2a1714',
  },

  // Upload planbox
  uploadBox: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#936e69',
    borderRadius: 4,
    paddingVertical: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  uploadText: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 12,
    color: '#5f5e5e',
    textTransform: 'uppercase',
    marginTop: 8,
  },
  recentFiles: {
    marginTop: 12,
  },
  recentFilesLabel: {
    fontFamily: 'IBMPlexSans-SemiBold',
    fontSize: 11,
    color: '#5f5e5e',
    marginBottom: 6,
  },
  recentFileTag: {
    backgroundColor: 'rgba(26, 26, 26, 0.05)',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 2,
  },
  recentFileText: {
    fontFamily: 'IBMPlexSans-SemiBold',
    fontSize: 10,
    color: '#5f5e5e',
  },

  // Kanban (Estados) Column Layout
  kanbanLayout: {
    flex: 1,
    flexDirection: 'row',
    padding: 16,
    gap: 16,
  },
  kanbanColumn: {
    flex: 1,
    backgroundColor: 'rgba(26, 26, 26, 0.02)',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(26, 26, 26, 0.05)',
  },
  kanbanColHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'rgba(26, 26, 26, 0.08)',
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  kanbanColTitle: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 12,
    color: '#2a1714',
    letterSpacing: 0.5,
  },
  kanbanCount: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 11,
    color: '#5f5e5e',
    backgroundColor: 'rgba(26, 26, 26, 0.08)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 2,
  },
  kanbanCardList: {
    flex: 1,
    padding: 8,
  },
  kanbanCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(26, 26, 26, 0.1)',
    borderRadius: 4,
    padding: 12,
    marginBottom: 10,
  },
  kanbanCardId: {
    fontFamily: 'IBMPlexSans-SemiBold',
    fontSize: 10,
    color: '#5f5e5e',
  },
  kanbanCardTitle: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 14,
    color: '#2a1714',
    marginVertical: 6,
    lineHeight: 18,
  },
  kanbanCardMeta: {
    fontFamily: 'IBMPlexSans-Regular',
    fontSize: 11,
    color: '#5f5e5e',
    marginTop: 4,
  },
  progressBarBg: {
    height: 4,
    backgroundColor: 'rgba(26, 26, 26, 0.1)',
    borderRadius: 2,
    marginTop: 8,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#b5000b',
    borderRadius: 2,
  },
  viewDetailBtn: {
    backgroundColor: '#ffe9e6',
    borderRadius: 2,
    paddingVertical: 6,
    alignItems: 'center',
    marginTop: 10,
  },
  viewDetailBtnText: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 10,
    color: '#b5000b',
  },

  // Technician Agenda & Execution Welcome Box
  technicianWelcome: {
    marginBottom: 16,
  },
  techWelcomeTitle: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 24,
    color: '#2a1714',
    marginBottom: 4,
  },
  techWelcomeDate: {
    fontFamily: 'IBMPlexSans-Regular',
    fontSize: 14,
    color: '#5f5e5e',
  },

  // Stats Row
  statsRow: {
    flexDirection: 'row',
    backgroundColor: '#F2F2F2',
    borderWidth: 1,
    borderColor: 'rgba(26, 26, 26, 0.1)',
    borderRadius: 4,
    paddingVertical: 12,
    marginBottom: 16,
  },
  statsRowItem: {
    flex: 1,
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: 'rgba(26, 26, 26, 0.08)',
  },
  statsRowNumber: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 20,
    color: '#2a1714',
  },
  statsRowLabel: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 9,
    color: '#5f5e5e',
    textTransform: 'uppercase',
    marginTop: 2,
  },

  // Safety checklist section
  safetyBox: {
    backgroundColor: '#ffe9e6',
    borderWidth: 1,
    borderColor: '#936e69',
    borderRadius: 4,
    padding: 16,
    marginTop: 16,
  },
  safetyBoxTitle: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 16,
    color: '#2a1714',
  },
  safetyCheckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  safetyCheckText: {
    fontFamily: 'IBMPlexSans-Regular',
    fontSize: 13,
    color: '#2a1714',
    flex: 1,
  },

  // Execution Active layout
  activeCaseHeader: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(26, 26, 26, 0.1)',
    borderRadius: 4,
    padding: 16,
    marginBottom: 16,
  },
  activeCaseTitle: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 18,
    color: '#2a1714',
    marginVertical: 4,
  },
  activeCaseDesc: {
    fontFamily: 'IBMPlexSans-Regular',
    fontSize: 14,
    color: '#5f5e5e',
  },

  // Buttons inside card
  actionButtonSecondary: {
    borderWidth: 1,
    borderColor: '#b5000b',
    height: 48,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionButtonSecondaryText: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 12,
    color: '#b5000b',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  actionButtonMap: {
    width: 48,
    height: 48,
    borderWidth: 1,
    borderColor: '#b5000b',
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Big Action buttons
  bigActionButton: {
    backgroundColor: '#b5000b',
    height: 56,
    borderRadius: 4,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#1a1a1a',
  },
  bigActionButtonText: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 16,
    color: '#ffffff',
    letterSpacing: 0.5,
  },

  // Stopwatch panel
  stopwatchContainer: {
    gap: 16,
  },
  timerCard: {
    backgroundColor: '#ffe9e6',
    borderWidth: 2,
    borderColor: 'rgba(181, 0, 11, 0.2)',
    borderRadius: 4,
    paddingVertical: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerTitle: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 11,
    color: '#5f5e5e',
    letterSpacing: 1,
    marginBottom: 4,
  },
  timerDisplay: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 44,
    color: '#b5000b',
  },

  // Closure form
  closureReportForm: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(26, 26, 26, 0.1)',
    borderRadius: 4,
    padding: 16,
    marginTop: 8,
  },
  closureFormHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(26, 26, 26, 0.1)',
  },
  closureFormTitle: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 16,
    color: '#b5000b',
  },
  formGroup: {
    marginBottom: 16,
  },
  formLabel: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 11,
    color: '#5f5e5e',
    textTransform: 'uppercase',
    marginBottom: 6,
    marginLeft: 2,
  },
  formInput: {
    backgroundColor: '#F2F2F2',
    borderWidth: 1,
    borderColor: 'rgba(26, 26, 26, 0.15)',
    borderRadius: 4,
    paddingHorizontal: 12,
    height: 44,
    fontFamily: 'IBMPlexSans-Regular',
    fontSize: 14,
    color: '#2a1714',
  },
  cameraBox: {
    height: 90,
    backgroundColor: '#ffe9e6',
    borderWidth: 1,
    borderColor: '#936e69',
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    borderStyle: 'dashed',
  },
  cameraText: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 11,
    color: '#5f5e5e',
    marginTop: 4,
  },
  cameraPhotoPreviewContainer: {
    position: 'relative',
    height: 120,
    borderRadius: 4,
    overflow: 'hidden',
  },
  cameraPhotoPreview: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  retakeBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.5)',
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitReportButton: {
    backgroundColor: '#36b37e',
    height: 48,
    borderRadius: 4,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  submitReportText: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 14,
    color: '#ffffff',
    letterSpacing: 0.5,
  },

  // Completed Report
  completedReportBox: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#36b37e',
    borderRadius: 4,
    padding: 16,
  },
  completedReportTitle: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 12,
    color: '#36b37e',
    letterSpacing: 0.5,
  },
  reportDetailLabel: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 10,
    color: '#5f5e5e',
    textTransform: 'uppercase',
    marginTop: 10,
  },
  reportDetailText: {
    fontFamily: 'IBMPlexSans-Regular',
    fontSize: 14,
    color: '#2a1714',
    marginTop: 2,
  },
  completedReportPhoto: {
    width: '100%',
    height: 150,
    borderRadius: 4,
    resizeMode: 'cover',
    marginTop: 8,
  },

  // Empty placeholder states
  emptyContainer: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(26, 26, 26, 0.1)',
  },
  emptyText: {
    fontFamily: 'IBMPlexSans-Regular',
    fontSize: 14,
    color: '#5f5e5e',
    marginTop: 8,
  },

  // Mobile Tab Bar Styles
  mobileTabBar: {
    height: 64,
    backgroundColor: '#fff8f7',
    borderTopWidth: 1,
    borderTopColor: 'rgba(26, 26, 26, 0.1)',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  mobileTabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileTabText: {
    fontFamily: 'IBMPlexSans-Bold',
    fontSize: 10,
    color: '#5f5e5e',
    marginTop: 2,
  },
  mobileTabTextActive: {
    color: '#b5000b',
  },
  flowContainer: {
    gap: 16,
    marginTop: 12,
  },
});
