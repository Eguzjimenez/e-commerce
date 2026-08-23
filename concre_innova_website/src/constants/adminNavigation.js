import {
  BarChart3,
  Building2,
  FileText,
  LayoutDashboard,
  Mail,
  MessageSquare,
  Package,
  Receipt,
  ScrollText,
  ShieldCheck,
  ShoppingBag,
  Tags,
  Users,
} from "lucide-react";
import { ADMIN_ROUTES } from "../routes/routes";
import { ROLE_GROUPS } from "./roleAccess";

export const ADMIN_NAV_ITEMS = [
  {
    to: ADMIN_ROUTES.DASHBOARD,
    label: "Panel principal",
    icon: LayoutDashboard,
    roles: ROLE_GROUPS.ADMIN_ONLY,
  },
  {
    to: ADMIN_ROUTES.INVENTORY,
    label: "Inventario",
    icon: Package,
    roles: ROLE_GROUPS.ADMIN_ONLY,
  },
  {
    to: ADMIN_ROUTES.PRODUCTS,
    label: "Productos",
    icon: ShoppingBag,
    roles: ROLE_GROUPS.SALES_MANAGEMENT,
  },
  {
    to: ADMIN_ROUTES.CATEGORIES,
    label: "Categorías",
    icon: Tags,
    roles: ROLE_GROUPS.SALES_MANAGEMENT,
  },
  {
    to: ADMIN_ROUTES.QUOTATIONS,
    label: "Cotizaciones",
    icon: FileText,
    roles: ROLE_GROUPS.QUOTATION_STAFF,
  },
  {
    to: ADMIN_ROUTES.ORDERS,
    label: "Pedidos",
    icon: ShoppingBag,
    roles: ROLE_GROUPS.ADMIN_ONLY,
  },
  {
    to: ADMIN_ROUTES.INVOICES,
    label: "Facturas",
    icon: Receipt,
    roles: ROLE_GROUPS.ADMIN_ONLY,
  },
  {
    to: ADMIN_ROUTES.CHAT,
    label: "Chat administrativo",
    icon: MessageSquare,
    roles: ROLE_GROUPS.SALES_MANAGEMENT,
  },
  {
    to: ADMIN_ROUTES.CONSULTAS,
    label: "Consultas",
    icon: Mail,
    roles: ROLE_GROUPS.SALES_MANAGEMENT,
  },
  {
    to: ADMIN_ROUTES.USERS,
    label: "Usuarios",
    icon: Users,
    roles: ROLE_GROUPS.ADMIN_ONLY,
  },
  {
    to: ADMIN_ROUTES.PERMISSIONS,
    label: "Permisos",
    icon: ShieldCheck,
    roles: ROLE_GROUPS.ADMIN_ONLY,
  },
  {
    to: ADMIN_ROUTES.REPORTS,
    label: "Reportes",
    icon: BarChart3,
    roles: ROLE_GROUPS.ADMIN_ONLY,
  },
  {
    to: ADMIN_ROUTES.COMPANY_INFO,
    label: "Información de empresa",
    icon: Building2,
    roles: ROLE_GROUPS.ADMIN_ONLY,
  },
  {
    to: ADMIN_ROUTES.BITACORA,
    label: "Bitácora",
    icon: ScrollText,
    roles: ROLE_GROUPS.ADMIN_ONLY,
  },
];

export function getAdminPanelName(role) {
  return role === "Vendedor" ? "Panel de Ventas" : "Panel de Administracion";
}
