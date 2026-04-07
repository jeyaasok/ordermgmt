export interface ServiceModel {
  id: number;
  service_name?: string;
  icon?: string;
  is_active?: number | boolean;
  service_details?: Array<{ service_type_id?: number; service_price?: number }>;
  created_at?: string;
  updated_at?: string;
}

export interface ServiceTypeModel {
  id: number;
  service_type_name?: string;
  is_active?: number | boolean;
  created_at?: string;
}

export interface ServiceAddonModel {
  id: number;
  addon_name?: string;
  addon_price?: string | number;
  is_active?: number | boolean;
  created_at?: string;
}
