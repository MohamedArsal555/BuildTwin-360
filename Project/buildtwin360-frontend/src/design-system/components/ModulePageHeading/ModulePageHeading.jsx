import {
  AlertTriangle,
  BarChart3,
  Bell,
  Building2,
  ClipboardList,
  FileBarChart,
  FolderOpen,
  HardHat,
  History,
  ListTree,
  Package,
  ShieldCheck,
  Truck,
  UserCircle,
  UserRound,
  Wallet,
  Wrench,
  Settings,
} from 'lucide-react';

const MODULE_ICONS = {
  'Audit Trail & Logs': History,
  'Construction Projects': Building2,
  'WBS & Construction Scheduling': ListTree,
  'Daily Progress Report (DPR)': ClipboardList,
  'Labour & Contractors': HardHat,
  'Materials & Inventory Control': Package,
  'Procurement & Suppliers': Truck,
  'Cost Control & Budget': Wallet,
  'Quality & Inspections (NCR)': ShieldCheck,
  'Issues & Risks': AlertTriangle,
  'Equipment & Machinery': Wrench,
  'Documents & Drawings': FolderOpen,
  'Notifications & Alerts': Bell,
  'Executive Analytics': BarChart3,
  'Construction Intelligence': BarChart3,
  'Reports & Exports': FileBarChart,
  'Users & Access': UserRound,
  Settings,
  'My Profile': UserCircle,
};

export function ModulePageHeading({ children, title }) {
  const label = title || children;
  const Icon = MODULE_ICONS[label] || Building2;

  return (
    <h1 className="page-heading flex items-center gap-2 text-xl sm:text-2xl font-bold text-brand-900 tracking-tight min-w-0">
      <Icon className="h-5 w-5 sm:h-6 sm:w-6 shrink-0 text-brand-600" aria-hidden="true" />
      <span className="truncate">{children || title}</span>
    </h1>
  );
}

export default ModulePageHeading;
