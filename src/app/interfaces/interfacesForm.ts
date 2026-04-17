// Interface principal
export interface InterfacesForm {
  TipoPQRS: TipoPQRS;
  SubtipoPQRS: SubtipoPQRS;
  TipoDocumento: TipoDocumento;
}

export interface TipoPQRS {
  id: number;
  nombre: string;
}

export interface SubtipoPQRS {
  id: number;
  descripcion: string;
}

export interface TipoDocumento {
  id: number;
  nombre: string;
}
