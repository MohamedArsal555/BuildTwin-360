import { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  LabelList,
  ComposedChart,
} from 'recharts';
import { useAuthStore } from '@/context/authStore';
import { ROLES, normalizeRole } from '@/constants/roles';
import { ROLE_DASHBOARDS_DATA } from '../components/RoleDashboardsData';
import { useDirectorDashboardData } from '../hooks/useDirectorDashboardData';
import { useSiteEngineerDashboardData } from '../hooks/useSiteEngineerDashboardData';
import { useProcurementDashboardData } from '../hooks/useProcurementDashboardData';
import { useQualityDashboardData } from '../hooks/useQualityDashboardData';
import { useSystemAdminDashboardData } from '../hooks/useSystemAdminDashboardData';
import { useProjectManagerDashboardData } from '../hooks/useProjectManagerDashboardData';
import { useSiteSupervisorDashboardData } from '../hooks/useSiteSupervisorDashboardData';
import { useCostCoordinatorDashboardData } from '../hooks/useCostCoordinatorDashboardData';
import { useAuditorDashboardData } from '../hooks/useAuditorDashboardData';
import { useDataAnalystDashboardData } from '../hooks/useDataAnalystDashboardData';

// 10 Completely Unique Color Themes & Chart Configurations for each of the 10 domain role dashboards
const ROLE_THEMES = {
  [ROLES.DIRECTOR]: {
    donut: ['#8b5cf6', '#a855f7', '#c084fc', '#d8b4fe', '#e9d5ff'],
    workload: { completed: '#8b5cf6', remaining: '#c084fc', overdue: '#e9d5ff' },
    primary: '#8b5cf6',
    secondary: '#38bdf8',
    composedBar: '#6366f1',
    composedLine: '#4f46e5',
    badgeBg: 'bg-purple-50 text-purple-700 border-purple-200',
    tabActive: 'bg-purple-600 text-white',
    cardOrder: ['card1', 'card2', 'card3', 'card4', 'card5', 'card6'],
    chartStyle: { card1: 'AREA_GRADIENT', card2: 'DONUT', card3: 'DUAL_BAR', card4: 'STACKED_HORIZONTAL_BAR', card6: 'COMPOSED_BAR_LINE' },
    titles: {
      card1: 'Portfolio Cumulative Trend',
      card2: 'Cost Breakdown Donut',
      card3: 'Monthly Performance Target',
      card4: 'Workload - Project Sites & Packages',
      card5: 'Cost Breakdown Summary Table',
      card6: 'Actual vs. Planned Resources (Trade Allocation)',
    },
  },
  [ROLES.PROJECT_MANAGER]: {
    donut: ['#10b981', '#34d399', '#6ee7b7', '#a7f3d0', '#d1fae5'],
    workload: { completed: '#10b981', remaining: '#34d399', overdue: '#6ee7b7' },
    primary: '#10b981',
    secondary: '#06b6d4',
    composedBar: '#0d9488',
    composedLine: '#047857',
    badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    tabActive: 'bg-emerald-600 text-white',
    cardOrder: ['card2', 'card6', 'card4', 'card1', 'card3', 'card5'],
    chartStyle: { card1: 'DUAL_LINE_DOTS', card2: 'SOLID_PIE', card3: 'ROUNDED_BAR', card4: 'GROUPED_VERTICAL_BAR', card6: 'STEP_LINE' },
    titles: {
      card1: 'Schedule Variance & Milestone Drift',
      card2: 'Category Distribution Pie',
      card3: 'Task Velocity & Deliverables',
      card4: 'Site Workload & Task Status',
      card5: 'Operational Breakdown Table',
      card6: 'Milestone Completion Step Graph',
    },
  },
  [ROLES.SITE_ENGINEER]: {
    donut: ['#f59e0b', '#fbbf24', '#fcd34d', '#fef08a', '#ffedd5'],
    workload: { completed: '#ea580c', remaining: '#f97316', overdue: '#fb923c' },
    primary: '#f59e0b',
    secondary: '#ea580c',
    composedBar: '#d97706',
    composedLine: '#b45309',
    badgeBg: 'bg-amber-50 text-amber-800 border-amber-200',
    tabActive: 'bg-amber-600 text-white',
    cardOrder: ['card3', 'card1', 'card5', 'card6', 'card2', 'card4'],
    chartStyle: { card1: 'STACKED_COLUMN_BAR', card2: 'HALF_GAUGE_PIE', card3: 'AREA_SMOOTH', card4: 'GROUPED_VERTICAL_BAR', card6: 'COMPOSED_DUAL_AXIS' },
    titles: {
      card1: 'Structural Pour Progress by Zone',
      card2: 'Material Mix Share Gauge',
      card3: 'Daily Pour Rate vs Target Curve',
      card4: 'Floor Slab & Workload Breakdown',
      card5: 'Structural Cost Breakdown Table',
      card6: 'Gang Output vs Concrete Delivery Flow',
    },
  },
  [ROLES.SITE_SUPERVISOR]: {
    donut: ['#e11d48', '#f43f5e', '#fb7185', '#fda4af', '#fecdd3'],
    workload: { completed: '#e11d48', remaining: '#f43f5e', overdue: '#fb7185' },
    primary: '#e11d48',
    secondary: '#f43f5e',
    composedBar: '#be123c',
    composedLine: '#9f1239',
    badgeBg: 'bg-rose-50 text-rose-700 border-rose-200',
    tabActive: 'bg-rose-600 text-white',
    cardOrder: ['card4', 'card5', 'card1', 'card2', 'card6', 'card3'],
    chartStyle: { card1: 'GROUPED_COLUMN_BAR', card2: 'DONUT', card3: 'ROUNDED_BAR', card4: 'GROUPED_VERTICAL_BAR', card6: 'COMPOSED_BAR_LINE' },
    titles: {
      card1: 'Gang Daily Output vs Shift Capacity',
      card2: 'Labor Trade Allocation (Masons/Steel)',
      card3: 'Shift Labor Hours per Zone',
      card4: 'Zone Execution Progress',
      card5: 'Shift Output Breakdown Table',
      card6: 'Shift Labor Attendance vs Targets',
    },
  },
  [ROLES.PROCUREMENT_STORE]: {
    donut: ['#2563eb', '#3b82f6', '#60a5fa', '#93c5fd', '#bfdbfe'],
    workload: { completed: '#1d4ed8', remaining: '#3b82f6', overdue: '#60a5fa' },
    primary: '#2563eb',
    secondary: '#3b82f6',
    composedBar: '#1e40af',
    composedLine: '#1e3a8a',
    badgeBg: 'bg-blue-50 text-blue-700 border-blue-200',
    tabActive: 'bg-blue-600 text-white',
    cardOrder: ['card5', 'card3', 'card6', 'card1', 'card4', 'card2'],
    chartStyle: { card1: 'AREA_STEEP', card2: 'DONUT', card3: 'ROUNDED_BAR', card4: 'AREA_FLOW', card6: 'LINE_BIG_DOTS' },
    titles: {
      card1: 'Material Inward vs Consumption Flow',
      card2: 'Inventory Category Share',
      card3: 'Material Stock Reorder Levels',
      card4: 'Supplier PO Delivery Performance',
      card5: 'Procurement Summary Table',
      card6: 'Fleet & Truck Delivery Movement',
    },
  },
  [ROLES.COST_COORDINATOR]: {
    donut: ['#b45309', '#d97706', '#f59e0b', '#fbbf24', '#fef3c7'],
    workload: { completed: '#b45309', remaining: '#d97706', overdue: '#f59e0b' },
    primary: '#d97706',
    secondary: '#b45309',
    composedBar: '#78350f',
    composedLine: '#451a03',
    badgeBg: 'bg-amber-100 text-amber-900 border-amber-300',
    tabActive: 'bg-amber-700 text-white',
    cardOrder: ['card6', 'card4', 'card2', 'card5', 'card1', 'card3'],
    chartStyle: { card1: 'SPLINE_LINE_DUAL', card2: 'SOLID_PIE', card3: 'DUAL_BAR', card4: 'STACKED_HORIZONTAL_BAR', card6: 'COMPOSED_AREA_LINE' },
    titles: {
      card1: 'Cumulative Budget vs Actual Cost',
      card2: 'Budget Head Distribution',
      card3: 'RA Bills Claimed vs Certified',
      card4: 'Subcontractor Cost Variance',
      card5: 'Cost Head Summary Table',
      card6: 'Cash Flow & Payment Velocity',
    },
  },
  [ROLES.QUALITY_ENGINEER]: {
    donut: ['#d946ef', '#ec4899', '#f472b6', '#fbcfe8', '#fce7f3'],
    workload: { completed: '#c026d3', remaining: '#d946ef', overdue: '#f472b6' },
    primary: '#d946ef',
    secondary: '#ec4899',
    composedBar: '#a21caf',
    composedLine: '#86198f',
    badgeBg: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
    tabActive: 'bg-fuchsia-600 text-white',
    cardOrder: ['card2', 'card1', 'card5', 'card6', 'card4', 'card3'],
    chartStyle: { card1: 'STACKED_COLUMN_BAR', card2: 'DONUT', card3: 'CURVED_LINE_DOTS', card4: 'GROUPED_VERTICAL_BAR', card6: 'COMPOSED_BAR_LINE' },
    titles: {
      card1: 'Inspections Passed vs Failed by Zone',
      card2: 'Defect Category Breakdown',
      card3: 'Cube Strength Test Results (7d vs 28d)',
      card4: 'NCR Resolution Cycle Time',
      card5: 'Quality Clearance Table',
      card6: 'Inspection Density vs Defect Rate',
    },
  },
  [ROLES.DATA_ANALYST]: {
    donut: ['#06b6d4', '#14b8a6', '#2dd4bf', '#5eead4', '#ccfbf1'],
    workload: { completed: '#0e7490', remaining: '#06b6d4', overdue: '#67e8f9' },
    primary: '#06b6d4',
    secondary: '#14b8a6',
    composedBar: '#155e75',
    composedLine: '#164e63',
    badgeBg: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    tabActive: 'bg-cyan-600 text-white',
    cardOrder: ['card6', 'card3', 'card1', 'card2', 'card4', 'card5'],
    chartStyle: { card1: 'DUAL_AREA_SMOOTH', card2: 'HALF_GAUGE_PIE', card3: 'DUAL_LINE', card4: 'AREA_FLOW', card6: 'COMPOSED_AREA_LINE' },
    titles: {
      card1: 'SPI & CPI Performance Index Curves',
      card2: 'Project Health Meter (PHI)',
      card3: 'Delay Risk Score (DRS) & Date Drift',
      card4: 'Data Pipeline Throughput',
      card5: 'Pipeline & Model Validation Table',
      card6: 'Predictive Slippage Model',
    },
  },
  [ROLES.SYSTEM_ADMIN]: {
    donut: ['#334155', '#475569', '#64748b', '#94a3b8', '#cbd5e1'],
    workload: { completed: '#1e293b', remaining: '#475569', overdue: '#94a3b8' },
    primary: '#475569',
    secondary: '#64748b',
    composedBar: '#0f172a',
    composedLine: '#020617',
    badgeBg: 'bg-slate-100 text-slate-800 border-slate-300',
    tabActive: 'bg-slate-800 text-white',
    cardOrder: ['card4', 'card6', 'card2', 'card3', 'card1', 'card5'],
    chartStyle: { card1: 'AREA_GRADIENT', card2: 'SOLID_PIE', card3: 'ROUNDED_BAR', card4: 'GROUPED_VERTICAL_BAR', card6: 'STEP_LINE' },
    titles: {
      card1: 'API Latency & Server CPU Load Curve',
      card2: 'System Resource Allocation',
      card3: 'Active User Sessions by Role',
      card4: 'Audit Log Processing Throughput',
      card5: 'System Health Summary Table',
      card6: 'Database Query Response Uptime',
    },
  },
  [ROLES.AUDITOR]: {
    donut: ['#10b981', '#34d399', '#6ee7b7', '#a7f3d0', '#d1fae5'],
    workload: { completed: '#10b981', remaining: '#34d399', overdue: '#a7f3d0' },
    primary: '#10b981',
    secondary: '#34d399',
    composedBar: '#34d399',
    composedLine: '#059669',
    badgeBg: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    tabActive: 'bg-emerald-500 text-white',
    cardOrder: ['card5', 'card1', 'card4', 'card6', 'card2', 'card3'],
    chartStyle: { card1: 'STEP_LINE', card2: 'DONUT', card3: 'DUAL_BAR', card4: 'STACKED_HORIZONTAL_BAR', card6: 'COMPOSED_BAR_LINE' },
    titles: {
      card1: 'Audit Trail & Baseline Lock History',
      card2: 'Audit Evidence Coverage Donut',
      card3: 'Audit Event Verification Count',
      card4: 'Verified vs Pending Audit Records',
      card5: 'Audit Log Summary Table',
      card6: 'Auditor Review Output vs Capacity',
    },
  },
};

// Aliases for Role mappings
ROLE_THEMES[ROLES.ADMIN] = ROLE_THEMES[ROLES.SYSTEM_ADMIN];
ROLE_THEMES[ROLES.QUANTITY_COST_COORDINATOR] = ROLE_THEMES[ROLES.COST_COORDINATOR];

// Full 10 Role Dynamic Data Specifications matching template layout (Clean without $ symbols)
const ROLE_DATA_SPEC = {
  [ROLES.DIRECTOR]: {
    completionRate: '64.5%',
    eac: '12.8M',
    utilBudget: '78.7%',
    spent: '9.8M',
    total: '12.5M',
    costBreakdown: {
      donut: [
        { name: 'Civil Works', value: 34.2 },
        { name: 'MEP Services', value: 24.8 },
        { name: 'Finishing & Joinery', value: 18.5 },
        { name: 'Structural Steel', value: 12.5 },
        { name: 'Infrastructure', value: 10.0 },
      ],
      table: [
        { category: 'Civil Works', amount: '4.27M', color: 'bg-purple-50 text-slate-800' },
        { category: 'MEP Services', amount: '3.10M', color: 'bg-purple-100/70 text-slate-800' },
        { category: 'Finishing & Joinery', amount: '2.31M', color: 'bg-purple-200/70 text-slate-800' },
        { category: 'Structural Steel', amount: '1.56M', color: 'bg-purple-300/80 text-slate-900' },
        { category: 'Infrastructure', amount: '1.25M', color: 'bg-purple-600 text-white font-bold' },
      ],
    },
    workload: [
      { project: 'Padur Res.', completed: 210, remaining: 90, overdue: 10 },
      { project: 'OMR Comm.', completed: 180, remaining: 120, overdue: 25 },
      { project: 'ECR Villa', completed: 260, remaining: 35, overdue: 0 },
      { project: 'DT Office', completed: 240, remaining: 50, overdue: 0 },
      { project: 'Airport Ext', completed: 150, remaining: 80, overdue: 45 },
    ],
    budgetVariance: [
      { project: 'Padur Res.', actualBudget: 1250, plannedBudget: 1200 },
      { project: 'OMR Comm.', actualBudget: 980, plannedBudget: 980 },
      { project: 'ECR Villa', actualBudget: 850, plannedBudget: 890 },
      { project: 'DT Office', actualBudget: 1100, plannedBudget: 1050 },
      { project: 'Airport Ext', actualBudget: 1450, plannedBudget: 1200 },
    ],
    resources: [
      { project: 'Padur Res.', plannedResources: 320, actualResources: 345 },
      { project: 'OMR Comm.', plannedResources: 280, actualResources: 290 },
      { project: 'ECR Villa', plannedResources: 180, actualResources: 175 },
      { project: 'DT Office', plannedResources: 250, actualResources: 260 },
      { project: 'Airport Ext', plannedResources: 310, actualResources: 360 },
    ],
  },

  [ROLES.PROJECT_MANAGER]: {
    completionRate: '70.1%',
    eac: '4.2M',
    utilBudget: '65.2%',
    spent: '4.3M',
    total: '6.5M',
    costBreakdown: {
      donut: [
        { name: 'Material', value: 21.13 },
        { name: 'Equipment', value: 20.86 },
        { name: 'Labor', value: 20.63 },
        { name: 'Subcontractors', value: 19.81 },
        { name: 'Foreign Labor', value: 17.57 },
      ],
      table: [
        { category: 'Material', amount: '162K', color: 'bg-emerald-50 text-slate-800' },
        { category: 'Equipment', amount: '160K', color: 'bg-emerald-100/70 text-slate-800' },
        { category: 'Labor', amount: '158K', color: 'bg-emerald-200/70 text-slate-800' },
        { category: 'Subcontractors', amount: '152K', color: 'bg-emerald-300/80 text-slate-900' },
        { category: 'Foreign Labor', amount: '135K', color: 'bg-emerald-600 text-white font-bold' },
      ],
    },
    workload: [
      { project: 'SchoolReno', completed: 220, remaining: 85, overdue: 35 },
      { project: 'WaterLine', completed: 200, remaining: 75, overdue: 30 },
      { project: 'Skyline', completed: 200, remaining: 60, overdue: 0 },
      { project: 'HillVillas', completed: 195, remaining: 55, overdue: 0 },
      { project: 'AirportExt', completed: 190, remaining: 55, overdue: 0 },
    ],
    budgetVariance: [
      { project: 'WaterLine', actualBudget: 638, plannedBudget: 638 },
      { project: 'Riverside', actualBudget: 426, plannedBudget: 548 },
      { project: 'CoastHwy', actualBudget: 521, plannedBudget: 579 },
      { project: 'MallConst', actualBudget: 598, plannedBudget: 558 },
      { project: 'DT_Office', actualBudget: 447, plannedBudget: 496 },
    ],
    resources: [
      { project: 'CoastHwy', plannedResources: 215, actualResources: 270 },
      { project: 'MallConst', plannedResources: 210, actualResources: 255 },
      { project: 'SchoolReno', plannedResources: 285, actualResources: 335 },
      { project: 'Skyline', plannedResources: 160, actualResources: 260 },
      { project: 'WaterLine', plannedResources: 265, actualResources: 305 },
    ],
  },

  [ROLES.SITE_ENGINEER]: {
    completionRate: '70.0%',
    eac: '1.5M',
    utilBudget: '68.0%',
    spent: '1.02M',
    total: '1.5M',
    costBreakdown: {
      donut: [
        { name: 'M30 Concrete', value: 30.0 },
        { name: 'Steel Rebar', value: 25.0 },
        { name: 'Formwork', value: 20.0 },
        { name: 'Masonry Work', value: 15.0 },
        { name: 'Curing & Misc', value: 10.0 },
      ],
      table: [
        { category: 'M30 Concrete', amount: '45K', color: 'bg-amber-50 text-slate-800' },
        { category: 'Steel Rebar', amount: '38K', color: 'bg-amber-100/70 text-slate-800' },
        { category: 'Formwork', amount: '28K', color: 'bg-amber-200/70 text-slate-800' },
        { category: 'Masonry Work', amount: '22K', color: 'bg-amber-300/80 text-slate-900' },
        { category: 'Curing & Misc', amount: '12K', color: 'bg-amber-600 text-white font-bold' },
      ],
    },
    workload: [
      { project: 'GF Slab', completed: 250, remaining: 50, overdue: 0 },
      { project: 'Columns', completed: 280, remaining: 20, overdue: 0 },
      { project: 'Beams', completed: 180, remaining: 60, overdue: 10 },
      { project: 'Masonry', completed: 120, remaining: 140, overdue: 20 },
      { project: 'Plastering', completed: 50, remaining: 210, overdue: 0 },
    ],
    budgetVariance: [
      { project: 'GF Slab', actualBudget: 340, plannedBudget: 320 },
      { project: 'Columns', actualBudget: 280, plannedBudget: 280 },
      { project: 'Beams', actualBudget: 220, plannedBudget: 240 },
      { project: 'Masonry', actualBudget: 180, plannedBudget: 190 },
      { project: 'Plastering', actualBudget: 90, plannedBudget: 100 },
    ],
    resources: [
      { project: 'Concrete', plannedResources: 180, actualResources: 195 },
      { project: 'BarBenders', plannedResources: 160, actualResources: 160 },
      { project: 'Masons', plannedResources: 140, actualResources: 150 },
      { project: 'Helpers', plannedResources: 210, actualResources: 230 },
      { project: 'Carpenters', plannedResources: 120, actualResources: 110 },
    ],
  },

  [ROLES.SITE_SUPERVISOR]: {
    completionRate: '62.0%',
    eac: '800K',
    utilBudget: '60.0%',
    spent: '480K',
    total: '800K',
    costBreakdown: {
      donut: [
        { name: 'Gang A (Concrete)', value: 31.25 },
        { name: 'Gang B (Steel)', value: 29.17 },
        { name: 'Gang C (Masonry)', value: 25.0 },
        { name: 'Gang D (Helpers)', value: 14.58 },
      ],
      table: [
        { category: 'Gang A (Concrete)', amount: '150K', color: 'bg-rose-50 text-slate-800' },
        { category: 'Gang B (Steel)', amount: '140K', color: 'bg-rose-100/70 text-slate-800' },
        { category: 'Gang C (Masonry)', amount: '120K', color: 'bg-rose-200/70 text-slate-800' },
        { category: 'Gang D (Helpers)', amount: '70K', color: 'bg-rose-300/80 text-slate-900' },
      ],
    },
    workload: [
      { project: 'Zone 1 Pour', completed: 210, remaining: 40, overdue: 0 },
      { project: 'Zone 2 Rebar', completed: 190, remaining: 60, overdue: 10 },
      { project: 'Zone 3 Mesh', completed: 150, remaining: 90, overdue: 0 },
      { project: 'Zone 4 Form', completed: 130, remaining: 110, overdue: 15 },
    ],
    budgetVariance: [
      { project: 'Zone 1', actualBudget: 160, plannedBudget: 150 },
      { project: 'Zone 2', actualBudget: 140, plannedBudget: 140 },
      { project: 'Zone 3', actualBudget: 120, plannedBudget: 130 },
      { project: 'Zone 4', actualBudget: 90, plannedBudget: 85 },
    ],
    resources: [
      { project: 'Masons', plannedResources: 140, actualResources: 140 },
      { project: 'BarBenders', plannedResources: 160, actualResources: 160 },
      { project: 'Helpers', plannedResources: 120, actualResources: 125 },
      { project: 'Operators', plannedResources: 80, actualResources: 80 },
    ],
  },

  [ROLES.PROCUREMENT_STORE]: {
    completionRate: '80.0%',
    eac: '2.4M',
    utilBudget: '74.0%',
    spent: '1.77M',
    total: '2.4M',
    costBreakdown: {
      donut: [
        { name: '12mm Steel', value: 32.8 },
        { name: 'RMC Concrete', value: 24.8 },
        { name: 'OPC Cement', value: 23.4 },
        { name: 'Aggregates', value: 15.3 },
        { name: 'Binding Wire', value: 3.7 },
      ],
      table: [
        { category: '12mm Steel', amount: '450K', color: 'bg-blue-50 text-slate-800' },
        { category: 'RMC Concrete', amount: '340K', color: 'bg-blue-100/70 text-slate-800' },
        { category: 'OPC Cement', amount: '320K', color: 'bg-blue-200/70 text-slate-800' },
        { category: 'Aggregates', amount: '210K', color: 'bg-blue-300/80 text-slate-900' },
        { category: 'Binding Wire', amount: '45K', color: 'bg-blue-600 text-white font-bold' },
      ],
    },
    workload: [
      { project: 'PO #401 Steel', completed: 280, remaining: 20, overdue: 0 },
      { project: 'PO #402 RMC', completed: 240, remaining: 50, overdue: 0 },
      { project: 'PO #403 Cement', completed: 210, remaining: 40, overdue: 10 },
      { project: 'PO #404 Sand', completed: 180, remaining: 60, overdue: 0 },
    ],
    budgetVariance: [
      { project: 'PO #401', actualBudget: 460, plannedBudget: 450 },
      { project: 'PO #402', actualBudget: 340, plannedBudget: 350 },
      { project: 'PO #403', actualBudget: 330, plannedBudget: 320 },
      { project: 'PO #404', actualBudget: 210, plannedBudget: 210 },
    ],
    resources: [
      { project: 'Trucks', plannedResources: 180, actualResources: 190 },
      { project: 'StoreStaff', plannedResources: 90, actualResources: 90 },
      { project: 'Forklifts', plannedResources: 110, actualResources: 110 },
    ],
  },

  [ROLES.COST_COORDINATOR]: {
    completionRate: '68.0%',
    eac: '5.0Cr',
    utilBudget: '96.0%',
    spent: '4.8Cr',
    total: '5.0Cr',
    costBreakdown: {
      donut: [
        { name: 'Concrete Head', value: 55.5 },
        { name: 'Steel Head', value: 23.8 },
        { name: 'Formwork Head', value: 12.7 },
        { name: 'Waterproofing', value: 8.0 },
      ],
      table: [
        { category: 'Concrete Head', amount: '3.50L', color: 'bg-amber-50 text-slate-800' },
        { category: 'Steel Head', amount: '1.50L', color: 'bg-amber-100/70 text-slate-800' },
        { category: 'Formwork Head', amount: '80K', color: 'bg-amber-200/70 text-slate-800' },
        { category: 'Waterproofing', amount: '50K', color: 'bg-amber-300/80 text-slate-900' },
      ],
    },
    workload: [
      { project: 'RA Bill #01', completed: 290, remaining: 10, overdue: 0 },
      { project: 'RA Bill #02', completed: 210, remaining: 80, overdue: 0 },
      { project: 'RA Bill #03', completed: 140, remaining: 120, overdue: 25 },
    ],
    budgetVariance: [
      { project: 'RA Bill #01', actualBudget: 350, plannedBudget: 350 },
      { project: 'RA Bill #02', actualBudget: 210, plannedBudget: 195 },
      { project: 'RA Bill #03', actualBudget: 140, plannedBudget: 150 },
    ],
    resources: [
      { project: 'QS Surveyors', plannedResources: 120, actualResources: 120 },
      { project: 'CostAuditors', plannedResources: 80, actualResources: 85 },
    ],
  },

  [ROLES.QUALITY_ENGINEER]: {
    completionRate: '85.0%',
    eac: '1.2M',
    utilBudget: '82.0%',
    spent: '980K',
    total: '1.2M',
    costBreakdown: {
      donut: [
        { name: 'NDT Testing', value: 35.7 },
        { name: 'Cube Testing', value: 28.5 },
        { name: 'Lab Clearance', value: 23.8 },
        { name: 'Rebar Cover', value: 12.0 },
      ],
      table: [
        { category: 'NDT Testing', amount: '25K', color: 'bg-fuchsia-50 text-slate-800' },
        { category: 'Lab Clearance', amount: '20K', color: 'bg-fuchsia-100/70 text-slate-800' },
        { category: 'Cube Testing', amount: '15K', color: 'bg-fuchsia-200/70 text-slate-800' },
        { category: 'Rebar Cover', amount: '10K', color: 'bg-fuchsia-300/80 text-slate-900' },
      ],
    },
    workload: [
      { project: 'PrePour Check', completed: 270, remaining: 30, overdue: 0 },
      { project: 'Rebar Inspection', completed: 250, remaining: 40, overdue: 0 },
      { project: 'Honeycombing', completed: 180, remaining: 60, overdue: 20 },
    ],
    budgetVariance: [
      { project: 'PrePour', actualBudget: 180, plannedBudget: 180 },
      { project: 'Rebar', actualBudget: 150, plannedBudget: 150 },
      { project: 'Honeycombing', actualBudget: 90, plannedBudget: 80 },
    ],
    resources: [
      { project: 'Inspectors', plannedResources: 140, actualResources: 140 },
      { project: 'LabTechs', plannedResources: 90, actualResources: 90 },
    ],
  },

  [ROLES.DATA_ANALYST]: {
    completionRate: '29.2%',
    eac: '31.5M',
    utilBudget: '5.1%',
    spent: '1.6M',
    total: '31.5M',
    costBreakdown: {
      donut: [
        { name: 'Budget Health (On Budget)', value: 35.0 },
        { name: 'Inventory Stock (Sufficient)', value: 25.0 },
        { name: 'Schedule Drift (Delayed)', value: 25.0 },
        { name: 'Quality Defect Rate (NCR SLA)', value: 15.0 },
      ],
      table: [
        { category: 'Composite Health Score (PHI)', amount: '55.0 / 100 (ATTENTION)', color: 'bg-cyan-50 text-slate-800 font-semibold' },
        { category: 'Cost Performance Index (CPI)', amount: '1.07 (Under Budget)', color: 'bg-cyan-100/70 text-slate-800 font-semibold' },
        { category: 'Schedule Performance Index (SPI)', amount: '0.92 (5 Days Delay)', color: 'bg-cyan-200/70 text-slate-800 font-semibold' },
        { category: 'Quality Resolution Rate', amount: '16.7% (1 of 6 Rectified)', color: 'bg-cyan-300/80 text-slate-900 font-semibold' },
        { category: 'Cumulative Earned Value (EV)', amount: '15.61M (EVM Validated)', color: 'bg-cyan-600 text-white font-bold' },
      ],
    },
    workload: [
      { project: 'EVM Metrics', completed: 100 },
      { project: 'S-Curve Rollup', completed: 92 },
      { project: 'Health Scoring', completed: 85 },
      { project: 'Audit Analytics', completed: 96 },
      { project: 'Cost Variance', completed: 98 },
    ],
    budgetVariance: [
      { project: 'W2 - Excavation', actualBudget: 100, plannedBudget: 100 },
      { project: 'W4 - Footing', actualBudget: 102, plannedBudget: 96 },
      { project: 'W6 - Raft Slab', actualBudget: 104, plannedBudget: 93 },
      { project: 'W8 - Col Rebar', actualBudget: 106, plannedBudget: 92 },
      { project: 'W10 - Current', actualBudget: 107, plannedBudget: 92 },
    ],
    strengthTests: [
      { project: 'WBS-CIV-01', actualBudget: 72, plannedBudget: 50 },
      { project: 'ACT-CIV-002', actualBudget: 65, plannedBudget: 50 },
      { project: 'WP-MEP-01', actualBudget: 58, plannedBudget: 50 },
      { project: 'Store Reorder', actualBudget: 38, plannedBudget: 50 },
      { project: 'Overall Site', actualBudget: 55, plannedBudget: 50 },
    ],
    resources: [
      { project: 'M1 - Excavation', plannedResources: 25, actualResources: 25 },
      { project: 'M2 - Raft Pour', plannedResources: 50, actualResources: 45 },
      { project: 'M3 - Floor 1 RCC', plannedResources: 72, actualResources: 29 },
      { project: 'M4 - Podium Slab', plannedResources: 88, actualResources: 48 },
      { project: 'M5 - Superstructure', plannedResources: 100, actualResources: 75 },
    ],
  },

  [ROLES.SYSTEM_ADMIN]: {
    completionRate: '99.9%',
    eac: '500K',
    utilBudget: '45.0%',
    spent: '225K',
    total: '500K',
    costBreakdown: {
      donut: [
        { name: 'Database Cluster', value: 40.0 },
        { name: 'API Server', value: 30.0 },
        { name: 'Batch Worker', value: 20.0 },
        { name: 'Security Audit', value: 10.0 },
      ],
      table: [
        { category: 'Database Cluster', amount: '< 15 ms', color: 'bg-slate-100 text-slate-800' },
        { category: 'API Server', amount: '99.9% Up', color: 'bg-slate-200/70 text-slate-800' },
        { category: 'Batch Worker', amount: 'Passed', color: 'bg-slate-300/70 text-slate-800' },
        { category: 'Security Audit', amount: '0 Violations', color: 'bg-slate-700 text-white font-bold' },
      ],
    },
    workload: [
      { project: 'DB Sync', completed: 300, remaining: 0, overdue: 0 },
      { project: 'Auth Sync', completed: 300, remaining: 0, overdue: 0 },
      { project: 'Audit Batch', completed: 295, remaining: 5, overdue: 0 },
    ],
    budgetVariance: [
      { project: 'Cloud DB', actualBudget: 120, plannedBudget: 120 },
      { project: 'App Server', actualBudget: 105, plannedBudget: 105 },
    ],
    resources: [
      { project: 'CPU Cores', plannedResources: 160, actualResources: 140 },
      { project: 'RAM GB', plannedResources: 250, actualResources: 220 },
    ],
  },

  [ROLES.AUDITOR]: {
    completionRate: '29.2%',
    eac: '31.5M',
    utilBudget: '5.1%',
    spent: '1.6M',
    total: '31.5M',
    costBreakdown: {
      donut: [
        { name: 'Security & Auth Trails', value: 45.0 },
        { name: 'Commercial Budget Lock', value: 25.0 },
        { name: 'WBS Physical Verification', value: 18.0 },
        { name: 'Quality & NCR Clearance', value: 12.0 },
      ],
      table: [
        { category: 'Security & Auth Audit Trails', amount: '210 Records (100% Immutable)', color: 'bg-emerald-50 text-slate-800 font-semibold' },
        { category: 'Master Baseline Budget Lock', amount: '31.5M Approved & Locked', color: 'bg-emerald-100/70 text-slate-800 font-semibold' },
        { category: 'WBS Physical Quantity Tracking', amount: '7 Activities Verified', color: 'bg-emerald-200/70 text-slate-800 font-semibold' },
        { category: 'Quality NCR & Defect SLA Register', amount: '2 Issues Audited (1 NCR, 1 Snag)', color: 'bg-emerald-300/80 text-slate-900 font-semibold' },
        { category: 'Committed Cost & Voucher Audit', amount: '1.6M Cleared (5.1%)', color: 'bg-emerald-600 text-white font-bold' },
      ],
    },
    workload: [
      { project: 'Access Logs', completed: 180, remaining: 25, overdue: 5 },
      { project: 'User RBAC', completed: 15, remaining: 4, overdue: 1 },
      { project: 'Cost & POs', completed: 12, remaining: 3, overdue: 1 },
      { project: 'WBS Activities', completed: 5, remaining: 2, overdue: 2 },
      { project: 'Quality & NCR', completed: 1, remaining: 1, overdue: 1 },
    ],
    budgetVariance: [
      { project: 'Security & Auth', actualBudget: 96, plannedBudget: 100 },
      { project: 'RBAC Governance', actualBudget: 95, plannedBudget: 100 },
      { project: 'Baseline Cost Lock', actualBudget: 100, plannedBudget: 100 },
      { project: 'WBS Qty Tracking', actualBudget: 88, plannedBudget: 100 },
      { project: 'Quality & NCR SLA', actualBudget: 85, plannedBudget: 100 },
    ],
    resources: [
      { project: 'Security Audit', plannedResources: 100, actualResources: 110 },
      { project: 'Site DPR Records', plannedResources: 25, actualResources: 28 },
      { project: 'Financial Vouchers', plannedResources: 15, actualResources: 16 },
      { project: 'Quality & Safety', plannedResources: 10, actualResources: 10 },
      { project: 'Procurement Gate', plannedResources: 12, actualResources: 11 },
    ],
  },
};

ROLE_DATA_SPEC[ROLES.ADMIN] = ROLE_DATA_SPEC[ROLES.SYSTEM_ADMIN];
ROLE_DATA_SPEC[ROLES.QUANTITY_COST_COORDINATOR] = ROLE_DATA_SPEC[ROLES.COST_COORDINATOR];

// Custom Label for Pie Chart Slices matching screenshot
const renderCustomizedPieLabel = ({ cx, cy, midAngle, outerRadius, percent }) => {
  const RADIAN = Math.PI / 180;
  const radius = outerRadius + 12;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  return (
    <text
      x={x}
      y={y}
      fill="#475569"
      textAnchor={x > cx ? 'start' : 'end'}
      dominantBaseline="central"
      fontSize={9}
      fontWeight={700}
    >
      {`${(percent * 100).toFixed(1)}%`}
    </text>
  );
};

// Clean, modern light tooltip style (eliminates the dark black block / cursor glitch)
const TOOLTIP_STYLE = {
  backgroundColor: '#ffffff',
  borderRadius: '8px',
  color: '#0f172a',
  fontSize: '11px',
  fontWeight: '600',
  border: '1px solid #e2e8f0',
  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
  padding: '6px 10px',
};

// Dynamic Filter Transformer function
function getFilteredData(baseSpec, baseKpis, filter) {
  if (filter === 'All') {
    return { roleSpec: baseSpec, kpis: baseKpis };
  }

  if (filter === 'In Progress') {
    return {
      roleSpec: {
        ...baseSpec,
        completionRate: '68.5%',
        utilBudget: '62.4%',
        workload: baseSpec.workload.map((item) => ({
          ...item,
          completed: Math.round(item.completed * 0.6),
          remaining: item.remaining + 25,
          overdue: 0,
        })),
        budgetVariance: baseSpec.budgetVariance.map((b) => ({
          ...b,
          actualBudget: Math.round(b.plannedBudget * 0.96),
        })),
      },
      kpis: baseKpis.map((kpi) => ({
        ...kpi,
        subtext: kpi.subtext ? `${kpi.subtext} • Active` : 'In Progress Focus',
      })),
    };
  }

  if (filter === 'Pending') {
    return {
      roleSpec: {
        ...baseSpec,
        completionRate: '34.2%',
        utilBudget: '38.1%',
        spent: '1.2M',
        workload: baseSpec.workload.map((item) => ({
          ...item,
          completed: 0,
          remaining: item.remaining,
          overdue: item.overdue > 0 ? item.overdue : 35,
        })),
        budgetVariance: baseSpec.budgetVariance.map((b) => ({
          ...b,
          actualBudget: Math.round(b.plannedBudget * 1.15),
        })),
        resources: baseSpec.resources.map((r) => ({
          ...r,
          actualResources: Math.round(r.plannedResources * 0.8),
        })),
      },
      kpis: baseKpis.map((kpi) => ({
        ...kpi,
        subtext: 'Pending Action / Overdue',
        tone: 'danger',
      })),
    };
  }

  if (filter === 'Completed') {
    return {
      roleSpec: {
        ...baseSpec,
        completionRate: '100%',
        utilBudget: '100%',
        spent: baseSpec.total,
        workload: baseSpec.workload.map((item) => ({
          ...item,
          completed: item.completed + item.remaining + item.overdue,
          remaining: 0,
          overdue: 0,
        })),
        budgetVariance: baseSpec.budgetVariance.map((b) => ({
          ...b,
          actualBudget: b.plannedBudget,
        })),
        resources: baseSpec.resources.map((r) => ({
          ...r,
          actualResources: r.plannedResources,
        })),
      },
      kpis: baseKpis.map((kpi) => ({
        ...kpi,
        value: kpi.value.includes('%') ? '100%' : kpi.value,
        subtext: 'Completed & Verified',
        tone: 'success',
      })),
    };
  }

  return { roleSpec: baseSpec, kpis: baseKpis };
}

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const [statusFilter, setStatusFilter] = useState('All');
  
  // Performance-tuned dynamic role derivation with useMemo
  const userRole = useMemo(() => normalizeRole(user?.roles?.[0]) || ROLES.DIRECTOR, [user?.roles]);

  const rawConfig = useMemo(() => ROLE_DASHBOARDS_DATA[userRole] ?? ROLE_DASHBOARDS_DATA[ROLES.DIRECTOR], [userRole]);
  const rawRoleSpec = useMemo(() => ROLE_DATA_SPEC[userRole] ?? ROLE_DATA_SPEC[ROLES.DIRECTOR], [userRole]);
  const theme = useMemo(() => ROLE_THEMES[userRole] ?? ROLE_THEMES[ROLES.DIRECTOR], [userRole]);

  // Fetch real backend data for Director, Site Engineer, Procurement, Quality & System Admin Dashboards
  const { data: directorLiveData } = useDirectorDashboardData(userRole);
  const { data: siteEngineerLiveData } = useSiteEngineerDashboardData(userRole);
  const { data: procurementLiveData } = useProcurementDashboardData(userRole);
  const { data: qualityLiveData } = useQualityDashboardData(userRole);
  const { data: systemAdminLiveData } = useSystemAdminDashboardData(userRole);
  const { data: projectManagerLiveData } = useProjectManagerDashboardData(userRole);
  const { data: siteSupervisorLiveData } = useSiteSupervisorDashboardData(userRole);
  const { data: costCoordinatorLiveData } = useCostCoordinatorDashboardData(userRole);
  const { data: auditorLiveData } = useAuditorDashboardData(userRole);
  const { data: dataAnalystLiveData } = useDataAnalystDashboardData(userRole);

  const mergedRoleSpec = useMemo(() => {
    if (
      (userRole === ROLES.COST_COORDINATOR || userRole === ROLES.QUANTITY_COST_COORDINATOR) &&
      costCoordinatorLiveData &&
      costCoordinatorLiveData.isLive &&
      costCoordinatorLiveData.completionRate &&
      costCoordinatorLiveData.completionRate !== '0.0%'
    ) {
      return {
        ...rawRoleSpec,
        completionRate: costCoordinatorLiveData.completionRate || rawRoleSpec.completionRate,
        eac: costCoordinatorLiveData.eac && costCoordinatorLiveData.eac !== '0.0M' ? costCoordinatorLiveData.eac : rawRoleSpec.eac,
        utilBudget: costCoordinatorLiveData.utilBudget && costCoordinatorLiveData.utilBudget !== '0.0%' ? costCoordinatorLiveData.utilBudget : rawRoleSpec.utilBudget,
        spent: costCoordinatorLiveData.spent && costCoordinatorLiveData.spent !== '0.0M' ? costCoordinatorLiveData.spent : rawRoleSpec.spent,
        total: costCoordinatorLiveData.total && costCoordinatorLiveData.total !== '0.0M' ? costCoordinatorLiveData.total : rawRoleSpec.total,
        costBreakdown: {
          donut: Array.isArray(costCoordinatorLiveData.costBreakdown?.donut) && costCoordinatorLiveData.costBreakdown.donut.length > 0
            ? costCoordinatorLiveData.costBreakdown.donut
            : rawRoleSpec.costBreakdown.donut,
          table: Array.isArray(costCoordinatorLiveData.costBreakdown?.table) && costCoordinatorLiveData.costBreakdown.table.length > 0
            ? costCoordinatorLiveData.costBreakdown.table
            : rawRoleSpec.costBreakdown.table,
        },
        workload: Array.isArray(costCoordinatorLiveData.workload) && costCoordinatorLiveData.workload.length > 0
          ? costCoordinatorLiveData.workload
          : rawRoleSpec.workload,
        budgetVariance: Array.isArray(costCoordinatorLiveData.budgetVariance) && costCoordinatorLiveData.budgetVariance.length > 0
          ? costCoordinatorLiveData.budgetVariance
          : rawRoleSpec.budgetVariance,
        resources: Array.isArray(costCoordinatorLiveData.resources) && costCoordinatorLiveData.resources.length > 0
          ? costCoordinatorLiveData.resources
          : rawRoleSpec.resources,
      };
    }

    if (
      userRole === ROLES.SITE_SUPERVISOR &&
      siteSupervisorLiveData &&
      siteSupervisorLiveData.isLive &&
      siteSupervisorLiveData.completionRate &&
      siteSupervisorLiveData.completionRate !== '0.0%'
    ) {
      return {
        ...rawRoleSpec,
        completionRate: siteSupervisorLiveData.completionRate || rawRoleSpec.completionRate,
        eac: siteSupervisorLiveData.eac && siteSupervisorLiveData.eac !== '0.0M' ? siteSupervisorLiveData.eac : rawRoleSpec.eac,
        utilBudget: siteSupervisorLiveData.utilBudget && siteSupervisorLiveData.utilBudget !== '0.0%' ? siteSupervisorLiveData.utilBudget : rawRoleSpec.utilBudget,
        spent: siteSupervisorLiveData.spent && siteSupervisorLiveData.spent !== '0.0M' ? siteSupervisorLiveData.spent : rawRoleSpec.spent,
        total: siteSupervisorLiveData.total && siteSupervisorLiveData.total !== '0.0M' ? siteSupervisorLiveData.total : rawRoleSpec.total,
        costBreakdown: {
          donut: Array.isArray(siteSupervisorLiveData.costBreakdown?.donut) && siteSupervisorLiveData.costBreakdown.donut.length > 0
            ? siteSupervisorLiveData.costBreakdown.donut
            : rawRoleSpec.costBreakdown.donut,
          table: Array.isArray(siteSupervisorLiveData.costBreakdown?.table) && siteSupervisorLiveData.costBreakdown.table.length > 0
            ? siteSupervisorLiveData.costBreakdown.table
            : rawRoleSpec.costBreakdown.table,
        },
        workload: Array.isArray(siteSupervisorLiveData.workload) && siteSupervisorLiveData.workload.length > 0
          ? siteSupervisorLiveData.workload
          : rawRoleSpec.workload,
        budgetVariance: Array.isArray(siteSupervisorLiveData.budgetVariance) && siteSupervisorLiveData.budgetVariance.length > 0
          ? siteSupervisorLiveData.budgetVariance
          : rawRoleSpec.budgetVariance,
        resources: Array.isArray(siteSupervisorLiveData.resources) && siteSupervisorLiveData.resources.length > 0
          ? siteSupervisorLiveData.resources
          : rawRoleSpec.resources,
      };
    }

    if (
      userRole === ROLES.PROJECT_MANAGER &&
      projectManagerLiveData &&
      projectManagerLiveData.isLive &&
      projectManagerLiveData.completionRate &&
      projectManagerLiveData.completionRate !== '0.0%'
    ) {
      return {
        ...rawRoleSpec,
        completionRate: projectManagerLiveData.completionRate || rawRoleSpec.completionRate,
        eac: projectManagerLiveData.eac && projectManagerLiveData.eac !== '0.0M' ? projectManagerLiveData.eac : rawRoleSpec.eac,
        utilBudget: projectManagerLiveData.utilBudget && projectManagerLiveData.utilBudget !== '0.0%' ? projectManagerLiveData.utilBudget : rawRoleSpec.utilBudget,
        spent: projectManagerLiveData.spent && projectManagerLiveData.spent !== '0.0M' ? projectManagerLiveData.spent : rawRoleSpec.spent,
        total: projectManagerLiveData.total && projectManagerLiveData.total !== '0.0M' ? projectManagerLiveData.total : rawRoleSpec.total,
        costBreakdown: {
          donut: Array.isArray(projectManagerLiveData.costBreakdown?.donut) && projectManagerLiveData.costBreakdown.donut.length > 0
            ? projectManagerLiveData.costBreakdown.donut
            : rawRoleSpec.costBreakdown.donut,
          table: Array.isArray(projectManagerLiveData.costBreakdown?.table) && projectManagerLiveData.costBreakdown.table.length > 0
            ? projectManagerLiveData.costBreakdown.table
            : rawRoleSpec.costBreakdown.table,
        },
        workload: Array.isArray(projectManagerLiveData.workload) && projectManagerLiveData.workload.length > 0
          ? projectManagerLiveData.workload
          : rawRoleSpec.workload,
        budgetVariance: Array.isArray(projectManagerLiveData.budgetVariance) && projectManagerLiveData.budgetVariance.length > 0
          ? projectManagerLiveData.budgetVariance
          : rawRoleSpec.budgetVariance,
        resources: Array.isArray(projectManagerLiveData.resources) && projectManagerLiveData.resources.length > 0
          ? projectManagerLiveData.resources
          : rawRoleSpec.resources,
      };
    }

    if (
      userRole === ROLES.DIRECTOR &&
      directorLiveData &&
      directorLiveData.isLive &&
      directorLiveData.completionRate &&
      directorLiveData.completionRate !== '0.0%'
    ) {
      return {
        ...rawRoleSpec,
        completionRate: directorLiveData.completionRate || rawRoleSpec.completionRate,
        eac: directorLiveData.eac && directorLiveData.eac !== '0.0M' ? directorLiveData.eac : rawRoleSpec.eac,
        utilBudget: directorLiveData.utilBudget && directorLiveData.utilBudget !== '0.0%' ? directorLiveData.utilBudget : rawRoleSpec.utilBudget,
        spent: directorLiveData.spent && directorLiveData.spent !== '0.0M' ? directorLiveData.spent : rawRoleSpec.spent,
        total: directorLiveData.total && directorLiveData.total !== '0.0M' ? directorLiveData.total : rawRoleSpec.total,
        costBreakdown: {
          donut: Array.isArray(directorLiveData.costBreakdown?.donut) && directorLiveData.costBreakdown.donut.length > 0
            ? directorLiveData.costBreakdown.donut
            : rawRoleSpec.costBreakdown.donut,
          table: Array.isArray(directorLiveData.costBreakdown?.table) && directorLiveData.costBreakdown.table.length > 0
            ? directorLiveData.costBreakdown.table
            : rawRoleSpec.costBreakdown.table,
        },
        workload: Array.isArray(directorLiveData.workload) && directorLiveData.workload.length > 0
          ? directorLiveData.workload
          : rawRoleSpec.workload,
        budgetVariance: Array.isArray(directorLiveData.budgetVariance) && directorLiveData.budgetVariance.length > 0
          ? directorLiveData.budgetVariance
          : rawRoleSpec.budgetVariance,
        resources: Array.isArray(directorLiveData.resources) && directorLiveData.resources.length > 0
          ? directorLiveData.resources
          : rawRoleSpec.resources,
      };
    }

    if (
      userRole === ROLES.SITE_ENGINEER &&
      siteEngineerLiveData &&
      siteEngineerLiveData.isLive &&
      siteEngineerLiveData.completionRate &&
      siteEngineerLiveData.completionRate !== '0.0%'
    ) {
      return {
        ...rawRoleSpec,
        completionRate: siteEngineerLiveData.completionRate || rawRoleSpec.completionRate,
        eac: siteEngineerLiveData.eac && siteEngineerLiveData.eac !== '0.0M' ? siteEngineerLiveData.eac : rawRoleSpec.eac,
        utilBudget: siteEngineerLiveData.utilBudget && siteEngineerLiveData.utilBudget !== '0.0%' ? siteEngineerLiveData.utilBudget : rawRoleSpec.utilBudget,
        spent: siteEngineerLiveData.spent && siteEngineerLiveData.spent !== '0.0M' ? siteEngineerLiveData.spent : rawRoleSpec.spent,
        total: siteEngineerLiveData.total && siteEngineerLiveData.total !== '0.0M' ? siteEngineerLiveData.total : rawRoleSpec.total,
        costBreakdown: {
          donut: Array.isArray(siteEngineerLiveData.costBreakdown?.donut) && siteEngineerLiveData.costBreakdown.donut.length > 0
            ? siteEngineerLiveData.costBreakdown.donut
            : rawRoleSpec.costBreakdown.donut,
          table: Array.isArray(siteEngineerLiveData.costBreakdown?.table) && siteEngineerLiveData.costBreakdown.table.length > 0
            ? siteEngineerLiveData.costBreakdown.table
            : rawRoleSpec.costBreakdown.table,
        },
        workload: Array.isArray(siteEngineerLiveData.workload) && siteEngineerLiveData.workload.length > 0
          ? siteEngineerLiveData.workload
          : rawRoleSpec.workload,
        budgetVariance: Array.isArray(siteEngineerLiveData.budgetVariance) && siteEngineerLiveData.budgetVariance.length > 0
          ? siteEngineerLiveData.budgetVariance
          : rawRoleSpec.budgetVariance,
        pourCurve: Array.isArray(siteEngineerLiveData.pourCurve) && siteEngineerLiveData.pourCurve.length > 0
          ? siteEngineerLiveData.pourCurve
          : rawRoleSpec.pourCurve,
        resources: Array.isArray(siteEngineerLiveData.resources) && siteEngineerLiveData.resources.length > 0
          ? siteEngineerLiveData.resources
          : rawRoleSpec.resources,
      };
    }

    if (
      userRole === ROLES.PROCUREMENT_STORE &&
      procurementLiveData &&
      procurementLiveData.isLive &&
      procurementLiveData.completionRate &&
      procurementLiveData.completionRate !== '0.0%'
    ) {
      return {
        ...rawRoleSpec,
        completionRate: procurementLiveData.completionRate || rawRoleSpec.completionRate,
        eac: procurementLiveData.eac && procurementLiveData.eac !== '0.0M' ? procurementLiveData.eac : rawRoleSpec.eac,
        utilBudget: procurementLiveData.utilBudget && procurementLiveData.utilBudget !== '0.0%' ? procurementLiveData.utilBudget : rawRoleSpec.utilBudget,
        spent: procurementLiveData.spent && procurementLiveData.spent !== '0.0M' ? procurementLiveData.spent : rawRoleSpec.spent,
        total: procurementLiveData.total && procurementLiveData.total !== '0.0M' ? procurementLiveData.total : rawRoleSpec.total,
        costBreakdown: {
          donut: Array.isArray(procurementLiveData.costBreakdown?.donut) && procurementLiveData.costBreakdown.donut.length > 0
            ? procurementLiveData.costBreakdown.donut
            : rawRoleSpec.costBreakdown.donut,
          table: Array.isArray(procurementLiveData.costBreakdown?.table) && procurementLiveData.costBreakdown.table.length > 0
            ? procurementLiveData.costBreakdown.table
            : rawRoleSpec.costBreakdown.table,
        },
        workload: Array.isArray(procurementLiveData.workload) && procurementLiveData.workload.length > 0
          ? procurementLiveData.workload
          : rawRoleSpec.workload,
        budgetVariance: Array.isArray(procurementLiveData.budgetVariance) && procurementLiveData.budgetVariance.length > 0
          ? procurementLiveData.budgetVariance
          : rawRoleSpec.budgetVariance,
        inwardConsumption: Array.isArray(procurementLiveData.inwardConsumption) && procurementLiveData.inwardConsumption.length > 0
          ? procurementLiveData.inwardConsumption
          : rawRoleSpec.inwardConsumption,
        resources: Array.isArray(procurementLiveData.resources) && procurementLiveData.resources.length > 0
          ? procurementLiveData.resources
          : rawRoleSpec.resources,
      };
    }

    if (
      userRole === ROLES.QUALITY_ENGINEER &&
      qualityLiveData &&
      qualityLiveData.isLive &&
      qualityLiveData.completionRate &&
      qualityLiveData.completionRate !== '0.0%'
    ) {
      return {
        ...rawRoleSpec,
        completionRate: qualityLiveData.completionRate || rawRoleSpec.completionRate,
        eac: qualityLiveData.eac && qualityLiveData.eac !== '0.0M' ? qualityLiveData.eac : rawRoleSpec.eac,
        utilBudget: qualityLiveData.utilBudget && qualityLiveData.utilBudget !== '0.0%' ? qualityLiveData.utilBudget : rawRoleSpec.utilBudget,
        spent: qualityLiveData.spent && qualityLiveData.spent !== '0.0M' ? qualityLiveData.spent : rawRoleSpec.spent,
        total: qualityLiveData.total && qualityLiveData.total !== '0.0M' ? qualityLiveData.total : rawRoleSpec.total,
        costBreakdown: {
          donut: Array.isArray(qualityLiveData.costBreakdown?.donut) && qualityLiveData.costBreakdown.donut.length > 0
            ? qualityLiveData.costBreakdown.donut
            : rawRoleSpec.costBreakdown.donut,
          table: Array.isArray(qualityLiveData.costBreakdown?.table) && qualityLiveData.costBreakdown.table.length > 0
            ? qualityLiveData.costBreakdown.table
            : rawRoleSpec.costBreakdown.table,
        },
        workload: Array.isArray(qualityLiveData.workload) && qualityLiveData.workload.length > 0
          ? qualityLiveData.workload
          : rawRoleSpec.workload,
        budgetVariance: Array.isArray(qualityLiveData.budgetVariance) && qualityLiveData.budgetVariance.length > 0
          ? qualityLiveData.budgetVariance
          : rawRoleSpec.budgetVariance,
        strengthTests: Array.isArray(qualityLiveData.strengthTests) && qualityLiveData.strengthTests.length > 0
          ? qualityLiveData.strengthTests
          : rawRoleSpec.strengthTests,
        resources: Array.isArray(qualityLiveData.resources) && qualityLiveData.resources.length > 0
          ? qualityLiveData.resources
          : rawRoleSpec.resources,
      };
    }

    if (
      (userRole === ROLES.SYSTEM_ADMIN || userRole === ROLES.ADMIN) &&
      systemAdminLiveData &&
      systemAdminLiveData.isLive
    ) {
      return {
        ...rawRoleSpec,
        completionRate: systemAdminLiveData.completionRate || rawRoleSpec.completionRate,
        eac: systemAdminLiveData.eac && systemAdminLiveData.eac !== '0.0M' ? systemAdminLiveData.eac : rawRoleSpec.eac,
        utilBudget: systemAdminLiveData.utilBudget && systemAdminLiveData.utilBudget !== '0.0%' ? systemAdminLiveData.utilBudget : rawRoleSpec.utilBudget,
        spent: systemAdminLiveData.spent && systemAdminLiveData.spent !== '0.0M' ? systemAdminLiveData.spent : rawRoleSpec.spent,
        total: systemAdminLiveData.total && systemAdminLiveData.total !== '0.0M' ? systemAdminLiveData.total : rawRoleSpec.total,
        costBreakdown: {
          donut: Array.isArray(systemAdminLiveData.costBreakdown?.donut) && systemAdminLiveData.costBreakdown.donut.length > 0
            ? systemAdminLiveData.costBreakdown.donut
            : rawRoleSpec.costBreakdown.donut,
          table: Array.isArray(systemAdminLiveData.costBreakdown?.table) && systemAdminLiveData.costBreakdown.table.length > 0
            ? systemAdminLiveData.costBreakdown.table
            : rawRoleSpec.costBreakdown.table,
        },
        workload: Array.isArray(systemAdminLiveData.workload) && systemAdminLiveData.workload.length > 0
          ? systemAdminLiveData.workload
          : rawRoleSpec.workload,
        budgetVariance: Array.isArray(systemAdminLiveData.budgetVariance) && systemAdminLiveData.budgetVariance.length > 0
          ? systemAdminLiveData.budgetVariance
          : rawRoleSpec.budgetVariance,
        inwardConsumption: Array.isArray(systemAdminLiveData.inwardConsumption) && systemAdminLiveData.inwardConsumption.length > 0
          ? systemAdminLiveData.inwardConsumption
          : rawRoleSpec.inwardConsumption,
        resources: Array.isArray(systemAdminLiveData.resources) && systemAdminLiveData.resources.length > 0
          ? systemAdminLiveData.resources
          : rawRoleSpec.resources,
      };
    }

    if (
      userRole === ROLES.AUDITOR &&
      auditorLiveData &&
      auditorLiveData.isLive &&
      auditorLiveData.completionRate &&
      auditorLiveData.completionRate !== '0.0%'
    ) {
      return {
        ...rawRoleSpec,
        completionRate: auditorLiveData.completionRate || rawRoleSpec.completionRate,
        eac: auditorLiveData.eac && auditorLiveData.eac !== '0.0M' ? auditorLiveData.eac : rawRoleSpec.eac,
        utilBudget: auditorLiveData.utilBudget && auditorLiveData.utilBudget !== '0.0%' ? auditorLiveData.utilBudget : rawRoleSpec.utilBudget,
        spent: auditorLiveData.spent && auditorLiveData.spent !== '0.0M' ? auditorLiveData.spent : rawRoleSpec.spent,
        total: auditorLiveData.total && auditorLiveData.total !== '0.0M' ? auditorLiveData.total : rawRoleSpec.total,
        costBreakdown: {
          donut: Array.isArray(auditorLiveData.costBreakdown?.donut) && auditorLiveData.costBreakdown.donut.length > 0
            ? auditorLiveData.costBreakdown.donut
            : rawRoleSpec.costBreakdown.donut,
          table: Array.isArray(auditorLiveData.costBreakdown?.table) && auditorLiveData.costBreakdown.table.length > 0
            ? auditorLiveData.costBreakdown.table
            : rawRoleSpec.costBreakdown.table,
        },
        workload: Array.isArray(auditorLiveData.workload) && auditorLiveData.workload.length > 0
          ? auditorLiveData.workload
          : rawRoleSpec.workload,
        budgetVariance: Array.isArray(auditorLiveData.budgetVariance) && auditorLiveData.budgetVariance.length > 0
          ? auditorLiveData.budgetVariance
          : rawRoleSpec.budgetVariance,
        resources: Array.isArray(auditorLiveData.resources) && auditorLiveData.resources.length > 0
          ? auditorLiveData.resources
          : rawRoleSpec.resources,
      };
    }

    if (
      userRole === ROLES.DATA_ANALYST &&
      dataAnalystLiveData &&
      dataAnalystLiveData.isLive &&
      dataAnalystLiveData.completionRate &&
      dataAnalystLiveData.completionRate !== '0.0%'
    ) {
      return {
        ...rawRoleSpec,
        completionRate: dataAnalystLiveData.completionRate || rawRoleSpec.completionRate,
        eac: dataAnalystLiveData.eac && dataAnalystLiveData.eac !== '0.0M' ? dataAnalystLiveData.eac : rawRoleSpec.eac,
        utilBudget: dataAnalystLiveData.utilBudget && dataAnalystLiveData.utilBudget !== '0.0%' ? dataAnalystLiveData.utilBudget : rawRoleSpec.utilBudget,
        spent: dataAnalystLiveData.spent && dataAnalystLiveData.spent !== '0.0M' ? dataAnalystLiveData.spent : rawRoleSpec.spent,
        total: dataAnalystLiveData.total && dataAnalystLiveData.total !== '0.0M' ? dataAnalystLiveData.total : rawRoleSpec.total,
        costBreakdown: {
          donut: Array.isArray(dataAnalystLiveData.costBreakdown?.donut) && dataAnalystLiveData.costBreakdown.donut.length > 0
            ? dataAnalystLiveData.costBreakdown.donut
            : rawRoleSpec.costBreakdown.donut,
          table: Array.isArray(dataAnalystLiveData.costBreakdown?.table) && dataAnalystLiveData.costBreakdown.table.length > 0
            ? dataAnalystLiveData.costBreakdown.table
            : rawRoleSpec.costBreakdown.table,
        },
        workload: Array.isArray(dataAnalystLiveData.workload) && dataAnalystLiveData.workload.length > 0
          ? dataAnalystLiveData.workload
          : rawRoleSpec.workload,
        budgetVariance: Array.isArray(dataAnalystLiveData.budgetVariance) && dataAnalystLiveData.budgetVariance.length > 0
          ? dataAnalystLiveData.budgetVariance
          : rawRoleSpec.budgetVariance,
        strengthTests: Array.isArray(dataAnalystLiveData.strengthTests) && dataAnalystLiveData.strengthTests.length > 0
          ? dataAnalystLiveData.strengthTests
          : rawRoleSpec.strengthTests,
        resources: Array.isArray(dataAnalystLiveData.resources) && dataAnalystLiveData.resources.length > 0
          ? dataAnalystLiveData.resources
          : rawRoleSpec.resources,
      };
    }

    return rawRoleSpec;
  }, [userRole, directorLiveData, siteEngineerLiveData, procurementLiveData, qualityLiveData, systemAdminLiveData, projectManagerLiveData, siteSupervisorLiveData, costCoordinatorLiveData, auditorLiveData, dataAnalystLiveData, rawRoleSpec]);

  const { roleSpec, kpis } = getFilteredData(mergedRoleSpec, rawConfig.kpis, statusFilter);

  // Top 4 KPI Cards across top row matching template structure
  const top4Kpis = [
    { label: 'Project Completion Rate', value: roleSpec.completionRate, subtext: 'Overall Progress' },
    { label: 'Expected Final Cost', value: roleSpec.eac, subtext: 'Estimated Total' },
    {
      label: (userRole === ROLES.COST_COORDINATOR || userRole === ROLES.QUANTITY_COST_COORDINATOR) && costCoordinatorLiveData?.thirdKpiLabel
        ? costCoordinatorLiveData.thirdKpiLabel
        : userRole === ROLES.SITE_SUPERVISOR && siteSupervisorLiveData?.thirdKpiLabel
        ? siteSupervisorLiveData.thirdKpiLabel
        : userRole === ROLES.PROJECT_MANAGER && projectManagerLiveData?.thirdKpiLabel
        ? projectManagerLiveData.thirdKpiLabel
        : userRole === ROLES.DIRECTOR && directorLiveData?.healthScore
        ? 'Project Health Index'
        : userRole === ROLES.SITE_ENGINEER && siteEngineerLiveData?.thirdKpiLabel
        ? siteEngineerLiveData.thirdKpiLabel
        : userRole === ROLES.PROCUREMENT_STORE && procurementLiveData?.thirdKpiLabel
        ? procurementLiveData.thirdKpiLabel
        : userRole === ROLES.QUALITY_ENGINEER && qualityLiveData?.thirdKpiLabel
        ? qualityLiveData.thirdKpiLabel
        : (userRole === ROLES.SYSTEM_ADMIN || userRole === ROLES.ADMIN) && systemAdminLiveData?.thirdKpiLabel
        ? systemAdminLiveData.thirdKpiLabel
        : userRole === ROLES.AUDITOR && auditorLiveData?.thirdKpiLabel
        ? auditorLiveData.thirdKpiLabel
        : userRole === ROLES.DATA_ANALYST && dataAnalystLiveData?.thirdKpiLabel
        ? dataAnalystLiveData.thirdKpiLabel
        : (kpis[0]?.label ?? 'Project Health Index'),
      value: ((userRole === ROLES.COST_COORDINATOR || userRole === ROLES.QUANTITY_COST_COORDINATOR) && costCoordinatorLiveData?.thirdKpiValue
        ? costCoordinatorLiveData.thirdKpiValue
        : userRole === ROLES.SITE_SUPERVISOR && siteSupervisorLiveData?.thirdKpiValue
        ? siteSupervisorLiveData.thirdKpiValue
        : userRole === ROLES.PROJECT_MANAGER && projectManagerLiveData?.thirdKpiValue
        ? projectManagerLiveData.thirdKpiValue
        : userRole === ROLES.DIRECTOR && directorLiveData?.healthScore
        ? directorLiveData.healthScore
        : userRole === ROLES.SITE_ENGINEER && siteEngineerLiveData?.thirdKpiValue
        ? siteEngineerLiveData.thirdKpiValue
        : userRole === ROLES.PROCUREMENT_STORE && procurementLiveData?.thirdKpiValue
        ? procurementLiveData.thirdKpiValue
        : userRole === ROLES.QUALITY_ENGINEER && qualityLiveData?.thirdKpiValue
        ? qualityLiveData.thirdKpiValue
        : (userRole === ROLES.SYSTEM_ADMIN || userRole === ROLES.ADMIN) && systemAdminLiveData?.thirdKpiValue
        ? systemAdminLiveData.thirdKpiValue
        : userRole === ROLES.AUDITOR && auditorLiveData?.thirdKpiValue
        ? auditorLiveData.thirdKpiValue
        : userRole === ROLES.DATA_ANALYST && dataAnalystLiveData?.thirdKpiValue
        ? dataAnalystLiveData.thirdKpiValue
        : (kpis[0]?.value ?? '78.7 / 100')).replace(/\$/g, ''),
      subtext: (userRole === ROLES.COST_COORDINATOR || userRole === ROLES.QUANTITY_COST_COORDINATOR) && costCoordinatorLiveData?.thirdKpiSubtext
        ? costCoordinatorLiveData.thirdKpiSubtext
        : userRole === ROLES.SITE_SUPERVISOR && siteSupervisorLiveData?.thirdKpiSubtext
        ? siteSupervisorLiveData.thirdKpiSubtext
        : userRole === ROLES.PROJECT_MANAGER && projectManagerLiveData?.thirdKpiSubtext
        ? projectManagerLiveData.thirdKpiSubtext
        : userRole === ROLES.SITE_ENGINEER && siteEngineerLiveData?.thirdKpiSubtext
        ? siteEngineerLiveData.thirdKpiSubtext
        : userRole === ROLES.PROCUREMENT_STORE && procurementLiveData?.thirdKpiSubtext
        ? procurementLiveData.thirdKpiSubtext
        : userRole === ROLES.QUALITY_ENGINEER && qualityLiveData?.thirdKpiSubtext
        ? qualityLiveData.thirdKpiSubtext
        : (userRole === ROLES.SYSTEM_ADMIN || userRole === ROLES.ADMIN) && systemAdminLiveData?.thirdKpiSubtext
        ? systemAdminLiveData.thirdKpiSubtext
        : userRole === ROLES.AUDITOR && auditorLiveData?.thirdKpiSubtext
        ? auditorLiveData.thirdKpiSubtext
        : userRole === ROLES.DATA_ANALYST && dataAnalystLiveData?.thirdKpiSubtext
        ? dataAnalystLiveData.thirdKpiSubtext
        : (kpis[0]?.subtext ?? 'Health Score'),
    },
    { label: 'Utilized Budget', value: roleSpec.utilBudget, subtext: `Spent: ${roleSpec.spent} / Total: ${roleSpec.total}` },
  ];

  // Role-specific chart variation configuration per role
  const isAreaRole = [ROLES.DIRECTOR, ROLES.SYSTEM_ADMIN, ROLES.PROCUREMENT_STORE, ROLES.DATA_ANALYST].includes(userRole);
  const isPieRole = [ROLES.PROJECT_MANAGER, ROLES.COST_COORDINATOR, ROLES.QUANTITY_COST_COORDINATOR, ROLES.QUALITY_ENGINEER].includes(userRole);

  return (
    <div className="h-full w-full bg-white p-2 md:p-3 flex flex-col gap-2 overflow-hidden">
      {/* Template Header Bar with Interactive Status Filters */}
      <div className="h-8 flex-shrink-0 flex items-center justify-between pb-1 gap-2 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <h1 className="text-base md:text-lg font-bold text-slate-900 tracking-tight">
            Construction Project Monitoring Dashboard
          </h1>
          <span className={`hidden sm:inline-block text-[11px] px-2.5 py-0.5 rounded-full font-semibold border ${theme.badgeBg}`}>
            Role: {rawConfig.title}
          </span>
        </div>

        {/* Interactive Filter Pills: All | In Progress | Pending | Completed */}
        <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs">
            {['All', 'In Progress', 'Pending', 'Completed'].map((tab) => (
              <button
                key={tab}
                onClick={() => setStatusFilter(tab)}
                className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold transition-all ${
                  statusFilter === tab
                    ? `${theme.tabActive} shadow-xs`
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* TOP ROW: 4 KPI Summary Cards Side-by-Side Across Top */}
        <div className="grid grid-cols-4 gap-2.5 flex-shrink-0">
          {top4Kpis.map((kpi, idx) => (
            <div
              key={idx}
              className="bg-slate-50/90 p-2 rounded-xl border border-slate-200/90 flex flex-col items-center justify-center text-center min-h-[64px] hover:bg-white hover:shadow-xs transition-all space-y-0.5"
            >
              <span className="text-[11px] font-bold text-slate-600 leading-tight text-center whitespace-normal">{kpi.label}</span>
              <span className="text-xl font-black text-slate-900 tracking-tight">{kpi.value}</span>
            </div>
          ))}
        </div>

        {/* MAIN BODY: 6 ROLE-SPECIFIC CHART CARDS IN A UNIQUE 3-COLUMN x 2-ROW GRID ORDER FOR EACH ROLE */}
        <div className="flex-1 min-h-0 grid grid-cols-3 grid-rows-2 gap-2.5 overflow-hidden">
          {(theme.cardOrder ?? ['card1', 'card2', 'card3', 'card4', 'card5', 'card6']).map((cardId) => {
            if (cardId === 'card1') {
              return (
                <div key="card1" className="bg-slate-50/90 p-2.5 rounded-xl border border-slate-200/90 flex flex-col justify-between overflow-hidden">
                  <h3 className="text-[11px] font-bold text-slate-900">
                    {theme.titles?.card1 ?? 'Portfolio Cumulative Trend'}
                  </h3>
                  <div className="flex-1 min-h-0 w-full pt-1">
                    <ResponsiveContainer width="100%" height="100%">
                      {theme.chartStyle?.card1 === 'STEP_LINE' ? (
                        <LineChart data={roleSpec.budgetVariance} margin={{ top: 8, right: 15, left: -22, bottom: 0 }}>
                          <XAxis dataKey="project" tick={{ fontSize: 9, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                          <Tooltip cursor={false} contentStyle={TOOLTIP_STYLE} itemStyle={{ color: '#0f172a' }} labelStyle={{ color: '#64748b', fontWeight: '700' }} />
                          <Line type="step" dataKey="actualBudget" stroke={theme.primary} strokeWidth={2.5} dot={{ r: 4, fill: theme.primary }} name="Actual" />
                          <Line type="step" dataKey="plannedBudget" stroke={theme.secondary} strokeWidth={2} strokeDasharray="4 4" name="Target" />
                        </LineChart>
                      ) : theme.chartStyle?.card1 === 'DUAL_LINE_DOTS' || theme.chartStyle?.card1 === 'SPLINE_LINE_DUAL' ? (
                        <LineChart data={roleSpec.budgetVariance} margin={{ top: 8, right: 15, left: -22, bottom: 0 }}>
                          <XAxis dataKey="project" tick={{ fontSize: 9, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                          <Tooltip cursor={false} contentStyle={TOOLTIP_STYLE} itemStyle={{ color: '#0f172a' }} labelStyle={{ color: '#64748b', fontWeight: '700' }} />
                          <Line type="monotone" dataKey="plannedBudget" name="Planned" stroke={theme.secondary} strokeWidth={2.5} dot={{ r: 3.5, fill: theme.secondary }} />
                          <Line type="monotone" dataKey="actualBudget" name="Actual" stroke={theme.primary} strokeWidth={2.5} dot={{ r: 3.5, fill: theme.primary }} />
                        </LineChart>
                      ) : theme.chartStyle?.card1 === 'STACKED_COLUMN_BAR' || theme.chartStyle?.card1 === 'GROUPED_COLUMN_BAR' ? (
                        <BarChart data={roleSpec.budgetVariance} margin={{ top: 8, right: 15, left: -22, bottom: 0 }}>
                          <XAxis dataKey="project" tick={{ fontSize: 9, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                          <Tooltip cursor={false} contentStyle={TOOLTIP_STYLE} itemStyle={{ color: '#0f172a' }} labelStyle={{ color: '#64748b', fontWeight: '700' }} />
                          <Bar dataKey="actualBudget" fill={theme.primary} radius={[3, 3, 0, 0]} name="Actual" />
                          <Bar dataKey="plannedBudget" fill={theme.secondary} radius={[3, 3, 0, 0]} name="Planned" />
                        </BarChart>
                      ) : (
                        <AreaChart data={roleSpec.inwardConsumption || roleSpec.budgetVariance} margin={{ top: 8, right: 15, left: -22, bottom: 0 }}>
                          <defs>
                            <linearGradient id={`areaColorActual-${userRole}`} x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor={theme.primary} stopOpacity={0.8}/>
                              <stop offset="95%" stopColor={theme.primary} stopOpacity={0}/>
                            </linearGradient>
                            <linearGradient id={`areaColorPlanned-${userRole}`} x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor={theme.secondary} stopOpacity={0.8}/>
                              <stop offset="95%" stopColor={theme.secondary} stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <XAxis dataKey="project" tick={{ fontSize: 9, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                          <Tooltip cursor={false} contentStyle={TOOLTIP_STYLE} itemStyle={{ color: '#0f172a' }} labelStyle={{ color: '#64748b', fontWeight: '700' }} />
                          <Area type="monotone" dataKey="actualBudget" stroke={theme.primary} fillOpacity={1} fill={`url(#areaColorActual-${userRole})`} name="Actual" />
                          <Area type="monotone" dataKey="plannedBudget" stroke={theme.secondary} fillOpacity={1} fill={`url(#areaColorPlanned-${userRole})`} name="Planned" />
                        </AreaChart>
                      )}
                    </ResponsiveContainer>
                  </div>
                  <div className="flex items-center justify-center gap-3 text-[9px] text-slate-600 font-bold pt-1">
                    <span className="flex items-center gap-1"><span className="w-2.5 h-0.5 rounded-xs" style={{ backgroundColor: theme.primary }} /> ~ Actual Metric</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-0.5 rounded-xs" style={{ backgroundColor: theme.secondary }} /> ~ Planned Target</span>
                  </div>
                </div>
              );
            }

            if (cardId === 'card2') {
              return (
                <div key="card2" className="bg-slate-50/90 p-2.5 rounded-xl border border-slate-200/90 flex flex-col justify-between overflow-hidden">
                  <h3 className="text-[11px] font-bold text-slate-900">
                    {theme.titles?.card2 ?? 'Cost Breakdown Donut'}
                  </h3>
                  <div className="flex-1 min-h-0 w-full relative flex items-center justify-center py-0.5">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={roleSpec.costBreakdown.donut}
                          cx="50%"
                          cy="50%"
                          startAngle={theme.chartStyle?.card2 === 'HALF_GAUGE_PIE' ? 180 : 0}
                          endAngle={theme.chartStyle?.card2 === 'HALF_GAUGE_PIE' ? 0 : 360}
                          innerRadius={theme.chartStyle?.card2 === 'SOLID_PIE' ? 0 : theme.chartStyle?.card2 === 'HALF_GAUGE_PIE' ? 24 : 28}
                          outerRadius={42}
                          paddingAngle={theme.chartStyle?.card2 === 'SOLID_PIE' ? 0 : 2}
                          dataKey="value"
                          label={renderCustomizedPieLabel}
                          labelLine={false}
                        >
                          {roleSpec.costBreakdown.donut.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={theme.donut[index % theme.donut.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={TOOLTIP_STYLE} itemStyle={{ color: '#0f172a' }} formatter={(v) => [`${v}%`, '']} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              );
            }

            if (cardId === 'card3') {
              return (
                <div key="card3" className="bg-slate-50/90 p-2.5 rounded-xl border border-slate-200/90 flex flex-col justify-between overflow-hidden">
                  <h3 className="text-[11px] font-bold text-slate-900">
                    {theme.titles?.card3 ?? 'Monthly Performance Target'}
                  </h3>
                  <div className="flex-1 min-h-0 w-full pt-1">
                    <ResponsiveContainer width="100%" height="100%">
                      {theme.chartStyle?.card3 === 'CURVED_LINE_DOTS' || theme.chartStyle?.card3 === 'DUAL_LINE' ? (
                        <LineChart data={roleSpec.strengthTests || roleSpec.budgetVariance} margin={{ top: 5, right: 15, left: -22, bottom: 0 }}>
                          <XAxis dataKey="project" tick={{ fontSize: 9, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                          <Tooltip cursor={false} contentStyle={TOOLTIP_STYLE} itemStyle={{ color: '#0f172a' }} labelStyle={{ color: '#64748b', fontWeight: '700' }} />
                          <Line type="monotone" dataKey="actualBudget" stroke={theme.secondary} strokeWidth={2.5} dot={{ r: 4, fill: theme.secondary }} name="Actual Rate" />
                          <Line type="monotone" dataKey="plannedBudget" stroke={theme.primary} strokeWidth={2} strokeDasharray="3 3" name="Baseline" />
                        </LineChart>
                      ) : theme.chartStyle?.card3 === 'AREA_SMOOTH' ? (
                        <AreaChart data={roleSpec.pourCurve || roleSpec.budgetVariance} margin={{ top: 5, right: 15, left: -22, bottom: 0 }}>
                          <XAxis dataKey="project" tick={{ fontSize: 9, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                          <Tooltip cursor={false} contentStyle={TOOLTIP_STYLE} itemStyle={{ color: '#0f172a' }} labelStyle={{ color: '#64748b', fontWeight: '700' }} />
                          <Area type="monotone" dataKey="actualBudget" stroke={theme.secondary} fill={theme.secondary} fillOpacity={0.4} name="Target Curve" />
                        </AreaChart>
                      ) : theme.chartStyle?.card3 === 'ROUNDED_BAR' || theme.chartStyle?.card3 === 'SINGLE_BAR' ? (
                        <BarChart data={roleSpec.budgetVariance} margin={{ top: 5, right: 15, left: -22, bottom: 0 }}>
                          <XAxis dataKey="project" tick={{ fontSize: 9, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                          <Tooltip cursor={false} contentStyle={TOOLTIP_STYLE} itemStyle={{ color: '#0f172a' }} labelStyle={{ color: '#64748b', fontWeight: '700' }} />
                          <Bar dataKey="actualBudget" fill={theme.secondary} radius={[6, 6, 0, 0]} barSize={22} name="Metric Target" />
                        </BarChart>
                      ) : (
                        <BarChart data={roleSpec.budgetVariance} margin={{ top: 5, right: 15, left: -22, bottom: 0 }}>
                          <XAxis dataKey="project" tick={{ fontSize: 9, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                          <Tooltip cursor={false} contentStyle={TOOLTIP_STYLE} itemStyle={{ color: '#0f172a' }} labelStyle={{ color: '#64748b', fontWeight: '700' }} />
                          <Bar dataKey="actualBudget" fill={theme.secondary} radius={[3, 3, 0, 0]} name="Actual" />
                          <Bar dataKey="plannedBudget" fill={theme.primary} radius={[3, 3, 0, 0]} name="Planned" />
                        </BarChart>
                      )}
                    </ResponsiveContainer>
                  </div>
                </div>
              );
            }

            if (cardId === 'card4') {
              return (
                <div key="card4" className="bg-slate-50/90 p-2.5 rounded-xl border border-slate-200/90 flex flex-col justify-between overflow-hidden">
                  <h3 className="text-[11px] font-bold text-slate-900">
                    {theme.titles?.card4 ?? 'Workload - Top 5 Projects'}
                  </h3>
                  <div className="flex-1 min-h-0 w-full pt-1">
                    <ResponsiveContainer width="100%" height="100%">
                      {theme.chartStyle?.card4 === 'GROUPED_VERTICAL_BAR' ? (
                        <BarChart data={roleSpec.workload} margin={{ top: 5, right: 15, left: -22, bottom: 0 }}>
                          <XAxis dataKey="project" tick={{ fontSize: 9, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                          <Tooltip cursor={false} contentStyle={TOOLTIP_STYLE} itemStyle={{ color: '#0f172a' }} labelStyle={{ color: '#64748b', fontWeight: '700' }} />
                          <Bar dataKey="completed" fill={theme.workload.completed} radius={[3, 3, 0, 0]} name="Completed" />
                          <Bar dataKey="remaining" fill={theme.workload.remaining} radius={[3, 3, 0, 0]} name="Remaining" />
                        </BarChart>
                      ) : theme.chartStyle?.card4 === 'AREA_FLOW' ? (
                        <AreaChart data={roleSpec.workload} margin={{ top: 5, right: 15, left: -22, bottom: 0 }}>
                          <XAxis dataKey="project" tick={{ fontSize: 9, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                          <Tooltip cursor={false} contentStyle={TOOLTIP_STYLE} itemStyle={{ color: '#0f172a' }} labelStyle={{ color: '#64748b', fontWeight: '700' }} />
                          <Area type="monotone" dataKey="completed" fill={theme.workload.completed} fillOpacity={0.5} stroke={theme.workload.completed} name="Throughput" />
                        </AreaChart>
                      ) : (
                        <BarChart
                          layout="vertical"
                          data={roleSpec.workload}
                          margin={{ top: 5, right: 15, left: 5, bottom: 5 }}
                        >
                          <XAxis type="number" tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                          <YAxis dataKey="project" type="category" tick={{ fontSize: 9, fill: '#334155', fontWeight: 600 }} axisLine={false} tickLine={false} width={65} />
                          <Tooltip cursor={false} contentStyle={TOOLTIP_STYLE} itemStyle={{ color: '#0f172a' }} labelStyle={{ color: '#64748b', fontWeight: '700' }} />
                          <Bar dataKey="completed" stackId="a" fill={theme.workload.completed}>
                            <LabelList dataKey="completed" position="center" fill="#ffffff" fontSize={9} fontWeight={700} />
                          </Bar>
                          <Bar dataKey="remaining" stackId="a" fill={theme.workload.remaining}>
                            <LabelList dataKey="remaining" position="center" fill="#0f172a" fontSize={8} fontWeight={700} />
                          </Bar>
                          <Bar dataKey="overdue" stackId="a" fill={theme.workload.overdue}>
                            <LabelList dataKey="overdue" position="center" fill="#0f172a" fontSize={8} fontWeight={700} />
                          </Bar>
                        </BarChart>
                      )}
                    </ResponsiveContainer>
                  </div>
                  <div className="flex items-center justify-center gap-3 text-[9px] text-slate-600 font-bold pt-1">
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: theme.workload.completed }} /> Completed</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: theme.workload.remaining }} /> Remaining</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: theme.workload.overdue }} /> OverDue</span>
                  </div>
                </div>
              );
            }

            if (cardId === 'card5') {
              return (
                <div key="card5" className="bg-slate-50/90 p-2.5 rounded-xl border border-slate-200/90 flex flex-col justify-between overflow-hidden">
                  <h3 className="text-[11px] font-bold text-slate-900">
                    {theme.titles?.card5 ?? 'Cost Breakdown Summary Table'}
                  </h3>
                  <div className="flex-1 min-h-0 border border-slate-200 rounded-lg overflow-hidden text-[10px] my-auto">
                    <table className="w-full text-left">
                      <tbody className="divide-y divide-slate-100">
                        {roleSpec.costBreakdown.table.map((row, idx) => (
                          <tr key={idx} className={`${row.color} transition-colors`}>
                            <td className="px-2.5 py-1.5 font-semibold">{row.category}</td>
                            <td className="px-2.5 py-1.5 font-mono font-bold text-right">{row.amount}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            }

            // Default card6
            return (
              <div key="card6" className="bg-slate-50/90 p-2.5 rounded-xl border border-slate-200/90 flex flex-col justify-between overflow-hidden">
                <h3 className="text-[11px] font-bold text-slate-900">
                  {theme.titles?.card6 ?? 'Actual vs. Planned Resources'}
                </h3>
                <div className="flex-1 min-h-0 w-full pt-1">
                  <ResponsiveContainer width="100%" height="100%">
                    {theme.chartStyle?.card6 === 'STEP_LINE' ? (
                      <LineChart data={roleSpec.resources} margin={{ top: 8, right: 25, left: -22, bottom: 0 }}>
                        <XAxis dataKey="project" tick={{ fontSize: 9, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                        <Tooltip cursor={false} contentStyle={TOOLTIP_STYLE} itemStyle={{ color: '#0f172a' }} labelStyle={{ color: '#64748b', fontWeight: '700' }} />
                        <Line type="stepAfter" dataKey="actualResources" stroke={theme.composedLine} strokeWidth={2.5} dot={{ r: 4, fill: theme.composedLine }} name="Step Graph" />
                      </LineChart>
                    ) : theme.chartStyle?.card6 === 'COMPOSED_AREA_LINE' || theme.chartStyle?.card6 === 'COMPOSED_DUAL_AXIS' ? (
                      <ComposedChart data={roleSpec.resources} margin={{ top: 8, right: 25, left: -22, bottom: 0 }}>
                        <XAxis dataKey="project" tick={{ fontSize: 9, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                        <Tooltip cursor={false} contentStyle={TOOLTIP_STYLE} itemStyle={{ color: '#0f172a' }} labelStyle={{ color: '#64748b', fontWeight: '700' }} />
                        <Area type="monotone" dataKey="plannedResources" fill={theme.composedBar} fillOpacity={0.3} stroke={theme.composedBar} name="Planned Area" />
                        <Line type="monotone" dataKey="actualResources" stroke={theme.composedLine} strokeWidth={2.5} dot={{ r: 4, fill: theme.composedLine }} name="Actual Line" />
                      </ComposedChart>
                    ) : theme.chartStyle?.card6 === 'LINE_BIG_DOTS' ? (
                      <LineChart data={roleSpec.resources} margin={{ top: 8, right: 25, left: -22, bottom: 0 }}>
                        <XAxis dataKey="project" tick={{ fontSize: 9, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                        <Tooltip cursor={false} contentStyle={TOOLTIP_STYLE} itemStyle={{ color: '#0f172a' }} labelStyle={{ color: '#64748b', fontWeight: '700' }} />
                        <Line type="monotone" dataKey="actualResources" stroke={theme.composedLine} strokeWidth={3} dot={{ r: 6, fill: theme.composedLine }} name="Deliveries" />
                      </LineChart>
                    ) : (
                      <ComposedChart data={roleSpec.resources} margin={{ top: 8, right: 25, left: -22, bottom: 0 }}>
                        <XAxis dataKey="project" tick={{ fontSize: 9, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                        <Tooltip cursor={false} contentStyle={TOOLTIP_STYLE} itemStyle={{ color: '#0f172a' }} labelStyle={{ color: '#64748b', fontWeight: '700' }} />
                        <Bar dataKey="plannedResources" fill={theme.composedBar} radius={[3, 3, 0, 0]} barSize={16} name="Planned Resources" />
                        <Line type="monotone" dataKey="actualResources" stroke={theme.composedLine} strokeWidth={2.5} dot={{ r: 3.5, fill: theme.composedLine }} name="Actual Resources" />
                      </ComposedChart>
                    )}
                  </ResponsiveContainer>
                </div>
                <div className="flex items-center justify-center gap-3 text-[9px] text-slate-600 font-bold pt-1">
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: theme.composedBar }} /> Planned Target</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-0.5" style={{ backgroundColor: theme.composedLine }} /> ~ Actual Metric</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
  );
}
